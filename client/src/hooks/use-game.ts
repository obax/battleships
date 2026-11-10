import type { GameResponse } from '@battleships/shared/api'
import type { Coord, Placement } from '@battleships/shared/types'
import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'

const POLL_INTERVAL_MS = 1000

/**
 * The one place the client talks to the game API. State arrives by short
 * polling; every action returns the fresh view so the UI updates at once.
 */
export function useGame(id: string, token: string) {
  const [view, setView] = useState<GameResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)

  useEffect(() => {
    let active = true
    const poll = async () => {
      if (inFlight.current) return
      try {
        const next = await api.getGame(id, token)
        if (active) setView(next)
      } catch (err) {
        if (active) setError(errorMessage(err))
      }
    }
    poll()
    const timer = window.setInterval(poll, POLL_INTERVAL_MS)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [id, token])

  const run = useCallback(async <T>(action: () => Promise<T>) => {
    inFlight.current = true
    setBusy(true)
    try {
      const result = await action()
      setError(null)
      return result
    } catch (err) {
      setError(errorMessage(err))
      return null
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }, [])

  const place = useCallback(
    async (placements: Placement[]) => {
      const next = await run(() => api.place(id, token, placements))
      if (next) setView(next)
    },
    [id, token, run],
  )

  const fire = useCallback(
    async (target: Coord) => {
      const next = await run(() => api.fire(id, token, target))
      if (next) setView(next)
    },
    [id, token, run],
  )

  const rematch = useCallback(
    () => run(() => api.rematch(id, token)),
    [id, token, run],
  )

  return { view, error, busy, place, fire, rematch }
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}
