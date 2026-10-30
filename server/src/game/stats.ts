import type { GameState, PlayerIndex } from './types'

export interface PlayerStats {
  shots: number
  hits: number
  /** Hits divided by shots, 0 when no shots have been fired. */
  accuracy: number
  shipsSunk: number
}

export interface GameStats {
  players: [PlayerStats, PlayerStats]
  /** Completed turns so far. */
  turns: number
  /** Milliseconds from the first shot being possible to now or the end. */
  durationMs: number
}

function playerStats(state: GameState, player: PlayerIndex): PlayerStats {
  const shots = state.players[player].shots
  const hits = shots.filter((s) => s.result === 'hit').length
  return {
    shots: shots.length,
    hits,
    accuracy: shots.length === 0 ? 0 : hits / shots.length,
    shipsSunk: shots.filter((s) => s.sunk !== null).length,
  }
}

export function gameStats(state: GameState, now: number): GameStats {
  const end = state.finishedAt ?? now
  return {
    players: [playerStats(state, 0), playerStats(state, 1)],
    turns: state.turn,
    durationMs: state.startedAt === null ? 0 : end - state.startedAt,
  }
}
