import { DatabaseSync } from 'node:sqlite'
import { type GameState, STATE_VERSION } from './game/types'

/**
 * SQLite persistence. Each game is a versioned JSON blob plus a few columns
 * worth querying on; the series table only exists so games can be grouped.
 */
export interface Store {
  createSeries(id: string, now: number): void
  insertGame(state: GameState, now: number): void
  saveGame(state: GameState, now: number): void
  getGame(id: string): GameState | null
  nextGameNumber(seriesId: string): number
  /** Games won in a series, keyed by player token. */
  seriesWins(seriesId: string): Map<string, number>
  close(): void
}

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
    saveGame(state, now) {
      updateGame.run(
        state.phase,
        state.winner,
        state.version,
        JSON.stringify(state),
        now,
        state.id,
      )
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
    close() {
      db.close()
    },
  }
}
