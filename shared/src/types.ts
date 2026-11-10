export const BOARD_SIZE = 10

export type ShipName =
  | 'Carrier'
  | 'Battleship'
  | 'Cruiser'
  | 'Submarine'
  | 'Destroyer'

export interface ShipSpec {
  name: ShipName
  size: number
}

export const STANDARD_FLEET: readonly ShipSpec[] = [
  { name: 'Carrier', size: 5 },
  { name: 'Battleship', size: 4 },
  { name: 'Cruiser', size: 3 },
  { name: 'Submarine', size: 3 },
  { name: 'Destroyer', size: 2 },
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

export interface Shot {
  row: number
  col: number
  result: ShotResult
  /** Name of the ship this shot sank, if any. */
  sunk: ShipName | null
  /** Global order of the shot within the game (0-based). */
  seq: number
  at: number
}

export type PlayerIndex = 0 | 1

/**
 * How turns pass after a shot.
 * - `alternate`: classic rules, every shot ends your turn.
 * - `shoot_again_on_hit`: a hit earns another shot.
 */
export type TurnRule = 'alternate' | 'shoot_again_on_hit'

export interface GameConfig {
  boardSize: number
  fleet: readonly ShipSpec[]
  turnRule: TurnRule
}

export type Phase = 'waiting' | 'placing' | 'p1_turn' | 'p2_turn' | 'finished'

export interface SeriesTally {
  games: number
  wins: [number, number]
}

export const DEFAULT_CONFIG: GameConfig = {
  boardSize: BOARD_SIZE,
  fleet: STANDARD_FLEET,
  turnRule: 'alternate',
}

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
