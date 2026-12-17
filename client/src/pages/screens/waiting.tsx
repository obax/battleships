import type { GameView } from '@battleships/shared/api'
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  type PlayerIndex,
} from '@battleships/shared/types'
import { useState } from 'react'
import { CopyLink } from '../../components/copy-link'
import { Flag } from '../../components/flag'
import { Backdrop } from '../../components/grid-lines'
import { Button, Heading, Page } from '../../components/ui'
import type { Act } from '../../hooks/use-game'
import { plural } from '../../lib/format'

export function inviteUrl(id: string): string {
  return `${window.location.origin}/g/${id}`
}

interface Props {
  view: GameView
  busy: boolean
  act: Act
}

export function WaitingScreen({ view, busy, act }: Props) {
  const { players, you } = view
  // Removing takes two taps: rows move up, so a stray second tap would
  // otherwise land on the next player.
  const [removing, setRemoving] = useState<PlayerIndex | null>(null)
  const isHost = players[you].host
  const host = players.find((p) => p.host)
  const placing = players.filter((p) => !p.ready)
  const canStart = players.length >= MIN_PLAYERS && placing.length === 0
  const seatsLeft = MAX_PLAYERS - players.length

  const status =
    players.length < MIN_PLAYERS
      ? 'Invite at least one more captain.'
      : placing.length > 0
        ? `Waiting for ${placing.map((p) => p.name).join(', ')} to place ships.`
        : isHost
          ? 'Everyone is ready.'
          : `Waiting for ${host?.name} to start the game.`

  return (
    <Page>
      <Backdrop />
      <Heading className="pr-10 text-4xl">
        {plural(players.length, 'captain')} aboard
      </Heading>
      <p>
        {seatsLeft > 0
          ? `Room for ${seatsLeft} more. `
          : 'Every seat is taken. '}
        Once the game starts, nobody else can join.
      </p>
      {seatsLeft > 0 && (
        <CopyLink label="Copy invite link" url={inviteUrl(view.id)} />
      )}
      <ul className="rounded-2xl border border-line bg-paper px-4">
        {players.map((p) => (
          <li
            key={p.index}
            className="flex min-h-15 items-center gap-3 border-line not-last:border-b"
          >
            <Flag player={p.index} />
            <span className="min-w-0 flex-1 truncate text-lg font-medium">
              {p.name}
              {p.index === you && ' (you)'}
            </span>
            <span className={p.ready ? 'font-medium' : 'text-muted'}>
              {p.ready ? 'Ready' : 'Placing ships'}
            </span>
            {isHost && !p.ready && (
              <button
                type="button"
                aria-label={`Remove ${p.name}`}
                disabled={busy}
                onClick={() => {
                  if (removing !== p.index) return setRemoving(p.index)
                  setRemoving(null)
                  void act((api) => api.remove(p.index))
                }}
                className="-mr-3 flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-muted outline-accent focus-visible:outline-2"
              >
                {removing === p.index ? (
                  <span className="px-2 font-medium text-ink">Remove?</span>
                ) : (
                  <span className="text-xl">×</span>
                )}
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3">
        <p aria-live="polite" className="text-center">
          {status}
        </p>
        {isHost && (
          <Button
            disabled={busy || !canStart}
            onClick={() => void act((api) => api.start())}
          >
            Start game
          </Button>
        )}
      </div>
    </Page>
  )
}
