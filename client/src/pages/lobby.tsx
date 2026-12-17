import {
  GAME_MODES,
  type GameMode,
  MAX_PLAYERS,
} from '@battleships/shared/types'
import { type FormEvent, useState } from 'react'
import ship from '../assets/ship.webp'
import { AlectoLogo } from '../components/alecto-logo'
import { EmailField } from '../components/email-field'
import { Backdrop } from '../components/grid-lines'
import { Link } from '../components/link'
import { NameField } from '../components/name-field'
import { Button, Heading, Notice, Page } from '../components/ui'
import { api } from '../lib/api'
import { MODE_LABELS } from '../lib/format'
import { isBreakTime, lunchVerdict } from '../lib/lunch'
import { navigate } from '../lib/router'
import {
  recallEmail,
  recallName,
  rememberEmail,
  rememberName,
  rememberSeat,
} from '../lib/seat'

export function Lobby() {
  const [openedAt] = useState(() => new Date())
  const [name, setName] = useState(recallName)
  const [email, setEmail] = useState(recallEmail)
  const [mode, setMode] = useState<GameMode>('quick')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const attempt = async (action: () => Promise<void>) => {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create a game')
      setBusy(false)
    }
  }

  const create = (event: FormEvent) => {
    event.preventDefault()
    void attempt(async () => {
      const seat = await api.createGame({
        name,
        mode,
        email: email || undefined,
      })
      rememberName(name)
      rememberEmail(email, seat.token)
      rememberSeat(seat.id, seat.path)
      navigate(seat.path)
    })
  }

  const createForTesting = (players: number) =>
    attempt(async () => {
      const host = await api.createGame({ name: 'Player 1', mode })
      const params = new URLSearchParams({ p: host.token })
      for (let i = 2; i <= players; i++) {
        params.append(
          'p',
          (await api.join(host.id, { name: `Player ${i}` })).token,
        )
      }
      navigate(`/dev/${host.id}?${params}`)
    })

  return (
    <Page>
      <Backdrop />
      <div className="flex items-center justify-between">
        <AlectoLogo />
        <Link to="/leaderboard">Leaderboard</Link>
      </div>
      <img src={ship} alt="" className="mx-auto -my-5 w-44" />
      <Heading className="text-6xl">Battleships</Heading>
      <p className="text-lg">
        Two to six captains, one tea break. Sink everything that ever held up a
        house move. Last fleet floating wins.
      </p>
      <p className="text-accent-strong">{lunchVerdict(openedAt)}</p>
      <form onSubmit={create} className="flex flex-1 flex-col gap-4">
        <NameField value={name} onChange={setName} />
        <EmailField value={email} onChange={setEmail} />
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-2 font-medium">Mode</legend>
          {(Object.keys(GAME_MODES) as GameMode[]).map((m) => (
            <label
              key={m}
              className="cursor-pointer rounded-2xl border border-line bg-white px-4 py-3 outline-accent has-checked:border-accent has-checked:bg-tint has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="mode"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="sr-only"
              />
              <span className="block text-xl font-medium">
                {MODE_LABELS[m].name}
              </span>
              {MODE_LABELS[m].short}
            </label>
          ))}
        </fieldset>
        {error && <Notice>{error}</Notice>}
        <Button
          type="submit"
          disabled={busy || name.trim() === ''}
          className="mt-auto"
        >
          {isBreakTime(openedAt) ? 'Create game' : 'Create game anyway'}
        </Button>
      </form>
      {import.meta.env.DEV && (
        <div className="flex gap-2">
          {[2, MAX_PLAYERS].map((n) => (
            <Button
              key={n}
              variant="secondary"
              className="flex-1"
              disabled={busy}
              onClick={() => void createForTesting(n)}
            >
              Test with {n}
            </Button>
          ))}
        </div>
      )}
    </Page>
  )
}
