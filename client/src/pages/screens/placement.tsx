import type { GameResponse } from '@battleships/shared/api'
import {
  coordKey,
  placementProblem,
  randomPlacements,
  shipCells,
} from '@battleships/shared/board'
import type {
  Coord,
  Orientation,
  PlacedShip,
  Placement,
} from '@battleships/shared/types'
import { useEffect, useState } from 'react'
import { Board, type CellView } from '../../components/board'
import { Banner, Button, Panel } from '../../components/ui'

interface Props {
  view: GameResponse
  busy: boolean
  onReady: (placements: Placement[]) => void
}

export function PlacementScreen({ view, busy, onReady }: Props) {
  const { config } = view
  const [placements, setPlacements] = useState<Placement[]>([])
  const [orientation, setOrientation] = useState<Orientation>('horizontal')
  const [hover, setHover] = useState<Coord | null>(null)

  const sizeOf = (name: string) =>
    config.fleet.find((s) => s.name === name)?.size ?? 0
  const placed: PlacedShip[] = placements.map((p) => ({
    name: p.ship,
    cells: shipCells(p, sizeOf(p.ship), p.orientation),
  }))
  const nextShip = config.fleet.find(
    (spec) => !placements.some((p) => p.ship === spec.name),
  )
  const preview =
    hover && nextShip ? { ship: nextShip.name, ...hover, orientation } : null
  const previewProblem = preview
    ? placementProblem(placed, preview, config)
    : null

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') rotate()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const rotate = () =>
    setOrientation((o) => (o === 'horizontal' ? 'vertical' : 'horizontal'))

  const onCellClick = (coord: Coord) => {
    const here = placed.find((s) =>
      s.cells.some((c) => coordKey(c) === coordKey(coord)),
    )
    if (here) {
      // Clicking a placed ship picks it back up.
      setPlacements((ps) => ps.filter((p) => p.ship !== here.name))
      return
    }
    if (preview && previewProblem === null) {
      setPlacements((ps) => [...ps, preview])
    }
  }

  const cell = (coord: Coord): CellView => {
    const key = coordKey(coord)
    if (preview) {
      const cells = shipCells(
        preview,
        sizeOf(preview.ship),
        preview.orientation,
      )
      if (cells.some((c) => coordKey(c) === key)) {
        return { kind: previewProblem === null ? 'preview' : 'preview-bad' }
      }
    }
    const onShip = placed.some((s) => s.cells.some((c) => coordKey(c) === key))
    return { kind: onShip ? 'ship' : 'water' }
  }

  if (view.status === 'waiting_for_placement') {
    return (
      <div className="flex flex-col gap-4">
        <Banner>
          Your fleet is ready. Waiting for your opponent to place…
        </Banner>
        <div className="max-w-md">
          <Board
            size={config.boardSize}
            title="Your fleet"
            cell={(c) => ({
              kind: view.ownBoard.fleet?.some((s) =>
                s.cells.some((x) => coordKey(x) === coordKey(c)),
              )
                ? 'ship'
                : 'water',
            })}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Banner tone="active">
        {nextShip
          ? `Place your ${nextShip.name} (${nextShip.size} squares)`
          : 'All ships placed. Ready when you are.'}
      </Banner>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
        <Board
          size={config.boardSize}
          title="Your fleet"
          cell={cell}
          onCellClick={onCellClick}
          onCellHover={setHover}
        />
        <Panel>
          <ul className="mb-4 flex flex-col gap-1 text-sm">
            {config.fleet.map((spec) => {
              const done = placements.some((p) => p.ship === spec.name)
              const current = nextShip?.name === spec.name
              return (
                <li
                  key={spec.name}
                  className={[
                    'flex justify-between rounded px-2 py-1',
                    current ? 'bg-amber-100 font-semibold' : '',
                    done ? 'text-slate-400 line-through' : '',
                  ].join(' ')}
                >
                  <span>{spec.name}</span>
                  <span>{'■'.repeat(spec.size)}</span>
                </li>
              )
            })}
          </ul>
          <div className="flex flex-col gap-2">
            <Button variant="secondary" onClick={rotate}>
              Rotate ({orientation}) — R
            </Button>
            <Button
              variant="secondary"
              onClick={() => setPlacements(randomPlacements(config))}
            >
              Randomise
            </Button>
            <Button
              variant="secondary"
              onClick={() => setPlacements([])}
              disabled={placements.length === 0}
            >
              Clear
            </Button>
            <Button
              onClick={() => onReady(placements)}
              disabled={busy || nextShip !== undefined}
            >
              Ready
            </Button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Click a placed ship to pick it up again. Ships may touch but not
            overlap.
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Opponent: {view.opponent.ready ? 'ready' : 'still placing'}
          </p>
        </Panel>
      </div>
    </div>
  )
}
