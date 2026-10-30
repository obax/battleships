import { buildFleet, coordKey, formatCoord, inBounds, shipAt } from './board'
import { GameError } from './errors'
import {
  BOARD_SIZE,
  type Coord,
  type GameConfig,
  type GameState,
  type Phase,
  type PlacedShip,
  type Placement,
  type PlayerIndex,
  type Shot,
  STANDARD_FLEET,
} from './types'

export const DEFAULT_CONFIG: GameConfig = {
  boardSize: BOARD_SIZE,
  fleet: STANDARD_FLEET,
  turnRule: 'alternate',
}

export interface CreateGameParams {
  id: string
  seriesId: string
  gameNumber: number
  tokens: [string, string]
  startingPlayer: PlayerIndex
  now: number
  config?: Partial<GameConfig>
}

export function createGame(params: CreateGameParams): GameState {
  return {
    version: 1,
    id: params.id,
    seriesId: params.seriesId,
    gameNumber: params.gameNumber,
    config: { ...DEFAULT_CONFIG, ...params.config },
    phase: 'waiting',
    players: [
      { token: params.tokens[0], joined: false, fleet: null, shots: [] },
      { token: params.tokens[1], joined: false, fleet: null, shots: [] },
    ],
    startingPlayer: params.startingPlayer,
    turn: 0,
    shotCount: 0,
    winner: null,
    createdAt: params.now,
    startedAt: null,
    finishedAt: null,
    nextGameId: null,
  }
}

export type GameEvent =
  | { type: 'join'; player: PlayerIndex }
  | { type: 'place'; player: PlayerIndex; placements: Placement[] }
  | { type: 'fire'; player: PlayerIndex; target: Coord }

export function opponentOf(player: PlayerIndex): PlayerIndex {
  return player === 0 ? 1 : 0
}

export function turnPhase(player: PlayerIndex): Phase {
  return player === 0 ? 'p1_turn' : 'p2_turn'
}

export function playerToMove(state: GameState): PlayerIndex | null {
  if (state.phase === 'p1_turn') return 0
  if (state.phase === 'p2_turn') return 1
  return null
}

/**
 * The game's one state machine. Every phase change happens here.
 * Returns a new state and never mutates the one passed in; throws a
 * GameError when the event is not legal in the current state.
 */
export function applyEvent(
  state: GameState,
  event: GameEvent,
  now: number,
): GameState {
  const next = structuredClone(state)
  switch (event.type) {
    case 'join':
      return join(next, event.player)
    case 'place':
      return place(next, event.player, event.placements, now)
    case 'fire':
      return fire(next, event.player, event.target, now)
  }
}

function join(state: GameState, player: PlayerIndex): GameState {
  state.players[player].joined = true
  if (state.phase === 'waiting' && state.players.every((p) => p.joined)) {
    state.phase = 'placing'
  }
  return state
}

function place(
  state: GameState,
  player: PlayerIndex,
  placements: Placement[],
  now: number,
): GameState {
  if (state.phase !== 'placing') {
    throw new GameError(
      'wrong_phase',
      'Ships can only be placed in the placing phase',
    )
  }
  if (state.players[player].fleet) {
    throw new GameError('already_placed', 'You have already placed your ships')
  }
  state.players[player].fleet = buildFleet(placements, state.config)
  if (state.players.every((p) => p.fleet)) {
    state.phase = turnPhase(state.startingPlayer)
    state.startedAt = now
  }
  return state
}

function fire(
  state: GameState,
  player: PlayerIndex,
  target: Coord,
  now: number,
): GameState {
  if (playerToMove(state) === null) {
    throw new GameError('wrong_phase', 'The game is not in play')
  }
  if (playerToMove(state) !== player) {
    throw new GameError('not_your_turn', 'It is not your turn')
  }
  if (!inBounds(target, state.config.boardSize)) {
    throw new GameError('out_of_bounds', 'That square is off the board')
  }
  const me = state.players[player]
  if (me.shots.some((s) => coordKey(s) === coordKey(target))) {
    throw new GameError(
      'already_shot',
      `You have already fired at ${formatCoord(target)}`,
    )
  }

  const opponent = state.players[opponentOf(player)]
  const fleet = opponent.fleet as PlacedShip[]
  const ship = shipAt(fleet, target)
  const shot: Shot = {
    row: target.row,
    col: target.col,
    result: ship ? 'hit' : 'miss',
    sunk: null,
    seq: state.shotCount++,
    at: now,
  }
  me.shots.push(shot)
  if (ship && isSunk(ship, me.shots)) {
    shot.sunk = ship.name
  }

  if (fleet.every((s) => isSunk(s, me.shots))) {
    state.phase = 'finished'
    state.winner = player
    state.finishedAt = now
    state.turn += 1
    return state
  }

  const keepTurn = state.config.turnRule === 'shoot_again_on_hit' && ship
  if (!keepTurn) {
    state.phase = turnPhase(opponentOf(player))
    state.turn += 1
  }
  return state
}

export function isSunk(ship: PlacedShip, shots: readonly Shot[]): boolean {
  const hits = new Set(
    shots.filter((s) => s.result === 'hit').map((s) => coordKey(s)),
  )
  return ship.cells.every((c) => hits.has(coordKey(c)))
}

export function sunkShips(
  fleet: readonly PlacedShip[],
  shots: readonly Shot[],
): PlacedShip[] {
  return fleet.filter((ship) => isSunk(ship, shots))
}
