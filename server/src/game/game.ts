import {
  buildFleet,
  coordKey,
  formatCoord,
  inBounds,
  isSunk,
  shipAt,
  sunkShips,
} from '@battleships/shared/board'
import { GameError } from '@battleships/shared/errors'
import {
  type Coord,
  GAME_MODES,
  type GameMode,
  IDLE_SKIP_MS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type PlacedShip,
  type Placement,
  type PlayerIndex,
  type Shot,
  SUDDEN_DEATH_SHOTS,
} from '@battleships/shared/types'
import { type GameState, type PlayerState, STATE_VERSION } from './types'

export interface CreateGameParams {
  id: string
  seriesId: string
  gameNumber: number
  mode: GameMode
  host: { token: string; name: string }
  firstTurnToken?: string | null
  now: number
}

export function createGame(params: CreateGameParams): GameState {
  return {
    version: STATE_VERSION,
    id: params.id,
    seriesId: params.seriesId,
    gameNumber: params.gameNumber,
    config: GAME_MODES[params.mode],
    phase: 'lobby',
    players: [newPlayer(params.host.token, params.host.name)],
    firstTurnToken: params.firstTurnToken ?? null,
    turnPlayer: null,
    shotsLeft: 0,
    suddenDeath: false,
    activeAt: params.now,
    turn: 0,
    shotCount: 0,
    winner: null,
    createdAt: params.now,
    startedAt: null,
    finishedAt: null,
    nextGameId: null,
  }
}

function newPlayer(token: string, name: string): PlayerState {
  return {
    token,
    name,
    fleet: null,
    incoming: [],
    outAt: null,
    backing: null,
    backedSinkings: 0,
  }
}

export type GameEvent =
  | { type: 'join'; token: string; name: string }
  | { type: 'remove'; player: PlayerIndex; target: PlayerIndex }
  | { type: 'place'; player: PlayerIndex; placements: Placement[] }
  | { type: 'start'; player: PlayerIndex }
  | { type: 'fire'; player: PlayerIndex; target: PlayerIndex; at: Coord }
  | { type: 'skip'; player: PlayerIndex }
  | { type: 'back'; player: PlayerIndex; pick: PlayerIndex }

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
      return join(next, event.token, event.name)
    case 'remove':
      return remove(next, event.player, event.target)
    case 'place':
      return place(next, event.player, event.placements)
    case 'start':
      return start(next, event.player, now)
    case 'fire':
      return fire(next, event.player, event.target, event.at, now)
    case 'skip':
      return skip(next, event.player, now)
    case 'back':
      return back(next, event.player, event.pick)
  }
}

export function isAfloat(state: GameState, player: PlayerIndex): boolean {
  return state.players[player]?.outAt === null
}

/** A knocked-out player may pick once, and again if their captain sinks. */
export function canPick(state: GameState, player: PlayerIndex): boolean {
  const { backing } = state.players[player]
  return (
    state.phase === 'playing' &&
    !isAfloat(state, player) &&
    (backing === null || !isAfloat(state, backing))
  )
}

function requireLobby(state: GameState) {
  if (state.phase !== 'lobby') {
    throw new GameError('wrong_phase', 'This game has already started')
  }
}

function requireHost(player: PlayerIndex) {
  if (player !== 0) {
    throw new GameError('not_host', 'Only the host can do that')
  }
}

function join(state: GameState, token: string, name: string): GameState {
  requireLobby(state)
  if (state.players.length >= MAX_PLAYERS) {
    throw new GameError('game_full', 'This game is full')
  }
  const taken = new Set(state.players.map((p) => p.name.toLowerCase()))
  let unique = name
  for (let n = 2; taken.has(unique.toLowerCase()); n++) unique = `${name} ${n}`
  state.players.push(newPlayer(token, unique))
  return state
}

/** Lets the host clear a seat that would otherwise hold up the start. */
function remove(
  state: GameState,
  player: PlayerIndex,
  target: PlayerIndex,
): GameState {
  requireLobby(state)
  requireHost(player)
  const seat = state.players[target]
  if (target === 0 || !seat || seat.fleet) {
    throw new GameError(
      'invalid_target',
      'Only players who are still placing ships can be removed',
    )
  }
  state.players.splice(target, 1)
  return state
}

function place(
  state: GameState,
  player: PlayerIndex,
  placements: Placement[],
): GameState {
  requireLobby(state)
  if (state.players[player].fleet) {
    throw new GameError('already_placed', 'You have already placed your ships')
  }
  state.players[player].fleet = buildFleet(placements, state.config)
  return state
}

