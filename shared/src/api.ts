import type {
  Coord,
  GameConfig,
  GameMode,
  Phase,
  PlacedShip,
  PlayerIndex,
  Shot,
  Standing,
} from './types'

export interface JoinRequest {
  name: string
  /** Optional: counts this player's games towards the leaderboard. */
  email?: string
}

export interface CreateGameRequest extends JoinRequest {
  mode: GameMode
}

/** Your private seat. Anyone holding the token plays as you. */
export interface SeatResponse {
  id: string
  token: string
  path: string
}

/** What someone holding only the invite link can see. */
export interface InviteResponse {
  id: string
  mode: GameMode
  players: string[]
  status: 'open' | 'full' | 'started'
}

/** One captain's record. Never carries the email behind it. */
export interface LeaderboardEntry {
  rank: number
  name: string
  games: number
  wins: number
  points: number
  you: boolean
}

export interface FireRequest extends Coord {
  target: PlayerIndex
}

/** What everyone can see about one player. */
export interface PublicPlayer {
  index: PlayerIndex
  name: string
  host: boolean
  /** Fleet placed and confirmed. */
  ready: boolean
  /** Fleet sunk. */
  out: boolean
  /** Every shot fired at this board, whoever fired it. */
  incoming: Shot[]
  /** Ships whose every cell has been hit. */
  sunk: PlacedShip[]
  shipsLeft: number
  /** Games won in this series. */
  wins: number
}

/**
 * Everything one player is allowed to know. Intact enemy ships, other
 * players' tokens and their secret picks never appear here.
 */
export interface GameView {
  id: string
  gameNumber: number
  phase: Phase
  config: GameConfig
  you: PlayerIndex
  yourFleet: PlacedShip[] | null
  players: PublicPlayer[]
  /** Whose turn it is, or null when nobody is firing. */
  turnPlayer: PlayerIndex | null
  shotsLeft: number
  suddenDeath: boolean
  /** Milliseconds until others may skip the current player. */
  skipInMs: number | null
  lastShot: { target: PlayerIndex; shot: Shot } | null
  /** Set once you are knocked out. */
  backing: { pick: PlayerIndex | null; canPick: boolean; points: number } | null
  /** The final table, best first. Null until the game is finished. */
  standings: Standing[] | null
  turns: number
  durationMs: number
  nextGameId: string | null
}
