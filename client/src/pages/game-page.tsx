import { useEffect, useState } from 'react'
import { Backdrop } from '../components/grid-lines'
import { Button, Notice, Page } from '../components/ui'
import { useGame } from '../hooks/use-game'
import { useGameAlerts } from '../hooks/use-game-alerts'
import { navigate } from '../lib/router'
import { forgetSeat, rememberSeat } from '../lib/seat'
import { isMuted, setMuted } from '../lib/sound'
import { PlacementScreen } from './screens/placement'
import { PlayScreen } from './screens/play'
import { PostGameScreen } from './screens/post-game'
import { WaitingScreen } from './screens/waiting'

export function GamePage({ id, token }: { id: string; token: string }) {
  const { view, error, lostSeat, busy, act, rematch } = useGame(id, token)
  useGameAlerts(view)

  useEffect(() => {
    if (lostSeat) forgetSeat(id, token)
  }, [lostSeat, id, token])

  if (view === null || lostSeat) {
    return (
      <Page>
        <Backdrop />
        {error ? (
          <>
            <Notice>{error}</Notice>
            {lostSeat && (
              <Button onClick={() => navigate(`/g/${id}`)}>
                Open the invite
              </Button>
            )}
            <Button variant="secondary" onClick={() => navigate('/')}>
              Start a new game
            </Button>
          </>
        ) : (
          <p>Loading your game</p>
        )}
      </Page>
    )
  }

  const goToRematch = async () => {
    const next = await rematch()
    if (!next) return
    rememberSeat(next.id, next.path)
    navigate(next.path)
  }

  return (
    <>
      <MuteButton />
      {error && (
        <div className="fixed inset-x-4 top-4 z-30 mx-auto max-w-md">
          <Notice>{error}</Notice>
        </div>
      )}
      {view.phase === 'lobby' &&
        (view.yourFleet ? (
          <WaitingScreen view={view} busy={busy} act={act} />
        ) : (
          <PlacementScreen view={view} busy={busy} act={act} />
        ))}
      {view.phase === 'playing' && (
        <PlayScreen view={view} busy={busy} act={act} />
      )}
      {view.phase === 'finished' && (
        <PostGameScreen view={view} busy={busy} onRematch={goToRematch} />
      )}
    </>
  )
}

function MuteButton() {
  const [muted, setState] = useState(isMuted)
  return (
    <button
      type="button"
      aria-label="Sound"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted)
        setState(!muted)
      }}
      className="fixed top-2 right-2 z-20 flex size-11 cursor-pointer items-center justify-center rounded-full outline-accent focus-visible:outline-2"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-[1.8]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />
        {muted ? (
          <path d="m16 9.5 5 5m0-5-5 5" />
        ) : (
          <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
        )}
      </svg>
    </button>
  )
}
