import type {
  CreateGameRequest,
  FireRequest,
  GameView,
  InviteResponse,
  JoinRequest,
  LeaderboardEntry,
  SeatResponse,
} from '@battleships/shared/api'
import type { Placement, PlayerIndex } from '@battleships/shared/types'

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

function post<T>(path: string, body?: unknown) {
  return request<T>(path, {
    method: 'POST',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export const api = {
  createGame: (body: CreateGameRequest) =>
    post<SeatResponse>('/api/games', body),
  invite: (id: string) => request<InviteResponse>(`/api/games/${id}/invite`),
  join: (id: string, body: JoinRequest) =>
    post<SeatResponse>(`/api/games/${id}/join`, body),
  leaderboard: (token: string | null) =>
    request<LeaderboardEntry[]>(
      `/api/leaderboard${token ? `?p=${encodeURIComponent(token)}` : ''}`,
    ),
}

/** Every call that needs a seat, bound to one player's game and token. */
export function seatApi(id: string, token: string) {
  const url = (action = '') =>
    `/api/games/${id}${action}?p=${encodeURIComponent(token)}`
  return {
    get: () => request<GameView>(url()),
    place: (placements: Placement[]) =>
      post<GameView>(url('/place'), { placements }),
    remove: (player: PlayerIndex) => post<GameView>(url('/remove'), { player }),
    start: () => post<GameView>(url('/start')),
    fire: (shot: FireRequest) => post<GameView>(url('/fire'), shot),
    skip: () => post<GameView>(url('/skip')),
    back: (player: PlayerIndex) => post<GameView>(url('/back'), { player }),
    rematch: () => post<SeatResponse>(url('/rematch')),
  }
}

export type SeatApi = ReturnType<typeof seatApi>
