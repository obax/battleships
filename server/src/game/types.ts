import type {
  GameConfig,
  Phase,
  PlacedShip,
  PlayerIndex,
  Shot,
} from '@battleships/shared/types'

export const STATE_VERSION = 2

export interface PlayerState {
  token: string
  name: string
  /** Null until the player has confirmed their placement. */
  fleet: PlacedShip[] | null
  /** Shots fired at this player by anyone. */
  incoming: Shot[]
  /** The `seq` of the shot that sank the last ship, or null while afloat. */
  outAt: number | null
  /** The surviving captain this knocked-out player is secretly backing. */
  backing: PlayerIndex | null
  backedSinkings: number
}

export interface GameState {
  version: typeof STATE_VERSION
  id: string
  seriesId: string
  /** 1-based position of this game within its series. */
  gameNumber: number
  config: GameConfig
  phase: Phase
  /** In joining order. Seat 0 is the host. */
  players: PlayerState[]
  /** Who should open the firing if they are seated, else the host. */
  firstTurnToken: string | null
  turnPlayer: PlayerIndex | null
  shotsLeft: number
  suddenDeath: boolean
  /** When the current player was last known to be active. */
  activeAt: number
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
