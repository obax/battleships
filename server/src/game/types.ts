import type {
  GameConfig,
  Phase,
  PlacedShip,
  PlayerIndex,
  Shot,
} from '@battleships/shared/types'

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
