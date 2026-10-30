import { useGame } from '../hooks/use-game'
import { playerName } from '../lib/format'
import { navigate } from '../lib/router'
import { PlacementScreen } from './screens/placement'
import { PlayScreen } from './screens/play'
import { PostGameScreen } from './screens/post-game'
import { WaitingScreen } from './screens/waiting'

export function GamePage({ id, token }: { id: string; token: string }) {
  const { view, error, busy, place, fire, rematch } = useGame(id, token)

  if (view === null) {
    return (
      <main className="p-6 text-slate-600">
        {error ? <p className="text-rose-700">{error}</p> : <p>Loading…</p>}
      </main>
    )
  }

  const goToRematch = async () => {
    const next = await rematch()
    if (next) navigate(next.path)
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-xl font-bold">
          Battleships{' '}
          <span className="font-normal text-slate-500">
            · Game {view.gameNumber} · You are {playerName(view.you)}
          </span>
        </h1>
        {view.series.games > 0 && (
          <span className="text-sm text-slate-600">
            Series {view.series.wins[view.you]}–{view.series.wins[1 - view.you]}
          </span>
        )}
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-md bg-rose-100 px-3 py-2 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      {view.phase === 'waiting' && <WaitingScreen view={view} />}
      {view.phase === 'placing' && (
        <PlacementScreen view={view} busy={busy} onReady={place} />
      )}
      {(view.phase === 'p1_turn' || view.phase === 'p2_turn') && (
        <PlayScreen view={view} busy={busy} onFire={fire} />
      )}
      {view.phase === 'finished' && (
        <PostGameScreen view={view} busy={busy} onRematch={goToRematch} />
      )}
    </main>
  )
}
