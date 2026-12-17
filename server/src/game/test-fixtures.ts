import type {
  GameMode,
  Placement,
  PlayerIndex,
} from '@battleships/shared/types'
import { applyEvent, createGame } from './game'
import type { GameState } from './types'

/**
 * A readable Quick fleet: each ship on its own row, bow at column 0.
 *
 *   A: S S S S . . . .
 *   B: P P P . . . . .
 *   C: G G . . . . . .
 */
export const ROW_FLEET: Placement[] = [
  { ship: 'HMS Slow Search', row: 0, col: 0, orientation: 'horizontal' },
  { ship: 'HMS Lost Paperwork', row: 1, col: 0, orientation: 'horizontal' },
  { ship: 'HMS Gazumper', row: 2, col: 0, orientation: 'horizontal' },
]

/** The same idea for Classic's five ships. */
export const CLASSIC_ROW_FLEET: Placement[] = [
  { ship: 'HMS Broken Chain', row: 0, col: 0, orientation: 'horizontal' },
  { ship: 'HMS Slow Search', row: 1, col: 0, orientation: 'horizontal' },
  { ship: 'HMS Lost Paperwork', row: 2, col: 0, orientation: 'horizontal' },
  { ship: 'HMS Endless Enquiry', row: 3, col: 0, orientation: 'horizontal' },
  { ship: 'HMS Gazumper', row: 4, col: 0, orientation: 'horizontal' },
]

export const SHIP_CELLS = {
  search: [0, 1, 2, 3].map((col) => ({ row: 0, col })),
  paperwork: [0, 1, 2].map((col) => ({ row: 1, col })),
  gazumper: [0, 1].map((col) => ({ row: 2, col })),
}
export const ALL_CELLS = Object.values(SHIP_CELLS).flat()

export function newLobby(players = 2, mode: GameMode = 'quick'): GameState {
  let state = createGame({
    id: 'g1',
    seriesId: 's1',
    gameNumber: 1,
    mode,
    host: { token: 'tok-0', name: 'P0' },
    now: 1000,
  })
  for (let i = 1; i < players; i++) {
    state = applyEvent(
      state,
      { type: 'join', token: `tok-${i}`, name: `P${i}` },
      1000,
    )
  }
  return state
}

/** Everyone has placed ROW_FLEET and the host has started; seat 0 to move. */
export function gameInPlay(players = 2): GameState {
  let state = newLobby(players)
  for (let player = 0; player < players; player++) {
    state = applyEvent(
      state,
      { type: 'place', player, placements: ROW_FLEET },
      1001,
    )
  }
  return applyEvent(state, { type: 'start', player: 0 }, 1002)
}

export function fireAt(
  state: GameState,
  player: PlayerIndex,
  target: PlayerIndex,
  row: number,
  col: number,
  now = 2000,
): GameState {
  return applyEvent(
    state,
    { type: 'fire', player, target, at: { row, col } },
    now,
  )
}

/** Miss on purpose: ROW_FLEET never occupies the rows below C. */
export function miss(state: GameState, target: PlayerIndex): GameState {
  const used = new Set(
    state.players[target].incoming.map((s) => s.row * 8 + s.col),
  )
  let cell = 63
  while (used.has(cell)) cell--
  const player = state.turnPlayer as PlayerIndex
  return fireAt(state, player, target, Math.floor(cell / 8), cell % 8)
}

/**
 * `attacker` hits every cell in turn; whoever else is up misses, aiming at
 * the attacker so that nobody else's board is disturbed.
 */
export function hitAll(
  start: GameState,
  attacker: PlayerIndex,
  target: PlayerIndex,
  cells: readonly { row: number; col: number }[],
): GameState {
  let state = start
  for (const { row, col } of cells) {
    while (state.turnPlayer !== attacker) state = miss(state, attacker)
    state = fireAt(state, attacker, target, row, col)
  }
  return state
}
