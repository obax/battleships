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

export interface PlayerState {
  token: string
  /** True once the player has opened their link. */
  joined: boolean
  /** Null until the player has confirmed their placement. */
  fleet: PlacedShip[] | null
  /** Shots this player has fired at the opponent. */
  shots: Shot[]
}

export interface GameState {
  version: 1
  id: string
  seriesId: string
  /** 1-based position of this game within its series. */
  gameNumber: number
  config: GameConfig
  phase: Phase
  players: [PlayerState, PlayerState]
  startingPlayer: PlayerIndex
  /** Number of completed turns. */
  turn: number
  shotCount: number
  winner: PlayerIndex | null
  createdAt: number
  startedAt: number | null
  finishedAt: number | null
  /** Set once a rematch has been created from this game. */
  nextGameId: string | null
}

export interface SeriesTally {
  games: number
  wins: [number, number]
}
