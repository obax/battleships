import type { GameView } from '@battleships/shared/api'
import { formatCoord } from '@battleships/shared/board'
import type { Award, GameMode, PlayerIndex } from '@battleships/shared/types'

export function duration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`
}

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

export const MODE_LABELS: Record<
  GameMode,
  { name: string; detail: string; short: string }
> = {
  quick: {
    name: 'Quick',
    detail: '8×8 sea, three ships each.',
    short: '8×8, three ships',
  },
  classic: {
    name: 'Classic',
    detail: '10×10 sea, all five ships. A longer game.',
    short: '10×10, five ships',
  },
}

export const AWARD_LABELS: Record<Award, string> = {
  last_afloat: 'Completed on time',
  first_blood: 'First to exchange',
  best_backer: 'Best referral',
  sharpest_shot: 'Sharpest clause',
  ship_hunter: 'Chain breaker',
  most_wanted: 'Most chased',
  unluckiest_aim: 'Lost in the post',
  first_overboard: 'Fell through first',
  brave_captain: 'Subject to contract',
}

/** The last shot in words, from the reader's point of view. */
export function describeLastShot(view: GameView): string | null {
  if (!view.lastShot) return null
  const { shot, target } = view.lastShot
  const name = (p: PlayerIndex) =>
    p === view.you ? 'you' : view.players[p].name
  const owner = target === view.you ? 'your' : `${view.players[target].name}'s`
  const shooter = shot.by === view.you ? 'You' : view.players[shot.by].name
  const where = formatCoord(shot)
  if (!shot.sunk) {
    const verb = shot.result === 'hit' ? 'hit' : 'missed'
    return `${shooter} ${verb} ${name(target)} at ${where}.`
  }
  const sinking = `${shooter} sank ${owner} ${shot.sunk}!`
  if (!view.players[target].out) return sinking
  return `${sinking} ${target === view.you ? 'You are' : `${view.players[target].name} is`} out.`
}
