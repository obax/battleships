import type { PlayerIndex } from '@battleships/shared/types'

/** One signal flag per seat, told apart by pattern as well as colour. */
const PATTERNS = [
  <path key="0" className="fill-accent" d="M20 0H40V28H20Z" />,
  <g key="1">
    <path className="fill-accent" d="M0 0H20V28H0Z" />
    <path className="fill-ink" d="M20 0H40V28H20Z" />
  </g>,
  <path key="2" className="fill-ink" d="M20 0H40V14H20ZM0 14H20V28H0Z" />,
  <path key="3" className="fill-accent" d="M20 0L40 14L20 28L0 14Z" />,
  <g key="4">
    <path className="fill-hull" d="M0 0H40V28H0Z" />
    <path className="fill-ink" d="M0 0H40V28Z" />
  </g>,
  <path
    key="5"
    className="fill-ink"
    fillRule="evenodd"
    d="M0 0H40V28H0ZM12 8V20H28V8Z"
  />,
]

export function Flag({
  player,
  className = 'w-10',
}: {
  player: PlayerIndex
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 28"
      className={`shrink-0 rounded border border-ink bg-white ${className}`}
    >
      {PATTERNS[player % PATTERNS.length]}
    </svg>
  )
}
