import type { CreateGameResponse, RematchResponse } from '@server/app'
import type { Coord, Placement } from '@server/game/types'
import type { GameResponse } from '@server/game/view'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: { code: string; message: string }
    } | null
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'http',
      body?.error?.message ?? res.statusText,
    )
  }
  return (await res.json()) as T
}

function gameUrl(id: string, token: string, action = '') {
  return `/api/games/${id}${action}?p=${encodeURIComponent(token)}`
}

export const api = {
  createGame: () =>
    request<CreateGameResponse>('/api/games', { method: 'POST' }),

  getGame: (id: string, token: string) =>
    request<GameResponse>(gameUrl(id, token)),

  place: (id: string, token: string, placements: Placement[]) =>
    request<GameResponse>(gameUrl(id, token, '/place'), {
      method: 'POST',
      body: JSON.stringify({ placements }),
    }),

  fire: (id: string, token: string, target: Coord) =>
    request<GameResponse>(gameUrl(id, token, '/fire'), {
      method: 'POST',
      body: JSON.stringify(target),
    }),

  rematch: (id: string, token: string) =>
    request<RematchResponse>(gameUrl(id, token, '/rematch'), {
      method: 'POST',
    }),
}
