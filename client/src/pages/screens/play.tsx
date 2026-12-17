import type { GameView, PublicPlayer } from '@battleships/shared/api'
import { coordKey, formatCoord } from '@battleships/shared/board'
import type { Coord, PlacedShip, PlayerIndex } from '@battleships/shared/types'
import { useEffect, useState } from 'react'
import { Board, type CellView, MiniBoard } from '../../components/board'
import { Flag } from '../../components/flag'
import { Button, Heading } from '../../components/ui'
import type { Act } from '../../hooks/use-game'
import { describeLastShot, plural } from '../../lib/format'
import { BackingScreen } from './backing'
import { SuddenDeathScreen } from './sudden-death'

interface Props {
  view: GameView
  busy: boolean
  act: Act
}

export function PlayScreen({ view, busy, act }: Props) {
  const { you, players, config, turnPlayer, lastShot } = view
  const yourTurn = turnPlayer === you
  const rivals = players.filter((p) => p.index !== you)
  const [chosen, setChosen] = useState<PlayerIndex | null>(null)
  // An aim belongs to one rival, so it can never carry over to another.
  const [aim, setAim] = useState<{ target: PlayerIndex; at: Coord } | null>(
    null,
  )
  const [announced, setAnnounced] = useState(false)

  // Between turns the board follows the action; on your turn it goes back
  // to whoever you were hunting.
  const [following, setFollowing] = useState(true)
  const lastSeq = lastShot?.shot.seq
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new shot resumes following
  useEffect(() => setFollowing(true), [lastSeq, yourTurn])

  const pickRival = (index: PlayerIndex | null | undefined) =>
    rivals.find((p) => p.index === index)
  const fallback = rivals.find((p) => !p.out) ?? rivals[0]
  const hunted = pickRival(chosen)
  const target =
    (!yourTurn && following && pickRival(lastShot?.target)) ||
    (hunted && (!hunted.out || !yourTurn) ? hunted : fallback)

  const aimed =
    yourTurn &&
    aim?.target === target.index &&
    !hasShotAt(target, aim.at) &&
    !target.out
      ? aim.at
      : null

  if (view.suddenDeath && !announced) {
    return (
      <SuddenDeathScreen view={view} onContinue={() => setAnnounced(true)} />
    )
  }
  if (view.backing?.canPick) {
    return <BackingScreen view={view} busy={busy} act={act} />
  }

  const choose = (index: PlayerIndex) => {
    setChosen(index)
    setFollowing(false)
    setAim(null)
  }

  const fire = () => {
    if (!aimed) return
    setChosen(target.index)
    setAim(null)
    void act((api) => api.fire({ target: target.index, ...aimed }))
  }

  const current = turnPlayer === null ? null : players[turnPlayer]

  return (
    <main className="mx-auto grid w-full max-w-md gap-x-10 gap-y-3 p-4 pb-6 md:max-w-4xl md:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <header aria-live="polite" className="min-h-16 pr-10">
          <Heading className="text-4xl">
            {yourTurn ? 'Your turn' : `${current?.name}'s turn`}
          </Heading>
          <p className="mt-1">
            {describeLastShot(view) ?? 'Pick a rival, then pick a square.'}
          </p>
        </header>

        <RivalTabs
          rivals={rivals}
          selected={target.index}
          turnPlayer={turnPlayer}
          onSelect={choose}
        />

        <div className="-mx-2">
          <Board
            size={config.boardSize}
            title={`${target.name}'s sea`}
            cell={(coord) => {
              if (aimed && coordKey(aimed) === coordKey(coord)) {
                return { kind: 'aim' }
              }
              return boardCell(target, target.sunk, view)(coord)
            }}
            onCellClick={(coord) => {
              if (!hasShotAt(target, coord)) {
                setAim({ target: target.index, at: coord })
              }
            }}
            disabled={!yourTurn || busy || target.out}
            calm={aimed !== null}
          />
        </div>

        <FireControl
          view={view}
          busy={busy}
          act={act}
          targetName={target.name}
          aimed={aimed}
          onFire={fire}
        />
      </div>

      <YourFleet view={view} />
    </main>
  )
}

