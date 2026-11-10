import type { GameResponse } from '@battleships/shared/api'
import { Banner, Button, Panel } from '../../components/ui'
import { duration, percent, playerName } from '../../lib/format'

interface Props {
  view: GameResponse
  busy: boolean
  onRematch: () => void
}

export function PostGameScreen({ view, busy, onRematch }: Props) {
  const won = view.status === 'you_won'
  const you = view.you
  const them = (1 - you) as 0 | 1
  const stats = view.stats

  return (
    <div className="flex flex-col gap-4">
      <Banner tone={won ? 'good' : 'bad'}>
        {won ? 'You won!' : 'You lost.'} {playerName(view.winner ?? 0)} sank the
        fleet in {stats.turns} turns.
      </Banner>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel>
          <h2 className="mb-2 font-semibold">This game</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="font-normal" />
                <th className="font-normal">You</th>
                <th className="font-normal">Opponent</th>
              </tr>
            </thead>
            <tbody>
              <Row
                label="Shots"
                a={stats.players[you].shots}
                b={stats.players[them].shots}
              />
              <Row
                label="Hits"
                a={stats.players[you].hits}
                b={stats.players[them].hits}
              />
              <Row
                label="Accuracy"
                a={percent(stats.players[you].accuracy)}
                b={percent(stats.players[them].accuracy)}
              />
              <Row
                label="Ships sunk"
                a={stats.players[you].shipsSunk}
                b={stats.players[them].shipsSunk}
              />
            </tbody>
          </table>
          <p className="mt-3 text-sm text-slate-600">
            {stats.turns} turns · {duration(stats.durationMs)}
          </p>
        </Panel>

        <Panel>
          <h2 className="mb-2 font-semibold">Series</h2>
          <p className="text-3xl font-bold">
            {view.series.wins[you]}
            <span className="mx-2 text-slate-400">–</span>
            {view.series.wins[them]}
          </p>
          <p className="mb-4 text-sm text-slate-600">
            You vs {playerName(them)} over {view.series.games}{' '}
            {view.series.games === 1 ? 'game' : 'games'}
          </p>
          <Button onClick={onRematch} disabled={busy}>
            {view.nextGameId ? 'Join the rematch' : 'Rematch'}
          </Button>
          {view.nextGameId && (
            <p className="mt-2 text-sm text-slate-600">
              Your opponent is waiting in the next game.
            </p>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Row({
  label,
  a,
  b,
}: {
  label: string
  a: number | string
  b: number | string
}) {
  return (
    <tr className="border-t border-slate-100">
      <td className="py-1 text-slate-600">{label}</td>
      <td className="py-1 font-medium">{a}</td>
      <td className="py-1 font-medium">{b}</td>
    </tr>
  )
}
