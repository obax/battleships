import type { GameView } from '@battleships/shared/api'
import { coordKey, randomPlacements } from '@battleships/shared/board'
import type { Coord, Placement, ShipName } from '@battleships/shared/types'
import { useState } from 'react'
import { Board, type CellView } from '../../components/board'
import { CopyLink } from '../../components/copy-link'
import { Button, Heading, Page } from '../../components/ui'
import type { Act } from '../../hooks/use-game'
import { moveShip, rotateShip, toShips } from '../../lib/arrange'
import { inviteUrl } from './waiting'

interface Props {
  view: GameView
  busy: boolean
  act: Act
}

/** Starts from a random legal fleet, so "Ready" is always one tap away. */
export function PlacementScreen({ view, busy, act }: Props) {
  const { config } = view
  const [placements, setPlacements] = useState<Placement[]>(() =>
    randomPlacements(config),
  )
  const [selected, setSelected] = useState<ShipName | null>(null)
  const [blocked, setBlocked] = useState(false)
  const ships = toShips(placements, config)

  const shipAt = (coord: Coord) =>
    ships.find((s) => s.cells.some((c) => coordKey(c) === coordKey(coord)))

  const apply = (next: Placement[] | null) => {
    setBlocked(next === null)
    if (next) setPlacements(next)
  }

  const onCellClick = (coord: Coord) => {
    const here = shipAt(coord)
    if (here && here.name !== selected) {
      setSelected(here.name)
      setBlocked(false)
    } else if (selected) {
      apply(moveShip(placements, selected, coord, config))
    }
  }

  const cell = (coord: Coord): CellView => {
    const here = shipAt(coord)
    if (!here) return { kind: 'water' }
    return { kind: here.name === selected ? 'selected' : 'ship' }
  }

  return (
    <Page>
      <Heading className="pr-10 text-4xl">Place your fleet</Heading>
      <p aria-live="polite">
        {blocked
          ? 'Another ship is in the way. Try a different square.'
          : selected
            ? `Tap the sea to move the ${selected}, or rotate it.`
            : 'Tap a ship to move it, or go with this fleet.'}
      </p>
      <Board
        size={config.boardSize}
        title="Your sea"
        cell={cell}
        onCellClick={onCellClick}
        calm={selected !== null}
      />
      <ul className="grid grid-cols-2 gap-2 text-sm">
        {config.fleet.map((spec) => (
          <li key={spec.name}>
            <button
              type="button"
              aria-pressed={selected === spec.name}
              onClick={() => {
                setSelected(spec.name)
                setBlocked(false)
              }}
              className="flex min-h-13 w-full cursor-pointer flex-col items-start justify-center gap-1.5 rounded-xl border border-line bg-white px-3 outline-accent focus-visible:outline-2 aria-pressed:border-accent aria-pressed:bg-tint"
            >
              {spec.name}
              <span aria-hidden="true" className="flex gap-0.5">
                {Array.from({ length: spec.size }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed row of identical squares
                  <span key={i} className="size-2 bg-accent" />
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          disabled={!selected}
          onClick={() =>
            selected && apply(rotateShip(placements, selected, config))
          }
        >
          Rotate
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setSelected(null)
            apply(randomPlacements(config))
          }}
        >
          Shuffle
        </Button>
      </div>
      <div className="mt-auto flex flex-col gap-3">
        <CopyLink label="Copy invite link" url={inviteUrl(view.id)} />
        <Button
          disabled={busy}
          onClick={() => void act((api) => api.place(placements))}
        >
          Ready
        </Button>
      </div>
    </Page>
  )
}
