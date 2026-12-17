import type { GameView } from '@battleships/shared/api'
import { POINTS } from '@battleships/shared/types'
import { Flag } from '../../components/flag'
import { Backdrop } from '../../components/grid-lines'
import { Button, Heading, Page } from '../../components/ui'
import { AWARD_LABELS, duration, plural } from '../../lib/format'
import { navigate } from '../../lib/router'

interface Props {
  view: GameView
  busy: boolean
  onRematch: () => void
}

export function PostGameScreen({ view, busy, onRematch }: Props) {
  const { players, you } = view
  const standings = view.standings ?? []
  const winner = standings[0]
  if (!winner) return null

  return (
    <Page>
      <Backdrop />
      <header className="-mx-4 -mt-4 flex items-center gap-4 bg-tint px-4 py-8 pr-12 md:mx-0 md:mt-0 md:rounded-2xl">
        <Flag player={winner.player} className="w-24 animate-pop" />
        <Heading className="min-w-0 break-words text-3xl">
          {winner.player === you
            ? 'You rule the waves'
            : `${players[winner.player].name} rules the waves`}
        </Heading>
      </header>

      <table className="w-full border-collapse bg-paper tabular-nums">
        <thead>
          <tr className="text-right text-xs text-muted">
            <th scope="col" colSpan={2} className="py-2 text-left font-medium">
              Captain and award
            </th>
            <th scope="col" className="font-medium">
              Hits
            </th>
            <th scope="col" className="font-medium">
              Sunk
            </th>
            <th scope="col" className="font-medium">
              Backed
            </th>
            <th scope="col" className="font-medium">
              Points
            </th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr
              key={s.player}
              className={`border-t border-line text-right ${s.player === you ? 'bg-tint/60' : ''}`}
            >
              <td className="w-6 text-left text-lg font-medium">{i + 1}</td>
              <td className="py-2.5 text-left">
                <span className="flex items-center gap-2.5">
                  <Flag player={s.player} className="w-9" />
                  <span className="min-w-0">
                    <span className="block font-medium [overflow-wrap:anywhere]">
                      {s.player === you ? 'You' : players[s.player].name}
                    </span>
                    <span className="block text-sm">
                      {AWARD_LABELS[s.award]}
                    </span>
                  </span>
                </span>
              </td>
              <td className="w-10">{s.hits}</td>
              <td className="w-10">{s.shipsSunk}</td>
              <td className="w-14">{s.backedSinkings}</td>
              <td className="w-13 text-xl font-medium">{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="text-sm">
        A hit scores {POINTS.hit}, a sinking {POINTS.sinking}, and each sinking
        by a captain you back {POINTS.backedSinking}. The last captain floating
        always comes first.
      </p>
      <p className="text-sm text-muted">
        {plural(view.turns, 'turn')} in {duration(view.durationMs)}. Games won:{' '}
        {players.map((p) => `${p.name} ${p.wins}`).join(', ')}.
      </p>

      <Button className="mt-auto" onClick={onRematch} disabled={busy}>
        {view.nextGameId ? 'Join the rematch' : 'Rematch'}
      </Button>
      <Button variant="secondary" onClick={() => navigate('/')}>
        Start a new game
      </Button>
    </Page>
  )
}
