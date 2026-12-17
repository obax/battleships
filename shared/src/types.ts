export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 6
export const MAX_NAME_LENGTH = 16

/** Each ship is a house-buying pain point, so sinking one feels deserved. */
export type ShipName =
  | 'HMS Broken Chain'
  | 'HMS Slow Search'
  | 'HMS Lost Paperwork'
  | 'HMS Endless Enquiry'
  | 'HMS Gazumper'

export interface ShipSpec {
  name: ShipName
  size: number
}

export const STANDARD_FLEET: readonly ShipSpec[] = [
  { name: 'HMS Broken Chain', size: 5 },
  { name: 'HMS Slow Search', size: 4 },
  { name: 'HMS Lost Paperwork', size: 3 },
  { name: 'HMS Endless Enquiry', size: 3 },
  { name: 'HMS Gazumper', size: 2 },
]

export const QUICK_FLEET: readonly ShipSpec[] = [
  { name: 'HMS Slow Search', size: 4 },
  { name: 'HMS Lost Paperwork', size: 3 },
  { name: 'HMS Gazumper', size: 2 },
]

export type Orientation = 'horizontal' | 'vertical'

export interface Coord {
  row: number
  col: number
}

/** Where a player wants one ship to go. The bow is at (row, col). */
export interface Placement {
  ship: ShipName
  row: number
  col: number
  orientation: Orientation
}

/** A ship once it is on the board. */
export interface PlacedShip {
  name: ShipName
  cells: Coord[]
}

export type ShotResult = 'hit' | 'miss'

/** Seat number, 0-based, in the order players joined. */
export type PlayerIndex = number

export interface Shot {
  row: number
  col: number
  result: ShotResult
  /** Who fired it. Damage from every attacker lands on the same board. */
  by: PlayerIndex
  /** Name of the ship this shot sank, if any. */
  sunk: ShipName | null
  /** Global order of the shot within the game (0-based). */
  seq: number
  at: number
}

export type GameMode = 'quick' | 'classic'

export interface GameConfig {
  mode: GameMode
  boardSize: number
  fleet: readonly ShipSpec[]
}

export const GAME_MODES: Record<GameMode, GameConfig> = {
  quick: { mode: 'quick', boardSize: 8, fleet: QUICK_FLEET },
  classic: { mode: 'classic', boardSize: 10, fleet: STANDARD_FLEET },
}

/** Shots per turn once Sudden Death has started. */
export const SUDDEN_DEATH_SHOTS = 3

/** How long a player can sit on their turn before others may skip them. */
export const IDLE_SKIP_MS = 30_000

export const POINTS = { hit: 1, sinking: 3, backedSinking: 2 } as const

/**
 * - `lobby`: seats are open; players place their fleets as they arrive.
 * - `playing`: the line-up is sealed and turns are being taken.
 * - `finished`: one fleet is left.
 */
export type Phase = 'lobby' | 'playing' | 'finished'

export type Award =
  | 'last_afloat'
  | 'first_blood'
  | 'best_backer'
  | 'sharpest_shot'
  | 'ship_hunter'
  | 'most_wanted'
  | 'unluckiest_aim'
  | 'first_overboard'
  | 'brave_captain'

export interface PlayerStats {
  shots: number
  hits: number
  /** Hits divided by shots, 0 when no shots have been fired. */
  accuracy: number
  shipsSunk: number
  /** Ships sunk by captains this player was backing at the time. */
  backedSinkings: number
  points: number
}

/** One line of the final table, best first. */
export interface Standing extends PlayerStats {
  player: PlayerIndex
  award: Award
}
