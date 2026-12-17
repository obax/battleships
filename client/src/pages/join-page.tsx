import type { InviteResponse } from '@battleships/shared/api'
import { type FormEvent, useEffect, useState } from 'react'
import ship from '../assets/ship.webp'
import { AlectoLogo } from '../components/alecto-logo'
import { EmailField } from '../components/email-field'
import { Backdrop } from '../components/grid-lines'
import { NameField } from '../components/name-field'
import { Button, Heading, Notice, Page } from '../components/ui'
import { api } from '../lib/api'
import { MODE_LABELS } from '../lib/format'
import { navigate } from '../lib/router'
import {
  recallEmail,
  recallName,
  recallSeat,
  rememberEmail,
  rememberName,
  rememberSeat,
} from '../lib/seat'

const HEADINGS: Record<InviteResponse['status'], string> = {
  open: 'Come aboard',
  full: 'This game is full',
  started: 'This game has started',
}

/** What the shared invite link opens. */
export function JoinPage({ id }: { id: string }) {
  const [invite, setInvite] = useState<InviteResponse | null>(null)
  const [name, setName] = useState(recallName)
  const [email, setEmail] = useState(recallEmail)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const existingSeat = recallSeat(id)

  useEffect(() => {
    api.invite(id).then(setInvite, (err: Error) => setError(err.message))
  }, [id])

  const join = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const seat = await api.join(id, { name, email: email || undefined })
      rememberName(name)
      rememberEmail(email, seat.token)
      rememberSeat(seat.id, seat.path)
      navigate(seat.path)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join the game')
      setBusy(false)
    }
  }

  return (
    <Page>
      <Backdrop />
      <AlectoLogo />
      <img src={ship} alt="" className="mx-auto -mb-4 w-56" />
      {invite && (
        <>
          <Heading className="text-5xl">{HEADINGS[invite.status]}</Heading>
          <p className="text-lg">
            {invite.players.join(', ')}{' '}
            {invite.players.length === 1 ? 'is' : 'are'} playing{' '}
            {MODE_LABELS[invite.mode].name}. {MODE_LABELS[invite.mode].detail}
          </p>
        </>
      )}
      {error && <Notice>{error}</Notice>}
      {existingSeat && (
        <Button onClick={() => navigate(existingSeat)}>
          Return to your seat
        </Button>
      )}
      {invite?.status === 'open' ? (
        <form onSubmit={join} className="flex flex-1 flex-col gap-4">
          <NameField value={name} onChange={setName} />
          <EmailField value={email} onChange={setEmail} />
          <Button
            type="submit"
            variant={existingSeat ? 'secondary' : 'primary'}
            disabled={busy || name.trim() === ''}
            className="mt-auto"
          >
            {existingSeat ? 'Join as someone else' : 'Join game'}
          </Button>
        </form>
      ) : (
        (invite || error) && (
          <Button
            variant="secondary"
            onClick={() => navigate('/')}
            className="mt-auto"
          >
            Start your own game
          </Button>
        )
      )}
    </Page>
  )
}
