import type {
  GameStats,
  PlayerIndex,
  PlayerStats,
} from '@battleships/shared/types'
import type { GameState } from './types'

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
