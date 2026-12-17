import {
  type Award,
  type PlayerIndex,
  type PlayerStats,
  POINTS,
  type Shot,
  type Standing,
} from '@battleships/shared/types'
import type { GameState } from './types'

export function shotsInOrder(state: GameState): Shot[] {
  return state.players.flatMap((p) => p.incoming).sort((a, b) => a.seq - b.seq)
}

export function playerStats(
  state: GameState,
  player: PlayerIndex,
): PlayerStats {
  const shots = shotsInOrder(state).filter((s) => s.by === player)
  const hits = shots.filter((s) => s.result === 'hit').length
  const shipsSunk = shots.filter((s) => s.sunk !== null).length
  const { backedSinkings } = state.players[player]
  return {
    shots: shots.length,
    hits,
    accuracy: shots.length === 0 ? 0 : hits / shots.length,
    shipsSunk,
    backedSinkings,
    points:
      hits * POINTS.hit +
      shipsSunk * POINTS.sinking +
      backedSinkings * POINTS.backedSinking,
  }
}

/** The survivor first, then points; a tie goes to whoever lasted longer. */
export function finalStandings(state: GameState): Standing[] {
  const awards = assignAwards(state)
  return state.players
    .map((_, player) => ({
      player,
      ...playerStats(state, player),
      award: awards[player],
    }))
    .sort(
      (a, b) =>
        Number(b.player === state.winner) - Number(a.player === state.winner) ||
        b.points - a.points ||
        (state.players[b.player].outAt ?? 0) -
          (state.players[a.player].outAt ?? 0),
    )
}

/**
 * One award each. The winner always takes `last_afloat`; every other award
 * goes to the player who leads that measure among the rest, so a title is
 * never handed to someone who did not earn it. Anyone left over is brave.
 */
function assignAwards(state: GameState): Award[] {
  const all = shotsInOrder(state)
  const by = (p: PlayerIndex) => all.filter((s) => s.by === p)
  const stats = state.players.map((_, p) => playerStats(state, p))
  const firstHit = all.find((s) => s.result === 'hit')?.by
  const firstOut = Math.min(...state.players.map((p) => p.outAt ?? Infinity))

  const measures: [Award, (p: PlayerIndex) => number][] = [
    ['first_blood', (p) => Number(p === firstHit)],
    ['best_backer', (p) => stats[p].backedSinkings],
    ['sharpest_shot', (p) => (stats[p].shots >= 3 ? stats[p].accuracy : 0)],
    ['ship_hunter', (p) => stats[p].shipsSunk],
    ['first_overboard', (p) => Number(state.players[p].outAt === firstOut)],
    ['unluckiest_aim', (p) => longestMissRun(by(p))],
    ['most_wanted', (p) => state.players[p].incoming.length],
  ]

  const awards = state.players.map((_, p): Award | null =>
    p === state.winner ? 'last_afloat' : null,
  )
  const rest = state.players.map((_, p) => p).filter((p) => p !== state.winner)
  for (const [award, measure] of measures) {
    const best = Math.max(...rest.map(measure))
    if (best <= 0) continue
    const leader = rest.find((p) => measure(p) === best && awards[p] === null)
    if (leader !== undefined) awards[leader] = award
  }
  return awards.map((a) => a ?? 'brave_captain')
}

function longestMissRun(shots: Shot[]): number {
  let run = 0
  let longest = 0
  for (const s of shots) {
    run = s.result === 'miss' ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return longest
}
