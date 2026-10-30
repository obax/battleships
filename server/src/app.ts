import { randomBytes } from 'node:crypto'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { GameError, type GameErrorCode } from './game/errors'
import { applyEvent, createGame, opponentOf } from './game/game'
import type { GameState, Placement, PlayerIndex } from './game/types'
import { type GameResponse, viewFor } from './game/view'
import type { Store } from './store'

export interface AppDeps {
  store: Store
  now?: () => number
  newId?: (bytes?: number) => string
}

export interface CreateGameResponse {
  id: string
  players: [{ token: string; path: string }, { token: string; path: string }]
  /** One page showing both players' views, for playing against yourself. */
  devPath: string
}

export interface RematchResponse {
  id: string
  path: string
}

const placeBody = z.object({
  placements: z.array(
    z.object({
      ship: z.string(),
      row: z.int(),
      col: z.int(),
      orientation: z.enum(['horizontal', 'vertical']),
    }),
  ),
})

const fireBody = z.object({ row: z.int(), col: z.int() })

export function gamePath(id: string, token: string): string {
  return `/g/${id}?p=${token}`
}

export function randomId(bytes = 8): string {
  return randomBytes(bytes).toString('base64url')
}

export function createApp({
  store,
  now = Date.now,
  newId = randomId,
}: AppDeps) {
  const app = new Hono()

  /** Look up the game and work out which player the caller is. */
  function authenticate(id: string, token: string | undefined) {
    const state = store.getGame(id)
    if (!state) throw new HTTPException(404, { message: 'No such game' })
    const player = state.players.findIndex((p) => p.token === token)
    if (player === -1) {
      throw new HTTPException(401, {
        message: 'Missing or invalid player token',
      })
    }
    return { state, player: player as PlayerIndex }
  }

  function respond(state: GameState, player: PlayerIndex): GameResponse {
    const opponent = state.players[opponentOf(player)]
    return {
      ...viewFor(state, player, now()),
      series: store.seriesTally(state.seriesId),
      invitePath: opponent.joined ? null : gamePath(state.id, opponent.token),
    }
  }

  app.post('/api/games', (c) => {
    const t = now()
    const seriesId = newId()
    const tokens: [string, string] = [newId(12), newId(12)]
    const state = createGame({
      id: newId(),
      seriesId,
      gameNumber: 1,
      tokens,
      startingPlayer: 0,
      now: t,
    })
    store.createSeries(seriesId, t)
    store.insertGame(state, t)
    const body: CreateGameResponse = {
      id: state.id,
      players: [
        { token: tokens[0], path: gamePath(state.id, tokens[0]) },
        { token: tokens[1], path: gamePath(state.id, tokens[1]) },
      ],
      devPath: `/dev/${state.id}?a=${tokens[0]}&b=${tokens[1]}`,
    }
    return c.json(body, 201)
  })

  // Opening your link is how you join, so this GET records the join.
  app.get('/api/games/:id', (c) => {
    let { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    if (!state.players[player].joined) {
      state = applyEvent(state, { type: 'join', player }, now())
      store.saveGame(state, now())
    }
    return c.json(respond(state, player))
  })

  app.post('/api/games/:id/place', async (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    const body = placeBody.parse(await c.req.json())
    const placements = body.placements as Placement[]
    const next = applyEvent(state, { type: 'place', player, placements }, now())
    store.saveGame(next, now())
    return c.json(respond(next, player))
  })

  app.post('/api/games/:id/fire', async (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    const target = fireBody.parse(await c.req.json())
    const next = applyEvent(state, { type: 'fire', player, target }, now())
    store.saveGame(next, now())
    return c.json(respond(next, player))
  })

  // Both players share one rematch: whoever asks first creates it, the
  // second request gets the same game back.
  app.post('/api/games/:id/rematch', (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    if (state.phase !== 'finished') {
      throw new HTTPException(409, { message: 'The game is still in progress' })
    }
    const token = state.players[player].token
    if (state.nextGameId) {
      const body: RematchResponse = {
        id: state.nextGameId,
        path: gamePath(state.nextGameId, token),
      }
      return c.json(body)
    }
    const t = now()
    // The loser gets first shot in the next game.
    const loser = state.winner === null ? 0 : opponentOf(state.winner)
    let rematch = createGame({
      id: newId(),
      seriesId: state.seriesId,
      gameNumber: store.nextGameNumber(state.seriesId),
      tokens: [state.players[0].token, state.players[1].token],
      startingPlayer: loser,
      now: t,
    })
    rematch = applyEvent(rematch, { type: 'join', player }, t)
    store.insertGame(rematch, t)
    store.saveGame({ ...state, nextGameId: rematch.id }, t)
    const body: RematchResponse = {
      id: rematch.id,
      path: gamePath(rematch.id, token),
    }
    return c.json(body, 201)
  })

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json(
        { error: { code: 'http', message: err.message } },
        err.status,
      )
    }
    if (err instanceof GameError) {
      return c.json(
        { error: { code: err.code, message: err.message } },
        statusFor(err.code),
      )
    }
    if (err instanceof z.ZodError) {
      return c.json(
        { error: { code: 'invalid_body', message: err.message } },
        400,
      )
    }
    console.error(err)
    return c.json(
      { error: { code: 'internal', message: 'Something broke' } },
      500,
    )
  })

  return app
}

/** Bad input is a 400; a legal request the game cannot accept right now is a 409. */
function statusFor(code: GameErrorCode): 400 | 409 {
  switch (code) {
    case 'out_of_bounds':
    case 'overlap':
    case 'fleet_mismatch':
      return 400
    case 'not_your_turn':
    case 'wrong_phase':
    case 'already_shot':
    case 'already_placed':
      return 409
  }
}
