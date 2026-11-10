import { formatCoord } from '@battleships/shared/board'
import type { Coord } from '@battleships/shared/types'

export type CellKind =
  | 'water'
  | 'ship'
  | 'hit'
  | 'miss'
  | 'sunk'
  | 'preview'
  | 'preview-bad'

export interface CellView {
  kind: CellKind
  /** Highlight as the most recent shot. */
  last?: boolean
}

interface BoardProps {
  size: number
  title: string
  cell: (coord: Coord) => CellView
  /** When set, cells are buttons; otherwise the board is read-only. */
  onCellClick?: (coord: Coord) => void
  onCellHover?: (coord: Coord | null) => void
  disabled?: boolean
}

const CELL_CLASSES: Record<CellKind, string> = {
  water: 'bg-water',
  ship: 'bg-ship',
  hit: 'bg-hit text-white',
  miss: 'bg-water text-miss',
  sunk: 'bg-sunk text-white',
  preview: 'bg-preview',
  'preview-bad': 'bg-preview-bad',
}

const CELL_MARKS: Partial<Record<CellKind, string>> = {
  hit: '✕',
  sunk: '✕',
  miss: '•',
}

export function Board({
  size,
  title,
  cell,
  onCellClick,
  onCellHover,
  disabled = false,
}: BoardProps) {
  const indices = Array.from({ length: size }, (_, i) => i)
  const interactive = onCellClick !== undefined && !disabled

  return (
    <section
      aria-label={title}
      className={
        disabled ? 'opacity-60 transition-opacity' : 'transition-opacity'
      }
      onMouseLeave={() => onCellHover?.(null)}
    >
      <div
        className="grid gap-0.5 select-none"
        style={{
          gridTemplateColumns: `1.5rem repeat(${size}, minmax(0, 1fr))`,
        }}
      >
        <div />
        {indices.map((col) => (
          <div key={col} className="text-center text-xs text-slate-500">
            {col + 1}
          </div>
        ))}
        {indices.map((row) => (
          <Row
            key={row}
            row={row}
            cols={indices}
            cell={cell}
            interactive={interactive}
            onCellClick={onCellClick}
            onCellHover={onCellHover}
          />
        ))}
      </div>
    </section>
  )
}

interface RowProps {
  row: number
  cols: number[]
  cell: BoardProps['cell']
  interactive: boolean
  onCellClick?: BoardProps['onCellClick']
  onCellHover?: BoardProps['onCellHover']
}

function Row({
  row,
  cols,
  cell,
  interactive,
  onCellClick,
  onCellHover,
}: RowProps) {
  return (
    <>
      <div className="flex items-center justify-center text-xs text-slate-500">
        {String.fromCharCode(65 + row)}
      </div>
      {cols.map((col) => {
        const coord = { row, col }
        const { kind, last } = cell(coord)
        const classes = [
          'aspect-square rounded-sm flex items-center justify-center text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-focus',
          CELL_CLASSES[kind],
          last ? 'ring-2 ring-focus ring-inset' : '',
          interactive ? 'cursor-pointer hover:brightness-90' : 'cursor-default',
        ].join(' ')
        return (
          <button
            key={col}
            type="button"
            aria-label={formatCoord(coord)}
            className={classes}
            disabled={!interactive}
            onClick={() => onCellClick?.(coord)}
            onMouseEnter={() => onCellHover?.(coord)}
            onFocus={() => onCellHover?.(coord)}
          >
            {CELL_MARKS[kind]}
          </button>
        )
      })}
    </>
  )
}
