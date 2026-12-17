import { type CSSProperties, useId } from 'react'

export const STAR_PATH =
  'M0 -8C.48 -2.4 2.4 -.48 8 0C2.4 .48 .48 2.4 0 8C-.48 2.4 -2.4 .48 -8 0C-2.4 -.48 -.48 -2.4 0 -8Z'

type Point = [x: number, y: number]

interface Pulse {
  /** Grid intersections, in cells. */
  path: Point[]
  seconds: number
  delay: number
}

const BOARD_PULSES: Pulse[] = [
  {
    path: [
      [1, 1],
      [5, 1],
      [5, 3],
    ],
    seconds: 9,
    delay: 0.6,
  },
  {
    path: [
      [7, 2],
      [7, 5],
      [4, 5],
    ],
    seconds: 11,
    delay: 3.4,
  },
  {
    path: [
      [2, 7],
      [2, 4],
      [6, 4],
    ],
    seconds: 12,
    delay: 1.9,
  },
  {
    path: [
      [3, 0],
      [3, 3],
      [1, 3],
      [1, 6],
    ],
    seconds: 13,
    delay: 6.2,
  },
  {
    path: [
      [6, 8],
      [6, 6],
      [3, 6],
    ],
    seconds: 10,
    delay: 8.1,
  },
]

const PAGE_PULSES: Pulse[] = [
  {
    path: [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    seconds: 9,
    delay: 0.6,
  },
  {
    path: [
      [1, 3],
      [1, 2],
      [0, 2],
    ],
    seconds: 11,
    delay: 3.4,
  },
  {
    path: [
      [0, 1],
      [0, 2],
      [1, 2],
    ],
    seconds: 12,
    delay: 1.9,
  },
  {
    path: [
      [3, 1],
      [3, 2],
      [5, 2],
    ],
    seconds: 13,
    delay: 6.2,
  },
  {
    path: [
      [5, 0],
      [5, 1],
      [4, 1],
    ],
    seconds: 10,
    delay: 8.1,
  },
]

interface GridProps {
  cell: number
  offset: Point
  /** Half the length of a cross, in px. */
  arm: number
  lineOpacity: number
  pulses: Pulse[]
}

function Grid({ cell, offset, arm, lineOpacity, pulses }: GridProps) {
  const id = useId()
  const corners: Point[] = [
    [0, 0],
    [cell, 0],
    [0, cell],
    [cell, cell],
  ]
  const crosses = corners
    .map(([x, y]) => `M${x} ${y - arm}V${y + arm}M${x - arm} ${y}H${x + arm}`)
    .join('')
  return (
    <>
      <defs>
        <pattern
          id={id}
          width={cell}
          height={cell}
          x={offset[0]}
          y={offset[1]}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M0 0V${cell}M0 0H${cell}`}
            stroke="var(--grid-ink)"
            strokeOpacity={lineOpacity}
            strokeWidth={2}
            fill="none"
          />
          <path
            d={crosses}
            stroke="var(--grid-accent)"
            strokeWidth={1.6}
            fill="none"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      {pulses.map((pulse) => (
        <PulsePath
          key={pulse.delay}
          {...pulse}
          path={pulse.path.map(([x, y]) => [
            offset[0] + x * cell,
            offset[1] + y * cell,
          ])}
        />
      ))}
    </>
  )
}

function PulsePath({ path, seconds, delay }: Pulse) {
  const d = `M${path.map((p) => p.join(' ')).join('L')}`
  const lengths = path
    .slice(1)
    .map(([x, y], i) => Math.abs(x - path[i][0]) + Math.abs(y - path[i][1]))
  const total = lengths.reduce((a, b) => a + b, 0)
  return (
    <g
      className="pulse"
      style={
        {
          '--pulse-time': `${seconds}s`,
          '--pulse-delay': `${delay}s`,
        } as CSSProperties
      }
    >
      <path className="pulse-glow" d={d} pathLength={1} />
      <path className="pulse-line" d={d} pathLength={1} />
      {path.slice(1).map(([x, y], i) => {
        const travelled = lengths.slice(0, i + 1).reduce((a, b) => a + b, 0)
        // The dash crosses the whole path in 32% of the cycle, over a run of
        // 1.14 path lengths; the star opens just before it arrives.
        const arrival = ((travelled / total) * 0.32) / 1.14 - 0.0081
        return (
          <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
            <g
              className="pulse-star"
              style={
                {
                  '--star-delay': `${delay + seconds * arrival}s`,
                } as CSSProperties
              }
            >
              <circle className="pulse-halo" r={12} />
              <path d={STAR_PATH} />
            </g>
          </g>
        )
      })}
    </g>
  )
}

/** The lines, crosses and pulses drawn over a board of `size` squares. */
export function BoardGrid({ size, calm }: { size: number; calm: boolean }) {
  const side = size * 45
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${side} ${side}`}
      className={`pointer-events-none absolute inset-0 size-full ${calm ? 'grid-calm' : ''}`}
    >
      <Grid
        cell={45}
        offset={[0, 0]}
        arm={4.5}
        lineOpacity={0.11}
        pulses={BOARD_PULSES}
      />
    </svg>
  )
}

/** The same grid at page scale, behind screens that have no board. */
export function Backdrop() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 size-full"
    >
      <Grid
        cell={210}
        offset={[90, 100]}
        arm={5.5}
        lineOpacity={0.07}
        pulses={PAGE_PULSES}
      />
    </svg>
  )
}
