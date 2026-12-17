import type { GameView } from '@battleships/shared/api'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, type SeatApi, seatApi } from '../lib/api'

const POLL_INTERVAL_MS = 1000
const ACTION_ERROR_MS = 4000

/**
 * The one place the client talks to a game in progress. State arrives by
 * short polling; every action returns the fresh view so the UI updates at
 * once.
 */
export function useGame(id: string, token: string) {
  const api = useMemo(() => seatApi(id, token), [id, token])
  const [view, setView] = useState<GameView | null>(null)
  const [pollError, setPollError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [lostSeat, setLostSeat] = useState(false)
  const [busy, setBusy] = useState(false)
  // Bumped by every action, so a poll that set off earlier cannot land
  // afterwards and roll the screen back.
  const epoch = useRef(0)
  const acting = useRef(false)

  useEffect(() => {
    let active = true
    let sent = 0
    let shown = 0
    setView(null)
    setLostSeat(false)
    const poll = async () => {
      if (acting.current) return
      const started = epoch.current
      sent += 1
      const order = sent
      try {
        const next = await api.get()
        // A slow reply must not replace a newer one.
        if (!active || started !== epoch.current || order < shown) return
        shown = order
        setView(next)
        setPollError(null)
      } catch (err) {
        if (!active) return
        setPollError(errorMessage(err))
        // The seat is gone for good: removed by the host, or a bad link.
        if (err instanceof ApiError && [401, 404].includes(err.status)) {
          window.clearInterval(timer)
          setLostSeat(true)
        }
      }
    }
    const timer = window.setInterval(poll, POLL_INTERVAL_MS)
    poll()
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [api])

  useEffect(() => {
    if (!actionError) return
    const timer = window.setTimeout(() => setActionError(null), ACTION_ERROR_MS)
    return () => window.clearTimeout(timer)
  }, [actionError])

  const run = useCallback(
    async <T>(action: (api: SeatApi) => Promise<T>): Promise<T | null> => {
      if (acting.current) return null
      acting.current = true
      epoch.current += 1
      setBusy(true)
      try {
        const result = await action(api)
        setActionError(null)
        return result
      } catch (err) {
        setActionError(errorMessage(err))
        return null
      } finally {
        acting.current = false
        setBusy(false)
      }
    },
    [api],
  )

  const act = useCallback(
    async (action: (api: SeatApi) => Promise<GameView>) => {
      const next = await run(action)
      if (next) setView(next)
    },
    [run],
  )

  const rematch = useCallback(() => run((a) => a.rematch()), [run])

  return {
    view,
    error: actionError ?? pollError,
    lostSeat,
    busy,
    act,
    rematch,
  }
}

export type Act = ReturnType<typeof useGame>['act']

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}
