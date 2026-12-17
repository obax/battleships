import type { GameView } from '@battleships/shared/api'
import { type PlayerIndex, POINTS } from '@battleships/shared/types'
import { useState } from 'react'
import { Flag } from '../../components/flag'
import { Backdrop } from '../../components/grid-lines'
import { Button, Heading, Page } from '../../components/ui'
import type { Act } from '../../hooks/use-game'
import { describeLastShot, plural } from '../../lib/format'

interface Props {
  view: GameView
  busy: boolean
  act: Act
}

/** Shown when you are knocked out, and again if your captain goes down. */
export function BackingScreen({ view, busy, act }: Props) {
  const survivors = view.players.filter((p) => !p.out)
  const [choice, setChoice] = useState<PlayerIndex>(survivors[0].index)
  // The captain you were eyeing may go down while you decide.
  const pick = survivors.find((p) => p.index === choice) ?? survivors[0]
  const again = view.backing?.pick != null

  return (
    <Page>
      <Backdrop />
      <Heading className="pr-10 text-4xl">
        {again ? 'Your captain is sunk' : 'Your fleet is sunk'}
      </Heading>
      <p className="text-lg">
        You can still finish second. Back a captain, and score{' '}
        {POINTS.backedSinking} points every time they sink a ship.
      </p>
      <p aria-live="polite" className="text-muted">
        {describeLastShot(view)}
      </p>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-medium">Who are you backing?</legend>
        {survivors.map((p) => (
          <label
            key={p.index}
            className="flex min-h-18 cursor-pointer items-center gap-4 rounded-2xl border border-line bg-white px-4 outline-accent has-checked:border-accent has-checked:bg-tint has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="captain"
              checked={p.index === pick.index}
              onChange={() => setChoice(p.index)}
              className="sr-only"
            />
            <Flag player={p.index} className="w-12" />
            <span className="min-w-0">
              <span className="block truncate text-xl font-medium">
                {p.name}
              </span>
              {plural(p.shipsLeft, 'ship')} afloat
            </span>
          </label>
        ))}
      </fieldset>
      <p>
        Strictly without prejudice: nobody else sees your pick. If your captain
        sinks, pick another.
      </p>
      <Button
        className="mt-auto"
        disabled={busy}
        onClick={() => void act((api) => api.back(pick.index))}
      >
        Back {pick.name}
      </Button>
    </Page>
  )
}
