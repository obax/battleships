import type { CreateGameResponse } from '@battleships/shared/api'
import { useState } from 'react'
import { CopyLink } from '../components/copy-link'
import { Button, Panel } from '../components/ui'
import { api } from '../lib/api'
import { navigate } from '../lib/router'

export function Lobby() {
  const [game, setGame] = useState<CreateGameResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const create = async () => {
    try {
      setGame(await api.createGame())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create a game')
    }
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-3xl font-bold">Battleships</h1>
        <p className="mt-1 text-slate-600">
          Two players, two links. Sink the other fleet first.
        </p>
      </header>

      {game === null ? (
        <Panel>
          <p className="mb-3 text-sm text-slate-600">
            Create a game, then open one link yourself and send the other to
            your opponent. Both links stay valid for rematches.
          </p>
          <Button onClick={create}>New game</Button>
          {error && <p className="mt-2 text-sm text-rose-700">{error}</p>}
        </Panel>
      ) : (
        <Panel>
          <div className="flex flex-col gap-4">
            <CopyLink
              label="Player 1"
              url={`${window.location.origin}${game.players[0].path}`}
            />
            <CopyLink
              label="Player 2"
              url={`${window.location.origin}${game.players[1].path}`}
            />
            <div className="flex flex-wrap gap-2 pt-2">
              <Button onClick={() => navigate(game.players[0].path)}>
                Play as Player 1
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate(game.devPath)}
              >
                Play both sides
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              To play a real two-player game on one machine, open Player 2's
              link in a private window or another browser.
            </p>
          </div>
        </Panel>
      )}
    </main>
  )
}
