import { randomBytes } from 'node:crypto'
import type {
  GameView,
  InviteResponse,
  SeatResponse,
} from '@battleships/shared/api'
import { GameError, type GameErrorCode } from '@battleships/shared/errors'
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  type Placement,
  type PlayerIndex,
} from '@battleships/shared/types'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { applyEvent, createGame, type GameEvent } from './game/game'
import { finalStandings } from './game/stats'
import type { GameState } from './game/types'
import { viewFor } from './game/view'
import type { Store } from './store'

export interface AppDeps {
  store: Store
  now?: () => number
  newId?: (bytes?: number) => string
}

const nameField = z.string().trim().min(1).max(MAX_NAME_LENGTH)
const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Check the email address, or leave it empty'))
  .optional()
const createBody = z.object({
  name: nameField,
  email: emailField,
  mode: z.enum(['quick', 'classic']),
})
const joinBody = z.object({ name: nameField, email: emailField })
const seatBody = z.object({ player: z.int() })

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

const fireBody = z.object({
  target: z.int(),
  row: z.int(),
  col: z.int(),
})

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

  function findGame(id: string): GameState {
    const state = store.getGame(id)
    if (!state) throw new HTTPException(404, { message: 'No such game' })
    return state
  }

  /** Look up the game and work out which player the caller is. */
  function authenticate(id: string, token: string | undefined) {
    const state = findGame(id)
    const player = state.players.findIndex((p) => p.token === token)
    if (player === -1) {
      throw new HTTPException(401, {
        message: 'This link does not match a seat in this game',
      })
    }
    return { state, player }
  }

  function respond(state: GameState, player: PlayerIndex): GameView {
    return viewFor(state, player, now(), store.seriesWins(state.seriesId))
  }

  /**
   * Load, apply and save in one synchronous step. Callers must finish
   * reading the request body first: with six players acting at once, an
   * await in here would let one save overwrite another.
   */
  function act(
    id: string,
    token: string | undefined,
    event: (player: PlayerIndex) => GameEvent,
  ): GameView {
    const { state, player } = authenticate(id, token)
    const t = now()
    const next = applyEvent(state, event(player), t)
    const justFinished = next.phase === 'finished' && state.phase !== 'finished'
    const standings = justFinished ? finalStandings(next) : []
    const results = standings.map((s) => ({
      token: next.players[s.player].token,
      won: s.player === next.winner,
      points: s.points,
    }))
    store.saveGame(next, t, results)
    return respond(next, player)
  }

  function seat(id: string, token: string): SeatResponse {
    return { id, token, path: gamePath(id, token) }
  }

  app.post('/api/games', async (c) => {
    const { name, email, mode } = createBody.parse(await c.req.json())
    const t = now()
    const seriesId = newId()
    const token = newId(12)
    const state = createGame({
      id: newId(),
      seriesId,
      gameNumber: 1,
      mode,
      host: { token, name },
      now: t,
    })
    store.createSeries(seriesId, t)
    store.insertGame(state, t)
    if (email) store.linkCaptain(token, email, name)
    return c.json(seat(state.id, token), 201)
  })

  // Open to anyone. A token only marks which entry is the caller's.
  app.get('/api/leaderboard', (c) =>
    c.json(store.leaderboard(c.req.query('p'))),
  )

  // Needs no token: it is what the invite link opens.
  app.get('/api/games/:id/invite', (c) => {
    const state = findGame(c.req.param('id'))
    const full = state.players.length >= MAX_PLAYERS
    const body: InviteResponse = {
      id: state.id,
      mode: state.config.mode,
      players: state.players.map((p) => p.name),
      status: state.phase !== 'lobby' ? 'started' : full ? 'full' : 'open',
    }
    return c.json(body)
  })

  app.post('/api/games/:id/join', async (c) => {
    const { name, email } = joinBody.parse(await c.req.json())
    const state = findGame(c.req.param('id'))
    const token = newId(12)
    const t = now()
    store.saveGame(applyEvent(state, { type: 'join', token, name }, t), t)
    if (email) store.linkCaptain(token, email, name)
    return c.json(seat(state.id, token), 201)
  })

  app.get('/api/games/:id', (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    return c.json(respond(state, player))
  })

  app.post('/api/games/:id/place', async (c) => {
    const body = placeBody.parse(await c.req.json())
    const placements = body.placements as Placement[]
    return c.json(
      act(c.req.param('id'), c.req.query('p'), (player) => ({
        type: 'place',
        player,
        placements,
      })),
    )
  })

  app.post('/api/games/:id/remove', async (c) => {
    const { player: target } = seatBody.parse(await c.req.json())
    return c.json(
      act(c.req.param('id'), c.req.query('p'), (player) => ({
        type: 'remove',
        player,
        target,
      })),
    )
  })

  app.post('/api/games/:id/start', (c) =>
    c.json(
      act(c.req.param('id'), c.req.query('p'), (player) => ({
        type: 'start',
        player,
      })),
    ),
  )

  app.post('/api/games/:id/fire', async (c) => {
    const { target, row, col } = fireBody.parse(await c.req.json())
    return c.json(
      act(c.req.param('id'), c.req.query('p'), (player) => ({
        type: 'fire',
        player,
        target,
        at: { row, col },
      })),
    )
  })

  app.post('/api/games/:id/skip', (c) =>
    c.json(
      act(c.req.param('id'), c.req.query('p'), (player) => ({
        type: 'skip',
        player,
      })),
    ),
  )

  app.post('/api/games/:id/back', async (c) => {
    const { player: pick } = seatBody.parse(await c.req.json())
    return c.json(
      act(c.req.param('id'), c.req.query('p'), (player) => ({
        type: 'back',
        player,
        pick,
      })),
    )
  })

  // Whoever asks first opens the rematch and hosts it. Everyone else who
  // asks takes a seat with the same name and token, so nobody who has left
  // holds up the next game.
  app.post('/api/games/:id/rematch', (c) => {
    const { state, player } = authenticate(c.req.param('id'), c.req.query('p'))
    if (state.phase !== 'finished') {
      throw new HTTPException(409, { message: 'The game is still in progress' })
    }
    const { token, name } = state.players[player]
    const t = now()
    if (state.nextGameId) {
      const next = findGame(state.nextGameId)
      if (!next.players.some((p) => p.token === token)) {
        store.saveGame(applyEvent(next, { type: 'join', token, name }, t), t)
      }
      return c.json(seat(next.id, token))
    }
    const lastPlace = finalStandings(state).at(-1)
    const rematch = createGame({
      id: newId(),
      seriesId: state.seriesId,
      gameNumber: store.nextGameNumber(state.seriesId),
      mode: state.config.mode,
      host: { token, name },
      // Last place gets the first shot.
      firstTurnToken: lastPlace ? state.players[lastPlace.player].token : null,
      now: t,
    })
    store.insertGame(rematch, t)
    store.saveGame({ ...state, nextGameId: rematch.id }, t)
    return c.json(seat(rematch.id, token), 201)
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
        {
          error: {
            code: 'invalid_body',
            message: err.issues[0]?.message ?? 'Invalid request',
          },
        },
        400,
      )
    }
    if (err instanceof SyntaxError) {
      return c.json(
        { error: { code: 'invalid_body', message: 'The body is not JSON' } },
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
function statusFor(code: GameErrorCode): 400 | 403 | 409 {
  switch (code) {
    case 'out_of_bounds':
    case 'overlap':
    case 'fleet_mismatch':
    case 'invalid_target':
      return 400
    case 'not_host':
      return 403
    case 'not_your_turn':
    case 'wrong_phase':
    case 'already_shot':
    case 'already_placed':
    case 'game_full':
    case 'not_ready':
    case 'not_idle':
    case 'cannot_back':
      return 409
  }
}
