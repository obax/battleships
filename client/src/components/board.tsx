import { formatCoord } from '@battleships/shared/board'
import type { Coord } from '@battleships/shared/types'
import { BoardGrid, STAR_PATH } from './grid-lines'

export type CellKind =
  | 'water'
  | 'ship'
  | 'selected'
  | 'aim'
  | 'hit'
  | 'miss'
  | 'sunk'

export interface CellView {
  kind: CellKind
  /** The most recent shot, which pops into place. */
  last?: boolean
}

interface BoardProps {
  size: number
  title: string
  cell: (coord: Coord) => CellView
  /** When set, cells are buttons; otherwise the board is read-only. */
  onCellClick?: (coord: Coord) => void
  disabled?: boolean
  /** Hide the travelling pulses, so nothing moves while a player aims. */
  calm?: boolean
}

const CELL_CLASSES: Record<CellKind, string> = {
  water: '',
  ship: 'bg-hull',
  selected: 'bg-accent/45',
  aim: 'bg-tint ring-2 ring-accent ring-inset',
  hit: 'bg-accent text-white',
  miss: '',
  sunk: 'bg-ink text-accent-on-ink',
}

export function Board({
  size,
  title,
  cell,
  onCellClick,
  disabled = false,
  calm = false,
}: BoardProps) {
  const indices = Array.from({ length: size }, (_, i) => i)
  const columns = { gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }
  const rows = { gridTemplateRows: `repeat(${size}, minmax(0, 1fr))` }

  return (
    <section
      aria-label={title}
      className="grid grid-cols-[1rem_minmax(0,1fr)] font-mono text-xs text-muted select-none"
    >
      <div aria-hidden="true" className="col-start-2 grid" style={columns}>
        {indices.map((i) => (
          <span key={i} className="pb-0.5 text-center">
            {i + 1}
          </span>
        ))}
      </div>
      <div aria-hidden="true" className="col-start-1 grid" style={rows}>
        {indices.map((i) => (
          <span key={i} className="flex items-center">
            {String.fromCharCode(65 + i)}
          </span>
        ))}
      </div>
      <div className="relative border border-line bg-paper">
        <div className="grid" style={columns}>
          {indices.flatMap((row) =>
            indices.map((col) => {
              const coord = { row, col }
              const { kind, last } = cell(coord)
              const label = formatCoord(coord)
              return (
                <button
                  key={label}
                  type="button"
                  aria-label={kind === 'water' ? label : `${label}, ${kind}`}
                  disabled={disabled || !onCellClick}
                  onClick={() => onCellClick?.(coord)}
                  className={`flex aspect-square touch-manipulation items-center justify-center outline-accent-strong focus-visible:z-10 focus-visible:outline-2 enabled:cursor-pointer ${CELL_CLASSES[kind]} ${kind === 'water' ? 'enabled:hover:bg-tint' : ''}`}
                >
                  <Mark kind={kind} last={last ?? false} />
                </button>
              )
            }),
          )}
        </div>
        <BoardGrid size={size} calm={calm} />
      </div>
    </section>
  )
}

function Mark({ kind, last }: { kind: CellKind; last: boolean }) {
  const pop = last ? 'animate-pop' : ''
  if (kind === 'hit' || kind === 'sunk') {
    return (
      <svg aria-hidden="true" viewBox="-8 -8 16 16" className={`w-2/3 ${pop}`}>
        <path d={STAR_PATH} fill="currentColor" />
      </svg>
    )
  }
  if (kind === 'miss') {
    return (
      <span
        className={`rounded-full bg-muted ${last ? 'size-3 ring-4 ring-muted/20' : 'size-2'} ${pop}`}
      />
    )
  }
  if (kind === 'aim') return <span className="size-3 rounded-full bg-accent" />
  return null
}

const MINI_CLASSES: Partial<Record<CellKind, string>> = {
  ship: 'bg-hull',
  hit: 'bg-accent',
  sunk: 'bg-ink',
  miss: 'bg-muted/50',
}

/** A glanceable board for small spaces; the caller describes it in words. */
export function MiniBoard({
  size,
  cell,
}: {
  size: number
  cell: BoardProps['cell']
}) {
  return (
    <div
      aria-hidden="true"
      className="grid gap-px border border-line bg-line"
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: size * size }, (_, i) => {
        const coord = { row: Math.floor(i / size), col: i % size }
        const { kind } = cell(coord)
        return (
          <span
            key={formatCoord(coord)}
            className={`aspect-square ${MINI_CLASSES[kind] ?? 'bg-paper'}`}
          />
        )
      })}
    </div>
  )
}
