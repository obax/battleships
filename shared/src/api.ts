import type {
  GameConfig,
  GameStats,
  Phase,
  PlacedShip,
  PlayerIndex,
  SeriesTally,
  Shot,
} from './types'

export interface CreateGameResponse {
  id: string
  players: [{ token: string; path: string }, { token: string; path: string }]
  /** One page showing both players' views, for playing against yourself. */
  devPath: string
}

export interface RematchResponse {
  id: string
  path: string
}

export type ViewStatus =
  | 'waiting_for_opponent'
  | 'place_your_ships'
  | 'waiting_for_placement'
  | 'your_turn'
  | 'their_turn'
  | 'you_won'
  | 'you_lost'

/**
 * Everything one player is allowed to know about the game. The opponent's
 * fleet is only ever revealed through this player's own shots.
 */
export interface GameView {
  id: string
  seriesId: string
  gameNumber: number
  phase: Phase
  status: ViewStatus
  config: GameConfig
  you: PlayerIndex
  yourTurn: boolean
  ownBoard: {
    fleet: PlacedShip[] | null
    /** Shots the opponent has fired at you. */
    incoming: Shot[]
  }
  targetBoard: {
    /** Shots you have fired at the opponent. */
    shots: Shot[]
    /** Opponent ships you have sunk. Every cell is one of your hits. */
    sunk: PlacedShip[]
  }
  opponent: {
    joined: boolean
    ready: boolean
  }
  lastShot: { by: PlayerIndex; shot: Shot } | null
  turn: number
  winner: PlayerIndex | null
  startedAt: number | null
  finishedAt: number | null
  nextGameId: string | null
  stats: GameStats
}

/** The view plus what the API layer knows about the surrounding series. */
export interface GameResponse extends GameView {
  series: SeriesTally
  /** Path the opponent should open, only while they have not joined. */
  invitePath: string | null
}
