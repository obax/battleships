import type { GameView } from '@battleships/shared/api'
import { sunkShips } from '@battleships/shared/board'
import {
  IDLE_SKIP_MS,
  type PlayerIndex,
  POINTS,
} from '@battleships/shared/types'
import { canPick, shipsLeft } from './game'
import { finalStandings, shotsInOrder } from './stats'
import type { GameState } from './types'

/**
 * What `you` may see. Every field is copied out by name, so a new secret on
 * the state stays secret until someone chooses to publish it here.
 */
export function viewFor(
  state: GameState,
  you: PlayerIndex,
  now: number,
  winsByToken: ReadonlyMap<string, number> = new Map(),
): GameView {
  const me = state.players[you]
  const last = shotsInOrder(state).at(-1)

  return {
    id: state.id,
    gameNumber: state.gameNumber,
    phase: state.phase,
    config: state.config,
    you,
    yourFleet: me.fleet,
    players: state.players.map((p, index) => ({
      index,
      name: p.name,
      host: index === 0,
      ready: p.fleet !== null,
      out: p.outAt !== null,
      incoming: p.incoming,
      sunk: p.fleet ? sunkShips(p.fleet, p.incoming) : [],
      shipsLeft: shipsLeft(p),
      wins: winsByToken.get(p.token) ?? 0,
    })),
    turnPlayer: state.turnPlayer,
    shotsLeft: state.shotsLeft,
    suddenDeath: state.suddenDeath,
    skipInMs:
      state.turnPlayer === null
        ? null
        : Math.max(0, state.activeAt + IDLE_SKIP_MS - now),
    lastShot: last
      ? {
          target: state.players.findIndex((p) => p.incoming.includes(last)),
          shot: last,
        }
      : null,
    backing:
      me.outAt === null
        ? null
        : {
            pick: me.backing,
            canPick: canPick(state, you),
            points: me.backedSinkings * POINTS.backedSinking,
          },
    standings: state.phase === 'finished' ? finalStandings(state) : null,
    turns: state.turn,
    durationMs:
      state.startedAt === null
        ? 0
        : (state.finishedAt ?? now) - state.startedAt,
    nextGameId: state.nextGameId,
  }
}
