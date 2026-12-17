import type {
  GameView,
  InviteResponse,
  LeaderboardEntry,
  SeatResponse,
} from '@battleships/shared/api'
import { IDLE_SKIP_MS } from '@battleships/shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app'
import { ALL_CELLS, ROW_FLEET } from './game/test-fixtures'
import { openStore } from './store'

let app: ReturnType<typeof createApp>
let clock = 1_000

beforeEach(() => {
  clock = 1_000
  app = createApp({ store: openStore(':memory:'), now: () => clock++ })
})

interface ErrorBody {
  error: { code: string; message: string }
}

async function call<T = GameView>(path: string, body?: unknown, post = true) {
  const res = await app.request(`/api/games${path}`, {
    method: post ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, body: (await res.json()) as T }
}

const get = <T = GameView>(path: string) => call<T>(path, undefined, false)
const at = (seat: SeatResponse, action = '') =>
  `/${seat.id}${action}?p=${seat.token}`

async function lobby(players: number): Promise<SeatResponse[]> {
  const host = await call<SeatResponse>('', { name: 'P0', mode: 'quick' })
  expect(host.status).toBe(201)
  const seats = [host.body]
  for (let i = 1; i < players; i++) {
    const guest = await call<SeatResponse>(`/${host.body.id}/join`, {
      name: `P${i}`,
    })
    expect(guest.status).toBe(201)
    seats.push(guest.body)
  }
  return seats
}

async function started(players: number): Promise<SeatResponse[]> {
  const seats = await lobby(players)
  for (const seat of seats) {
    await call(at(seat, '/place'), { placements: ROW_FLEET })
  }
  expect((await call(at(seats[0], '/start'))).status).toBe(200)
  return seats
}

/** Everyone gangs up on the highest seat until seat 0 is the last afloat. */
async function playToEnd(seats: SeatResponse[]): Promise<GameView> {
  const misses = seats.map(() => 63)
  for (;;) {
    const view = (await get(at(seats[0]))).body
    if (view.phase === 'finished') return view
    const mover = view.turnPlayer as number
    const target = view.players.findLast((p) => !p.out && p.index !== mover)
    if (!target) throw new Error('nobody to fire at')
    const used = new Set(target.incoming.map((s) => s.row * 8 + s.col))
    const open = ALL_CELLS.find((c) => !used.has(c.row * 8 + c.col))
    const cell = target.index === 0 ? misses[0]-- : 0
    const shot =
      target.index === 0 || !open
        ? { row: Math.floor(cell / 8), col: cell % 8 }
        : open
    const res = await call(at(seats[mover], '/fire'), {
      target: target.index,
      ...shot,
    })
    expect(res.status).toBe(200)
  }
}

describe('joining', () => {
  it('gives each player a private seat through one invite link', async () => {
    const seats = await lobby(6)
    expect(new Set(seats.map((s) => s.token)).size).toBe(6)
    expect(new Set(seats.map((s) => s.id)).size).toBe(1)
    const invite = await get<InviteResponse>(`/${seats[0].id}/invite`)
    expect(invite.body.status).toBe('full')
    expect(JSON.stringify(invite.body)).not.toContain(seats[0].token)
    const seventh = await call<ErrorBody>(`/${seats[0].id}/join`, { name: 'X' })
    expect(seventh.status).toBe(409)
    expect(seventh.body.error.code).toBe('game_full')
  })

  it('closes the door when the game starts, but not on seated players', async () => {
    const seats = await started(2)
    const late = await call<ErrorBody>(`/${seats[0].id}/join`, { name: 'X' })
    expect(late.status).toBe(409)
    const reopened = await get(at(seats[1]))
    expect(reopened.body).toMatchObject({ phase: 'playing', you: 1 })
    expect(reopened.body.yourFleet).toHaveLength(3)
  })

  it('rejects unknown games, bad tokens and bad names', async () => {
    const [host] = await lobby(1)
    expect((await get('/nope?p=x')).status).toBe(404)
    expect((await get(`/${host.id}?p=wrong`)).status).toBe(401)
    expect((await get(`/${host.id}`)).status).toBe(401)
    for (const name of ['', '   ', 'x'.repeat(17)]) {
      const res = await call<ErrorBody>(`/${host.id}/join`, { name })
      expect(res.status).toBe(400)
    }
  })

  it('keeps every fleet when all six players place at the same moment', async () => {
    const seats = await lobby(6)
    await Promise.all(
      seats.map((s) => call(at(s, '/place'), { placements: ROW_FLEET })),
    )
    const view = (await get(at(seats[0]))).body
    expect(view.players.every((p) => p.ready)).toBe(true)
  })

  it('returns the engine error for an illegal fleet', async () => {
    const [host] = await lobby(1)
    const res = await call<ErrorBody>(at(host, '/place'), {
      placements: ROW_FLEET.map((p) => ({ ...p, row: 0 })),
    })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('overlap')
  })
})

describe('playing', () => {
  it('shows a shot to every player', async () => {
    const seats = await started(3)
    await call(at(seats[0], '/fire'), { target: 2, row: 0, col: 0 })
    for (const seat of seats) {
      const view = (await get(at(seat))).body
      expect(view.players[2].incoming).toHaveLength(1)
      expect(view.turnPlayer).toBe(1)
    }
  })

  it('refuses a shot out of turn', async () => {
    const seats = await started(3)
    const res = await call<ErrorBody>(at(seats[1], '/fire'), {
      target: 0,
      row: 0,
      col: 0,
    })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('not_your_turn')
  })

  it('lets someone else skip an idle player', async () => {
    const seats = await started(3)
    expect((await call(at(seats[2], '/skip'))).status).toBe(409)
    clock += IDLE_SKIP_MS
    const res = await call(at(seats[2], '/skip'))
    expect(res.body.turnPlayer).toBe(1)
  })
})

describe('finishing and rematching', () => {
  it('runs a six-player game to a full table', async () => {
    const seats = await started(6)
    const view = await playToEnd(seats)
    expect(view.standings).toHaveLength(6)
    expect(view.standings?.[0].player).toBe(0)
    expect(view.players.map((p) => p.wins)).toEqual([1, 0, 0, 0, 0, 0])
  })

  it('refuses a rematch while the game is in progress', async () => {
    const [host] = await started(2)
    expect((await call(at(host, '/rematch'))).status).toBe(409)
  })

  it('opens one fresh rematch, carries wins over and lets last place start', async () => {
    const seats = await started(3)
    const final = await playToEnd(seats)
    const lastPlace = final.standings?.at(-1)?.player as number

    // Seat 1 asks first and so hosts; last place joins later.
    const order = [1, 2, 0]
    expect(order[0]).not.toBe(lastPlace)
    const next: SeatResponse[] = []
    for (const i of order) {
      next.push((await call<SeatResponse>(at(seats[i], '/rematch'))).body)
    }
    expect(new Set(next.map((s) => s.id)).size).toBe(1)
    // Asking twice does not take a second seat.
    await call(at(seats[0], '/rematch'))

    const fresh = (await get(at(next[0]))).body
    expect(fresh).toMatchObject({ phase: 'lobby', gameNumber: 2 })
    expect(fresh.players).toHaveLength(3)
    expect(fresh.players.every((p) => !p.ready && !p.incoming.length)).toBe(
      true,
    )
    expect(fresh.players.map((p) => p.wins)).toEqual([0, 0, 1])

    for (const seat of next) {
      await call(at(seat, '/place'), { placements: ROW_FLEET })
    }
    const begun = (await call(at(next[0], '/start'))).body
    expect(begun.turnPlayer).toBe(order.indexOf(lastPlace))
  })
})

describe('the leaderboard', () => {
  const board = async (token = '') => {
    const res = await app.request(`/api/leaderboard?p=${token}`)
    return (await res.json()) as LeaderboardEntry[]
  }
  async function ready(emails: (string | undefined)[]) {
    const [first, ...rest] = emails
    const create = { name: 'P0', mode: 'quick', email: first }
    const seats = [(await call<SeatResponse>('', create)).body]
    for (const [i, email] of rest.entries()) {
      const body = { name: `P${i + 1}`, email }
      seats.push((await call<SeatResponse>(`/${seats[0].id}/join`, body)).body)
    }
    await begin(seats)
    return seats
  }
  async function begin(seats: SeatResponse[]) {
    for (const seat of seats) {
      await call(at(seat, '/place'), { placements: ROW_FLEET })
    }
    await call(at(seats[0], '/start'))
  }

  it('ranks only players who gave an email, once the game is over', async () => {
    const seats = await ready(['a@example.com', undefined, 'c@example.com'])
    expect(await board()).toEqual([])
    const final = await playToEnd(seats)
    const points = (i: number) =>
      final.standings?.find((s) => s.player === i)?.points
    expect(await board(seats[2].token)).toEqual([
      {
        rank: 1,
        name: 'P0',
        games: 1,
        wins: 1,
        points: points(0),
        you: false,
      },
      {
        rank: 2,
        name: 'P2',
        games: 1,
        wins: 0,
        points: points(2),
        you: true,
      },
    ])
  })

  it('adds up one person’s games across rematches and new seats', async () => {
    const seats = await ready(['a@example.com', undefined])
    await playToEnd(seats)
    const next: SeatResponse[] = []
    for (const seat of seats) {
      next.push((await call<SeatResponse>(at(seat, '/rematch'))).body)
    }
    await begin(next)
    await playToEnd(next)
    await playToEnd(await ready([' A@Example.com ', undefined]))
    const entries = await board()
    expect(entries).toHaveLength(1)
    expect(entries[0].games).toBe(3)
  })

  it('counts one email in two seats as a single game', async () => {
    await playToEnd(await ready(['a@example.com', 'a@example.com']))
    expect(await board()).toMatchObject([{ games: 1, wins: 1 }])
  })

  it('gives nothing away to someone who only types in an email', async () => {
    await playToEnd(await ready(['a@example.com', undefined]))
    const before = await board()
    const body = { name: 'Loser', mode: 'quick', email: 'a@example.com' }
    const intruder = (await call<SeatResponse>('', body)).body
    expect(await board(intruder.token)).toEqual(before)
  })

  it('refuses something that is not an email', async () => {
    const res = await call('', { name: 'X', mode: 'quick', email: 'nope' })
    expect(res.status).toBe(400)
  })
})
