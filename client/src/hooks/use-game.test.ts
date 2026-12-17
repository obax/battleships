import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useGame } from './use-game'

const fetchMock = vi.fn<(url: string) => Promise<Response>>()
const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status })
const failure = (status: number) =>
  reply(status, { error: { code: 'x', message: 'No' } })
const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  vi.useFakeTimers()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useGame', () => {
  it('ignores a slow reply that lands after a newer one', async () => {
    let finishFirst: (r: Response) => void = () => {}
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finishFirst = resolve
      }),
    )
    fetchMock.mockImplementation(async () => reply(200, { turns: 2 }))
    const { result } = renderHook(() => useGame('g', 't'))
    await tick(1000)
    expect(result.current.view?.turns).toBe(2)
    await act(async () => finishFirst(reply(200, { turns: 1 })))
    expect(result.current.view?.turns).toBe(2)
  })

  it('clears a failed action after a few seconds', async () => {
    fetchMock.mockImplementation(async (url) =>
      url.includes('/skip') ? failure(409) : reply(200, { turns: 1 }),
    )
    const { result } = renderHook(() => useGame('g', 't'))
    await tick(0)
    await act(() => result.current.act((api) => api.skip()))
    expect(result.current.error).not.toBeNull()
    await tick(5000)
    expect(result.current.error).toBeNull()
  })

  it('reports a lost seat and stops asking', async () => {
    fetchMock.mockImplementation(async () => failure(401))
    const { result } = renderHook(() => useGame('g', 't'))
    await tick(0)
    expect(result.current.lostSeat).toBe(true)
    const calls = fetchMock.mock.calls.length
    await tick(5000)
    expect(fetchMock.mock.calls.length).toBe(calls)
  })

  it('keeps the seat through a passing server error', async () => {
    fetchMock.mockImplementationOnce(async () => failure(500))
    fetchMock.mockImplementation(async () => reply(200, { turns: 1 }))
    const { result } = renderHook(() => useGame('g', 't'))
    await tick(1000)
    expect(result.current.lostSeat).toBe(false)
    expect(result.current.error).toBeNull()
  })
})