function FireControl({
  view,
  busy,
  act,
  targetName,
  aimed,
  onFire,
}: Props & { targetName: string; aimed: Coord | null; onFire: () => void }) {
  const { turnPlayer, you, skipInMs, shotsLeft } = view
  if (turnPlayer === you) {
    const label = aimed
      ? `Fire at ${targetName}, ${formatCoord(aimed)}`
      : `Tap ${targetName}'s sea to aim`
    return (
      <>
        {view.suddenDeath && (
          <p className="text-center font-medium">
            {plural(shotsLeft, 'shot')} left this turn
          </p>
        )}
        <Button disabled={!aimed || busy} onClick={onFire}>
          {label}
        </Button>
      </>
    )
  }
  const name = turnPlayer === null ? '' : view.players[turnPlayer].name
  if (skipInMs === 0) {
    return (
      <Button disabled={busy} onClick={() => void act((api) => api.skip())}>
        Skip {name}, they have gone quiet
      </Button>
    )
  }
  return <Button disabled>Waiting for {name}</Button>
}

function RivalTabs({
  rivals,
  selected,
  turnPlayer,
  onSelect,
}: {
  rivals: PublicPlayer[]
  selected: PlayerIndex
  turnPlayer: PlayerIndex | null
  onSelect: (index: PlayerIndex) => void
}) {
  return (
    <fieldset className="grid grid-cols-5 gap-1.5">
      <legend className="sr-only">Choose whose sea to look at</legend>
      {rivals.map((p) => (
        <button
          key={p.index}
          type="button"
          aria-pressed={p.index === selected}
          onClick={() => onSelect(p.index)}
          className={`flex min-h-20 min-w-0 cursor-pointer flex-col items-center justify-between gap-1 rounded-xl border border-line bg-white px-1 py-2 outline-accent focus-visible:outline-2 aria-pressed:border-accent aria-pressed:bg-tint ${p.out ? 'opacity-60' : ''}`}
        >
          <Flag
            player={p.index}
            className={`w-9 ${p.index === turnPlayer ? 'ring-2 ring-accent ring-offset-2' : ''}`}
          />
          <span
            className={`w-full truncate text-center text-sm font-medium ${p.out ? 'line-through' : ''}`}
          >
            {p.name}
          </span>
          <span className="text-xs leading-none text-muted">
            {p.out ? 'Out' : plural(p.shipsLeft, 'ship')}
          </span>
        </button>
      ))}
    </fieldset>
  )
}

function YourFleet({ view }: { view: GameView }) {
  const { you, players, config, backing } = view
  const me = players[you]
  const cell = boardCell(me, me.sunk, view, view.yourFleet ?? [])
  const pick = backing?.pick
  const sunk = new Set(me.sunk.map((s) => s.name))

  return (
    <aside className="flex items-start gap-4 md:flex-col md:pt-20">
      <div className="w-24 shrink-0 md:w-full md:max-w-72">
        <MiniBoard size={config.boardSize} cell={cell} />
      </div>
      <div className="min-w-0">
        <h2 className="text-lg font-medium">Your fleet</h2>
        {backing && pick != null ? (
          <p>
            Sunk, but still scoring. You are backing {players[pick].name}:{' '}
            {plural(backing.points, 'point')} so far.
          </p>
        ) : (
          <ul className="text-sm">
            {config.fleet.map(({ name }) => (
              <li
                key={name}
                className={sunk.has(name) ? 'text-muted line-through' : ''}
              >
                {name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}

function hasShotAt(player: PublicPlayer, coord: Coord): boolean {
  return player.incoming.some((s) => coordKey(s) === coordKey(coord))
}

function boardCell(
  player: PublicPlayer,
  sunk: PlacedShip[],
  view: GameView,
  fleet: PlacedShip[] = [],
) {
  const shots = new Map(player.incoming.map((s) => [coordKey(s), s]))
  const cellsOf = (ships: PlacedShip[]) =>
    new Set(ships.flatMap((s) => s.cells.map(coordKey)))
  const sunkCells = cellsOf(sunk)
  const shipCells = cellsOf(fleet)
  return (coord: Coord): CellView => {
    const key = coordKey(coord)
    const shot = shots.get(key)
    if (!shot) return { kind: shipCells.has(key) ? 'ship' : 'water' }
    return {
      kind: sunkCells.has(key) ? 'sunk' : shot.result,
      last: shot.seq === view.lastShot?.shot.seq,
    }
  }
}
