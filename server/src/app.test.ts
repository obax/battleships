import type {
  CreateGameResponse,
  GameResponse,
  RematchResponse,
} from '@battleships/shared/api'
import type { Coord } from '@battleships/shared/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app'
import { ROW_FLEET } from './game/test-fixtures'
import { openStore } from './store'

let app: ReturnType<typeof createApp>
let clock = 1_000

beforeEach(() => {
  clock = 1_000
  app = createApp({ store: openStore(':memory:'), now: () => clock++ })
})

async function json<T>(res: Response): Promise<T> {
  return (await res.json()) as T
}

async function createGame() {
  const res = await app.request('/api/games', { method: 'POST' })
  expect(res.status).toBe(201)
  return json<CreateGameResponse>(res)
}

async function get(id: string, token: string) {
  const res = await app.request(`/api/games/${id}?p=${token}`)
  return { status: res.status, body: await json<GameResponse>(res) }
}

interface ErrorBody {
  error: { code: string; message: string }
}

async function post<T = ErrorBody>(
  id: string,
  token: string,
  action: string,
  body?: unknown,
) {
  const res = await app.request(`/api/games/${id}/${action}?p=${token}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: res.status, body: await json<T>(res) }
}

/** Both players joined and placed; player A to move. */
async function startedGame() {
  const game = await createGame()
  const [a, b] = game.players.map((p) => p.token)
  await get(game.id, a)
  await get(game.id, b)
  await post(game.id, a, 'place', { placements: ROW_FLEET })
  await post(game.id, b, 'place', { placements: ROW_FLEET })
  return { id: game.id, a, b }
}

describe('creating and joining', () => {
  it('creates a game with a distinct link per player', async () => {
    const game = await createGame()
    expect(game.players[0].token).not.toBe(game.players[1].token)
    expect(game.players[0].path).toBe(
      `/g/${game.id}?p=${game.players[0].token}`,
    )
    expect(game.devPath).toContain(`/dev/${game.id}?a=`)
  })

  it('rejects unknown games and bad tokens', async () => {
    const game = await createGame()
    expect((await app.request('/api/games/nope?p=x')).status).toBe(404)
    expect((await app.request(`/api/games/${game.id}`)).status).toBe(401)
    expect((await app.request(`/api/games/${game.id}?p=wrong`)).status).toBe(
      401,
    )
  })

  it('moves to placing once both players have opened their links', async () => {
    const game = await createGame()
    const [a, b] = game.players.map((p) => p.token)
    const first = await get(game.id, a)
    expect(first.body.status).toBe('waiting_for_opponent')
    expect(first.body.invitePath).toBe(game.players[1].path)

    await get(game.id, b)
    const second = await get(game.id, a)
    expect(second.body.phase).toBe('placing')
    expect(second.body.invitePath).toBeNull()
  })
})

describe('placing', () => {
  it('returns 400 with the engine error for an illegal fleet', async () => {
    const game = await createGame()
    const [a, b] = game.players.map((p) => p.token)
    await get(game.id, a)
    await get(game.id, b)
    const offBoard = ROW_FLEET.map((p) => ({ ...p, col: 8 }))
    const res = await post(game.id, a, 'place', { placements: offBoard })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('out_of_bounds')
  })

  it('returns 400 with an overlap code when ships share a square', async () => {
    const game = await createGame()
    const [a, b] = game.players.map((p) => p.token)
    await get(game.id, a)
    await get(game.id, b)
    const overlapping = ROW_FLEET.map((p) => ({ ...p, row: 0 }))
    const res = await post(game.id, a, 'place', { placements: overlapping })
    expect(res.status).toBe(400)
    expect(res.body.error).toEqual({
      code: 'overlap',
      message: 'Battleship would overlap another ship at A1',
    })
  })

  it('rejects a malformed body', async () => {
    const game = await createGame()
    const res = await post(game.id, game.players[0].token, 'place', {
      placements: 'nope',
    })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('invalid_body')
  })
})

describe('firing', () => {
  it('refuses a shot out of turn', async () => {
    const { id, b } = await startedGame()
    const res = await post(id, b, 'fire', { row: 0, col: 0 })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('not_your_turn')
  })

  it('reports the result to the shooter and hides the fleet from them', async () => {
    const { id, a, b } = await startedGame()
    const res = await post<GameResponse>(id, a, 'fire', { row: 0, col: 0 })
    expect(res.status).toBe(200)
    const view = res.body
    expect(view.lastShot?.shot.result).toBe('hit')
    expect(view.status).toBe('their_turn')
    expect(view.targetBoard).toEqual({
      shots: view.targetBoard.shots,
      sunk: [],
    })
    expect(view.targetBoard.shots).toHaveLength(1)

    const theirs = await get(id, b)
    expect(theirs.body.ownBoard.incoming).toHaveLength(1)
    expect(theirs.body.status).toBe('your_turn')
  })
})

describe('finishing and rematching', () => {
  async function sinkEverything(id: string, a: string, b: string) {
    const fleet = (await get(id, a)).body.ownBoard.fleet ?? []
    const targets: Coord[] = fleet.flatMap((s) => s.cells)
    for (const [i, t] of targets.entries()) {
      await post(id, a, 'fire', t)
      // Player B misses on purpose along the empty bottom rows.
      if (i < targets.length - 1) {
        await post(id, b, 'fire', { row: 9 - Math.floor(i / 10), col: i % 10 })
      }
    }
    return (await get(id, a)).body
  }

  it('refuses a rematch while the game is in progress', async () => {
    const { id, a } = await startedGame()
    expect((await post(id, a, 'rematch')).status).toBe(409)
  })

  it('ends the game with scores and a series tally', async () => {
    const { id, a, b } = await startedGame()
    const view = await sinkEverything(id, a, b)
    expect(view.status).toBe('you_won')
    expect(view.stats.players[0]).toEqual({
      shots: 17,
      hits: 17,
      accuracy: 1,
      shipsSunk: 5,
    })
    expect(view.stats.players[1].hits).toBe(0)
    expect(view.series).toEqual({ games: 1, wins: [1, 0] })
  })

  it('gives both players the same rematch, with the loser to start', async () => {
    const { id, a, b } = await startedGame()
    await sinkEverything(id, a, b)

    const first = await post<RematchResponse>(id, a, 'rematch')
    expect(first.status).toBe(201)
    const second = await post<RematchResponse>(id, b, 'rematch')
    expect(second.status).toBe(200)
    const rematch = first.body
    expect(second.body.id).toBe(rematch.id)
    expect(rematch.path).toBe(`/g/${rematch.id}?p=${a}`)

    expect((await get(id, a)).body.nextGameId).toBe(rematch.id)
    await get(rematch.id, b)
    const next = await get(rematch.id, a)
    expect(next.body.gameNumber).toBe(2)
    expect(next.body.phase).toBe('placing')
    expect(next.body.series).toEqual({ games: 1, wins: [1, 0] })

    await post(rematch.id, a, 'place', { placements: ROW_FLEET })
    await post(rematch.id, b, 'place', { placements: ROW_FLEET })
    expect((await get(rematch.id, b)).body.status).toBe('your_turn')
  })
})
