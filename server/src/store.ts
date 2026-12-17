import { createHmac, randomBytes } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import type { LeaderboardEntry } from '@battleships/shared/api'
import { type GameState, STATE_VERSION } from './game/types'

/**
 * SQLite persistence. Each game is a versioned JSON blob plus a few columns
 * worth querying on; the series table only exists so games can be grouped.
 */
export interface Store {
  createSeries(id: string, now: number): void
  insertGame(state: GameState, now: number): void
  /** `results` go in with the save that finishes a game, or not at all. */
  saveGame(state: GameState, now: number, results?: GameResult[]): void
  getGame(id: string): GameState | null
  nextGameNumber(seriesId: string): number
  /** Games won in a series, keyed by player token. */
  seriesWins(seriesId: string): Map<string, number>
  /** Ties a seat to whoever owns the email, for the leaderboard. */
  linkCaptain(token: string, email: string, name: string): void
  /**
   * The top captains, wins first, then points. `token` marks the caller's
   * own entry, and includes it however low it ranks.
   */
  leaderboard(token?: string): LeaderboardEntry[]
  close(): void
}

export interface GameResult {
  token: string
  won: boolean
  points: number
}

const LEADERBOARD_SIZE = 50

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS series (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    series_id TEXT NOT NULL REFERENCES series(id),
    game_number INTEGER NOT NULL,
    phase TEXT NOT NULL,
    winner INTEGER,
    version INTEGER NOT NULL,
    state TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS games_series ON games(series_id, game_number);
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS captains (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS captain_seats (
    token TEXT PRIMARY KEY,
    captain_id TEXT NOT NULL REFERENCES captains(id),
    name TEXT NOT NULL,
    finished INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS results (
    game_id TEXT NOT NULL REFERENCES games(id),
    captain_id TEXT NOT NULL REFERENCES captains(id),
    won INTEGER NOT NULL,
    points INTEGER NOT NULL,
    PRIMARY KEY (game_id, captain_id)
  );
`

/** Pass ':memory:' for a throwaway database. */
export function openStore(path: string): Store {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(SCHEMA)

  const insertSeries = db.prepare(
    'INSERT INTO series (id, created_at) VALUES (?, ?)',
  )
  const insertGame = db.prepare(`
    INSERT INTO games
      (id, series_id, game_number, phase, winner, version, state, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const updateGame = db.prepare(`
    UPDATE games SET phase = ?, winner = ?, version = ?, state = ?, updated_at = ?
    WHERE id = ?
  `)
  const selectGame = db.prepare(
    'SELECT state FROM games WHERE id = ? AND version = ?',
  )
  const selectMaxNumber = db.prepare(
    'SELECT COALESCE(MAX(game_number), 0) AS n FROM games WHERE series_id = ?',
  )
  // Seats can change between games, so wins are counted by token, not index.
  const selectWins = db.prepare(`
    SELECT json_extract(state, '$.players[' || winner || '].token') AS token,
      COUNT(*) AS n
    FROM games
    WHERE series_id = ? AND phase = 'finished' AND version = ?
    GROUP BY token
  `)

  const insertCaptain = db.prepare(
    'INSERT OR IGNORE INTO captains (id, name) VALUES (?, ?)',
  )
  const insertSeat = db.prepare(
    'INSERT INTO captain_seats (token, captain_id, name) VALUES (?, ?, ?)',
  )
  // Typing in an email proves nothing, so a seat can only rename a captain,
  // or be told which entry is theirs, once it has finished a game.
  const finishSeat = db.prepare(
    'UPDATE captain_seats SET finished = 1 WHERE token = ?',
  )
  const renameCaptain = db.prepare(`
    UPDATE captains SET name = s.name FROM captain_seats s
    WHERE s.token = ? AND captains.id = s.captain_id
  `)
  // One email in two seats of the same game counts once, at its best.
  const insertResult = db.prepare(`
    INSERT INTO results (game_id, captain_id, won, points)
    SELECT ?, captain_id, ?, ? FROM captain_seats WHERE token = ?
    ON CONFLICT (game_id, captain_id) DO UPDATE SET
      won = MAX(won, excluded.won), points = MAX(points, excluded.points)
  `)
  const selectLeaders = db.prepare(`
    WITH totals AS (
      SELECT captain_id, COUNT(*) AS games, SUM(won) AS wins,
        SUM(points) AS points
      FROM results GROUP BY captain_id
    ), ranked AS (
      SELECT c.name, games, wins, points,
        ROW_NUMBER() OVER (
          ORDER BY wins DESC, points DESC, games, c.name
        ) AS rank,
        c.id IS (
          SELECT captain_id FROM captain_seats WHERE token = ? AND finished
        ) AS you
      FROM totals JOIN captains c ON c.id = captain_id
    )
    SELECT * FROM ranked WHERE rank <= ${LEADERBOARD_SIZE} OR you
    ORDER BY rank
  `)

  // Emails are only ever stored hashed, with a key made on first run.
  db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run(
    'email_key',
    randomBytes(32).toString('hex'),
  )
  const { value: emailKey } = db
    .prepare('SELECT value FROM settings WHERE key = ?')
    .get('email_key') as { value: string }
  const captainId = (email: string) =>
    createHmac('sha256', emailKey).update(email).digest('hex')

  return {
    createSeries(id, now) {
      insertSeries.run(id, now)
    },
    insertGame(state, now) {
      insertGame.run(
        state.id,
        state.seriesId,
        state.gameNumber,
        state.phase,
        state.winner,
        state.version,
        JSON.stringify(state),
        now,
        now,
      )
    },
    saveGame(state, now, results = []) {
      db.exec('BEGIN')
      try {
        updateGame.run(
          state.phase,
          state.winner,
          state.version,
          JSON.stringify(state),
          now,
          state.id,
        )
        for (const { token, won, points } of results) {
          insertResult.run(state.id, Number(won), points, token)
          finishSeat.run(token)
          renameCaptain.run(token)
        }
        db.exec('COMMIT')
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    },
    getGame(id) {
      const row = selectGame.get(id, STATE_VERSION) as
        | { state: string }
        | undefined
      return row ? (JSON.parse(row.state) as GameState) : null
    },
    nextGameNumber(seriesId) {
      const row = selectMaxNumber.get(seriesId) as { n: number }
      return row.n + 1
    },
    seriesWins(seriesId) {
      const rows = selectWins.all(seriesId, STATE_VERSION) as {
        token: string
        n: number
      }[]
      return new Map(rows.map((r) => [r.token, r.n]))
    },
    linkCaptain(token, email, name) {
      const id = captainId(email)
      insertCaptain.run(id, name)
      insertSeat.run(token, id, name)
    },
    leaderboard(token) {
      const rows = selectLeaders.all(token ?? null) as (Omit<
        LeaderboardEntry,
        'you'
      > & { you: number })[]
      return rows.map((row) => ({ ...row, you: row.you === 1 }))
    },
    close() {
      db.close()
    },
  }
}
