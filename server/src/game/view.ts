import type { GameView, ViewStatus } from '@battleships/shared/api'
import { sunkShips } from '@battleships/shared/board'
import type { PlayerIndex, Shot } from '@battleships/shared/types'
import { opponentOf, playerToMove } from './game'
import { gameStats } from './stats'
import type { GameState } from './types'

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