function start(state: GameState, player: PlayerIndex, now: number): GameState {
  requireLobby(state)
  requireHost(player)
  if (state.players.length < MIN_PLAYERS) {
    throw new GameError('not_ready', 'You need at least two players')
  }
  if (!state.players.every((p) => p.fleet)) {
    throw new GameError('not_ready', 'Some players are still placing ships')
  }
  const first = state.players.findIndex((p) => p.token === state.firstTurnToken)
  state.phase = 'playing'
  state.startedAt = now
  beginTurn(state, Math.max(first, 0), now)
  return state
}

function beginTurn(state: GameState, player: PlayerIndex, now: number) {
  state.turnPlayer = player
  state.shotsLeft = state.suddenDeath ? SUDDEN_DEATH_SHOTS : 1
  state.activeAt = now
}

/** Pass the turn clockwise to the next player still afloat. */
function endTurn(state: GameState, now: number) {
  const count = state.players.length
  let next = state.turnPlayer ?? 0
  do {
    next = (next + 1) % count
  } while (!isAfloat(state, next))
  state.turn += 1
  beginTurn(state, next, now)
}

function fire(
  state: GameState,
  player: PlayerIndex,
  target: PlayerIndex,
  at: Coord,
  now: number,
): GameState {
  if (state.phase !== 'playing') {
    throw new GameError('wrong_phase', 'The game is not in play')
  }
  if (state.turnPlayer !== player) {
    throw new GameError('not_your_turn', 'It is not your turn')
  }
  if (target === player || !isAfloat(state, target)) {
    throw new GameError('invalid_target', 'Pick an opponent who is afloat')
  }
  if (!inBounds(at, state.config.boardSize)) {
    throw new GameError('out_of_bounds', 'That square is off the board')
  }
  const victim = state.players[target]
  if (victim.incoming.some((s) => coordKey(s) === coordKey(at))) {
    throw new GameError(
      'already_shot',
      `${formatCoord(at)} has already been fired at`,
    )
  }

  const fleet = victim.fleet as PlacedShip[]
  const ship = shipAt(fleet, at)
  const shot: Shot = {
    row: at.row,
    col: at.col,
    result: ship ? 'hit' : 'miss',
    by: player,
    sunk: null,
    seq: state.shotCount++,
    at: now,
  }
  victim.incoming.push(shot)
  if (ship && isSunk(ship, victim.incoming)) {
    shot.sunk = ship.name
    // Scored before the victim can pick, so nobody profits from their own end.
    for (const p of state.players) {
      if (p.backing === player) p.backedSinkings += 1
    }
    if (sunkShips(fleet, victim.incoming).length === fleet.length) {
      victim.outAt = shot.seq
    }
  }

  const afloat = state.players.filter((p) => p.outAt === null)
  if (afloat.length === 1) {
    state.phase = 'finished'
    state.winner = player
    state.finishedAt = now
    state.turn += 1
    state.turnPlayer = null
    state.shotsLeft = 0
    return state
  }

  if (!state.suddenDeath && afloat.length === 2) {
    state.suddenDeath = afloat.some((p) => shipsLeft(p) === 1)
  }
  state.shotsLeft -= 1
  state.activeAt = now
  if (state.shotsLeft === 0) endTurn(state, now)
  return state
}

export function shipsLeft({ fleet, incoming }: PlayerState): number {
  return fleet ? fleet.length - sunkShips(fleet, incoming).length : 0
}

function skip(state: GameState, player: PlayerIndex, now: number): GameState {
  if (state.phase !== 'playing') {
    throw new GameError('wrong_phase', 'The game is not in play')
  }
  if (state.turnPlayer === player) {
    throw new GameError('invalid_target', 'You cannot skip yourself')
  }
  if (now - state.activeAt < IDLE_SKIP_MS) {
    throw new GameError('not_idle', 'Give them a little longer')
  }
  endTurn(state, now)
  return state
}

function back(
  state: GameState,
  player: PlayerIndex,
  pick: PlayerIndex,
): GameState {
  if (!canPick(state, player)) {
    throw new GameError('cannot_back', 'You cannot change who you back now')
  }
  if (!isAfloat(state, pick)) {
    throw new GameError('cannot_back', 'Back a captain who is still afloat')
  }
  state.players[player].backing = pick
  return state
}
