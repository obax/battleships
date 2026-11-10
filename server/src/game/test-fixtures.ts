import {
  DEFAULT_CONFIG,
  type GameConfig,
  type Placement,
  type PlayerIndex,
} from '@battleships/shared/types'
import { applyEvent, createGame } from './game'
import type { GameState } from './types'

/**
 * A readable fleet: each ship on its own row, bow at column 0.
 *
 *   A: C C C C C . . . . .
 *   B: B B B B . . . . . .
 *   C: R R R . . . . . . .
 *   D: S S S . . . . . . .
 *   E: D D . . . . . . . .
 */
export const ROW_FLEET: Placement[] = [
  { ship: 'Carrier', row: 0, col: 0, orientation: 'horizontal' },
  { ship: 'Battleship', row: 1, col: 0, orientation: 'horizontal' },
  { ship: 'Cruiser', row: 2, col: 0, orientation: 'horizontal' },
  { ship: 'Submarine', row: 3, col: 0, orientation: 'horizontal' },
  { ship: 'Destroyer', row: 4, col: 0, orientation: 'horizontal' },
]

export function newGame(config?: Partial<GameConfig>): GameState {
  return createGame({
    id: 'g1',
    seriesId: 's1',
    gameNumber: 1,
    tokens: ['tok-a', 'tok-b'],
    startingPlayer: 0,
    now: 1000,
    config: { ...DEFAULT_CONFIG, ...config },
  })
}

/** Both players joined and placed ROW_FLEET; player 0 to move. */
export function gameInPlay(config?: Partial<GameConfig>): GameState {
  let state = newGame(config)
  state = applyEvent(state, { type: 'join', player: 0 }, 1001)
  state = applyEvent(state, { type: 'join', player: 1 }, 1002)
  state = applyEvent(
    state,
    { type: 'place', player: 0, placements: ROW_FLEET },
    1003,
  )
  state = applyEvent(
    state,
    { type: 'place', player: 1, placements: ROW_FLEET },
    1004,
  )
  return state
}

export function fireAt(
  state: GameState,
  player: PlayerIndex,
  row: number,
  col: number,
  now = 2000,
): GameState {
  return applyEvent(state, { type: 'fire', player, target: { row, col } }, now)
}

/** Miss on purpose: ROW_FLEET never occupies the bottom rows. */
export function passTurn(state: GameState, player: PlayerIndex): GameState {
  const shots = state.players[player].shots.length
  // Walk the empty bottom rows so repeated passes never re-fire a square.
  return fireAt(state, player, 9 - Math.floor(shots / 10), shots % 10)
}
