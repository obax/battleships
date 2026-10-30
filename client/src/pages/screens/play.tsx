import { coordKey, formatCoord } from '@server/game/board'
import { isSunk } from '@server/game/game'
import type { Coord, PlacedShip, Shot } from '@server/game/types'
import type { GameResponse } from '@server/game/view'
import { Board, type CellView } from '../../components/board'
import { Banner, Panel } from '../../components/ui'

interface Props {
  view: GameResponse
  busy: boolean
  onFire: (target: Coord) => void
}

export function PlayScreen({ view, busy, onFire }: Props) {
  const { config, ownBoard, targetBoard, lastShot } = view
  const fleet = ownBoard.fleet ?? []
  const incoming = indexShots(ownBoard.incoming)
  const outgoing = indexShots(targetBoard.shots)
  const sunkOwn = fleet.filter((s) => isSunk(s, ownBoard.incoming))
  const sunkTarget = targetBoard.sunk

  const ownCell = (coord: Coord): CellView => {
    const key = coordKey(coord)
    const shot = incoming.get(key)
    const last = lastShot?.by !== view.you && isAt(lastShot?.shot, coord)
    if (shot?.result === 'hit') {
      return { kind: onAny(sunkOwn, key) ? 'sunk' : 'hit', last }
    }
    if (shot) return { kind: 'miss', last }
    return { kind: onAny(fleet, key) ? 'ship' : 'water', last }
  }

  const targetCell = (coord: Coord): CellView => {
    const key = coordKey(coord)
    const shot = outgoing.get(key)
    const last = lastShot?.by === view.you && isAt(lastShot?.shot, coord)
    if (shot?.result === 'hit') {
      return { kind: onAny(sunkTarget, key) ? 'sunk' : 'hit', last }
    }
    return { kind: shot ? 'miss' : 'water', last }
  }

  const fire = (coord: Coord) => {
    if (!outgoing.has(coordKey(coord))) onFire(coord)
  }

  return (
    <div className="flex flex-col gap-4">
      <Banner tone={view.yourTurn ? 'active' : 'neutral'}>
        {view.yourTurn ? 'Your turn — pick a square' : "Opponent's turn…"}
      </Banner>
      {lastShot && (
        <p className="text-center text-sm text-slate-700">
          {describeShot(lastShot, view.you)}
        </p>
      )}
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="mb-2 font-semibold">Your fleet</h2>
          <Board size={config.boardSize} title="Your fleet" cell={ownCell} />
          <FleetStatus fleet={config.fleet} sunk={sunkOwn.map((s) => s.name)} />
        </div>
        <div>
          <h2 className="mb-2 font-semibold">Target</h2>
          <Board
            size={config.boardSize}
            title="Target"
            cell={targetCell}
            onCellClick={fire}
            disabled={!view.yourTurn || busy}
          />
          <FleetStatus
            fleet={config.fleet}
            sunk={sunkTarget.map((s) => s.name)}
          />
        </div>
      </div>
      <Panel>
        <div className="grid grid-cols-3 gap-2 text-center text-sm">
          <Stat label="Turn" value={String(view.turn + 1)} />
          <Stat
            label="Your shots"
            value={`${view.stats.players[view.you].shots} (${view.stats.players[view.you].hits} hits)`}
          />
          <Stat
            label="Their shots"
            value={`${view.stats.players[1 - view.you].shots} (${view.stats.players[1 - view.you].hits} hits)`}
          />
        </div>
      </Panel>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="font-semibold">{value}</div>
    </div>
  )
}

function FleetStatus({
  fleet,
  sunk,
}: {
  fleet: GameResponse['config']['fleet']
  sunk: string[]
}) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
      {fleet.map((spec) => (
        <li
          key={spec.name}
          className={
            sunk.includes(spec.name) ? 'text-slate-400 line-through' : ''
          }
        >
          {spec.name} ({spec.size})
        </li>
      ))}
    </ul>
  )
}

function describeShot(
  { by, shot }: NonNullable<GameResponse['lastShot']>,
  you: GameResponse['you'],
): string {
  const who = by === you ? 'You' : 'Opponent'
  const where = formatCoord(shot)
  if (shot.sunk) {
    return by === you
      ? `You fired at ${where} and sank their ${shot.sunk}!`
      : `Opponent fired at ${where} and sank your ${shot.sunk}.`
  }
  return `${who} fired at ${where}: ${shot.result === 'hit' ? 'hit!' : 'miss.'}`
}

function indexShots(shots: Shot[]): Map<string, Shot> {
  return new Map(shots.map((s) => [coordKey(s), s]))
}

function onAny(ships: PlacedShip[], key: string): boolean {
  return ships.some((s) => s.cells.some((c) => coordKey(c) === key))
}

function isAt(shot: Shot | undefined, coord: Coord): boolean {
  return shot !== undefined && coordKey(shot) === coordKey(coord)
}
