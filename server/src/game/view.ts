import { opponentOf, playerToMove, sunkShips } from './game'
import { type GameStats, gameStats } from './stats'
import type {
  GameConfig,
  GameState,
  Phase,
  PlacedShip,
  PlayerIndex,
  SeriesTally,
  Shot,
} from './types'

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

export function viewFor(
  state: GameState,
  you: PlayerIndex,
  now: number,
): GameView {
  const me = state.players[you]
  const them = state.players[opponentOf(you)]
  const mover = playerToMove(state)
  const allShots = [...me.shots, ...them.shots]
  const last = allShots.reduce<Shot | null>(
    (best, s) => (best === null || s.seq > best.seq ? s : best),
    null,
  )

  return {
    id: state.id,
    seriesId: state.seriesId,
    gameNumber: state.gameNumber,
    phase: state.phase,
    status: statusFor(state, you),
    config: state.config,
    you,
    yourTurn: mover === you,
    ownBoard: { fleet: me.fleet, incoming: them.shots },
    targetBoard: {
      shots: me.shots,
      sunk: them.fleet ? sunkShips(them.fleet, me.shots) : [],
    },
    opponent: { joined: them.joined, ready: them.fleet !== null },
    lastShot:
      last === null
        ? null
        : { by: me.shots.includes(last) ? you : opponentOf(you), shot: last },
    turn: state.turn,
    winner: state.winner,
    startedAt: state.startedAt,
    finishedAt: state.finishedAt,
    nextGameId: state.nextGameId,
    stats: gameStats(state, now),
  }
}

function statusFor(state: GameState, you: PlayerIndex): ViewStatus {
  switch (state.phase) {
    case 'waiting':
      return 'waiting_for_opponent'
    case 'placing':
      return state.players[you].fleet
        ? 'waiting_for_placement'
        : 'place_your_ships'
    case 'p1_turn':
    case 'p2_turn':
      return playerToMove(state) === you ? 'your_turn' : 'their_turn'
    case 'finished':
      return state.winner === you ? 'you_won' : 'you_lost'
  }
}
