import type { GameView } from '@battleships/shared/api'
import { SUDDEN_DEATH_SHOTS } from '@battleships/shared/types'
import type { CSSProperties } from 'react'
import { Flag } from '../../components/flag'
import { Backdrop, STAR_PATH } from '../../components/grid-lines'
import { Button, Heading } from '../../components/ui'
import { plural } from '../../lib/format'

export function SuddenDeathScreen({
  view,
  onContinue,
}: {
  view: GameView
  onContinue: () => void
}) {
  const finalists = view.players.filter((p) => !p.out)
  return (
    <main
      className="isolate flex min-h-svh flex-col bg-ink text-paper"
      style={
        {
          '--grid-accent': 'var(--color-accent-on-ink)',
          '--grid-ink': 'var(--color-paper)',
        } as CSSProperties
      }
    >
      <Backdrop />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-9 p-6">
        <Heading className="animate-pop text-[5.5rem]">Sudden death</Heading>
        <div className="grid grid-cols-2 gap-5">
          {finalists.map((p) => (
            <div key={p.index} className="flex min-w-0 flex-col gap-2">
              <Flag player={p.index} className="w-full border-paper" />
              <span className="truncate text-2xl font-medium">
                {p.index === view.you ? 'You' : p.name}
              </span>
              {plural(p.shipsLeft, 'ship')} left
            </div>
          ))}
        </div>
        <div aria-hidden="true" className="flex gap-3">
          {Array.from({ length: SUDDEN_DEATH_SHOTS }, (_, i) => (
            <svg
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed row of identical stars
              key={i}
              aria-hidden="true"
              viewBox="-8 -8 16 16"
              className="size-14 fill-accent-on-ink"
            >
              <path d={STAR_PATH} />
            </svg>
          ))}
        </div>
        <p className="text-2xl leading-snug">
          Time is of the essence. Three shots every turn, until one fleet is
          gone.
        </p>
        <Button variant="inverse" onClick={onContinue}>
          {view.turnPlayer === view.you ? 'Take your three shots' : 'Watch'}
        </Button>
      </div>
    </main>
  )
}
