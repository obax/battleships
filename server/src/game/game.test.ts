import { randomPlacements } from '@battleships/shared/board'
import { GameError, type GameErrorCode } from '@battleships/shared/errors'
import { IDLE_SKIP_MS } from '@battleships/shared/types'
import { describe, expect, it } from 'vitest'
import { applyEvent } from './game'
import {
  ALL_CELLS,
  fireAt,
  gameInPlay,
  hitAll,
  miss,
  newLobby,
  ROW_FLEET,
  SHIP_CELLS,
} from './test-fixtures'
import type { GameState } from './types'

function codeOf(action: () => unknown): GameErrorCode | null {
  try {
    action()
    return null
  } catch (err) {
    if (err instanceof GameError) return err.code
    throw err
  }
}

describe('the lobby', () => {
  it('seats up to six players and refuses a seventh', () => {
    const state = newLobby(6)
    expect(state.players).toHaveLength(6)
    expect(
      codeOf(() =>
        applyEvent(state, { type: 'join', token: 't', name: 'X' }, 1),
      ),
    ).toBe('game_full')
  })

  it('tells players with the same name apart', () => {
    let state = newLobby(1)
    state = applyEvent(state, { type: 'join', token: 'a', name: 'p0' }, 1)
    state = applyEvent(state, { type: 'join', token: 'b', name: 'P0' }, 1)
    const names = state.players.map((p) => p.name.toLowerCase())
    expect(new Set(names).size).toBe(3)
  })

  it('starts only for the host, with two or more players all ready', () => {
    let state = newLobby(1)
    state = applyEvent(
      state,
      { type: 'place', player: 0, placements: ROW_FLEET },
      1,
    )
    expect(
      codeOf(() => applyEvent(state, { type: 'start', player: 0 }, 1)),
    ).toBe('not_ready')
    state = applyEvent(state, { type: 'join', token: 'b', name: 'B' }, 1)
    expect(
      codeOf(() => applyEvent(state, { type: 'start', player: 0 }, 1)),
    ).toBe('not_ready')
    state = applyEvent(
      state,
      { type: 'place', player: 1, placements: ROW_FLEET },
      1,
    )
    expect(
      codeOf(() => applyEvent(state, { type: 'start', player: 1 }, 1)),
    ).toBe('not_host')
    state = applyEvent(state, { type: 'start', player: 0 }, 5)
    expect(state).toMatchObject({
      phase: 'playing',
      turnPlayer: 0,
      startedAt: 5,
    })
  })

  it('seals the line-up once the game starts', () => {
    const state = gameInPlay(3)
    expect(
      codeOf(() =>
        applyEvent(state, { type: 'join', token: 't', name: 'X' }, 1),
      ),
    ).toBe('wrong_phase')
  })

  it('lets the host clear a seat that is not ready, and nobody else', () => {
    let state = newLobby(3)
    state = applyEvent(
      state,
      { type: 'place', player: 1, placements: ROW_FLEET },
      1,
    )
    const remove = (player: number, target: number) =>
      applyEvent(state, { type: 'remove', player, target }, 1)
    expect(codeOf(() => remove(1, 2))).toBe('not_host')
    expect(codeOf(() => remove(0, 1))).toBe('invalid_target')
    expect(codeOf(() => remove(0, 0))).toBe('invalid_target')
    expect(remove(0, 2).players.map((p) => p.token)).toEqual(['tok-0', 'tok-1'])
  })

  it('refuses a second placement', () => {
    const state = applyEvent(
      newLobby(),
      { type: 'place', player: 0, placements: ROW_FLEET },
      1,
    )
    expect(
      codeOf(() =>
        applyEvent(
          state,
          { type: 'place', player: 0, placements: ROW_FLEET },
          1,
        ),
      ),
    ).toBe('already_placed')
  })

  it('does not mutate the state it is given', () => {
    const before = gameInPlay(3)
    const snapshot = structuredClone(before)
    fireAt(before, 0, 1, 0, 0)
    expect(before).toEqual(snapshot)
  })
})

describe('taking turns', () => {
  it('goes round every player and back to the first', () => {
    let state = gameInPlay(4)
    const order = []
    for (let i = 0; i < 5; i++) {
      order.push(state.turnPlayer)
      state = miss(state, state.turnPlayer === 0 ? 1 : 0)
    }
    expect(order).toEqual([0, 1, 2, 3, 0])
  })

  it('refuses illegal shots', () => {
    const state = fireAt(gameInPlay(3), 0, 1, 7, 7)
    expect(codeOf(() => fireAt(state, 0, 1, 0, 0))).toBe('not_your_turn')
    expect(codeOf(() => fireAt(state, 1, 1, 0, 0))).toBe('invalid_target')
    expect(codeOf(() => fireAt(state, 1, 9, 0, 0))).toBe('invalid_target')
    expect(codeOf(() => fireAt(state, 1, -1, 0, 0))).toBe('invalid_target')
    expect(codeOf(() => fireAt(state, 1, 0, 8, 0))).toBe('out_of_bounds')
  })

  it('treats a square as used whoever fired at it', () => {
    let state = fireAt(gameInPlay(3), 0, 2, 0, 0)
    expect(codeOf(() => fireAt(state, 1, 2, 0, 0))).toBe('already_shot')
    // The same square on a different board is fair game.
    state = fireAt(state, 1, 0, 0, 0)
    expect(state.players[0].incoming).toHaveLength(1)
  })

  it('adds up damage from different attackers', () => {
    let state = fireAt(gameInPlay(3), 0, 2, 2, 0)
    state = fireAt(state, 1, 2, 2, 1)
    expect(state.players[2].incoming.at(-1)).toMatchObject({
      by: 1,
      sunk: 'HMS Gazumper',
    })
  })

  it('skips players who are knocked out, and protects them', () => {
    let state = hitAll(gameInPlay(3), 0, 1, ALL_CELLS)
    expect(state.players[1].outAt).not.toBeNull()
    expect(state.phase).toBe('playing')
    expect(state.turnPlayer).toBe(2)
    expect(codeOf(() => fireAt(state, 2, 1, 7, 0))).toBe('invalid_target')
    state = miss(state, 0)
    expect(state.turnPlayer).toBe(0)
  })

  it('finishes when one fleet is left', () => {
    let state = hitAll(gameInPlay(3), 0, 1, ALL_CELLS)
    state = hitAll(state, 0, 2, ALL_CELLS)
    expect(state).toMatchObject({
      phase: 'finished',
      winner: 0,
      turnPlayer: null,
    })
    expect(codeOf(() => fireAt(state, 0, 2, 7, 0))).toBe('wrong_phase')
  })
})

describe('skipping an idle player', () => {
  it('needs the full wait, and cannot skip two players at once', () => {
    const state = gameInPlay(3)
    const at = state.activeAt + IDLE_SKIP_MS
    const skip = (s: GameState, player: number, now: number) =>
      applyEvent(s, { type: 'skip', player }, now)
    expect(codeOf(() => skip(state, 1, at - 1))).toBe('not_idle')
    expect(codeOf(() => skip(state, 0, at))).toBe('invalid_target')
    const next = skip(state, 1, at)
    expect(next.turnPlayer).toBe(1)
    expect(codeOf(() => skip(next, 2, at + 5))).toBe('not_idle')
  })
})

describe('Sudden Death', () => {
  const allButOne = [...SHIP_CELLS.search, ...SHIP_CELLS.paperwork]

  it('waits for two players with one of them on their last ship', () => {
    // Three afloat: player 1 being down to one ship is not enough.
    let state = hitAll(gameInPlay(3), 0, 1, allButOne)
    expect(state.suddenDeath).toBe(false)
    // Player 1 goes out, leaving two full fleets.
    state = hitAll(state, 0, 1, SHIP_CELLS.gazumper)
    expect(state.suddenDeath).toBe(false)
    state = hitAll(state, 0, 2, allButOne)
    expect(state.suddenDeath).toBe(true)
  })

  it('gives each player three shots, starting with the one under attack', () => {
    let state = hitAll(gameInPlay(2), 0, 1, allButOne)
    expect(state).toMatchObject({ turnPlayer: 1, shotsLeft: 3 })
    state = miss(state, 0)
    expect(state).toMatchObject({ turnPlayer: 1, shotsLeft: 2 })
    state = miss(miss(state, 0), 0)
    expect(state).toMatchObject({ turnPlayer: 0, shotsLeft: 3 })
  })
})

describe('backing a captain', () => {
  it('is only for knocked-out players, and only for survivors', () => {
    const state = hitAll(gameInPlay(4), 0, 1, ALL_CELLS)
    const back = (s: GameState, player: number, pick: number) =>
      applyEvent(s, { type: 'back', player, pick }, 1)
    expect(codeOf(() => back(state, 2, 0))).toBe('cannot_back')
    expect(codeOf(() => back(state, 1, 1))).toBe('cannot_back')
    expect(codeOf(() => back(state, 1, 9))).toBe('cannot_back')
    const backed = back(state, 1, 0)
    expect(codeOf(() => back(backed, 1, 2))).toBe('cannot_back')
  })

  it('scores when that captain sinks a ship, and reopens if they go out', () => {
    let state = hitAll(gameInPlay(4), 0, 1, ALL_CELLS)
    expect(state.players[1].backedSinkings).toBe(0)
    state = applyEvent(state, { type: 'back', player: 1, pick: 2 }, 1)
    state = hitAll(state, 2, 3, SHIP_CELLS.gazumper)
    expect(state.players[1].backedSinkings).toBe(1)
    state = hitAll(state, 0, 2, ALL_CELLS)
    expect(state.players[1].backedSinkings).toBe(1)
    state = applyEvent(state, { type: 'back', player: 1, pick: 3 }, 1)
    expect(state.players[1].backing).toBe(3)
  })
})

describe('whole games', () => {
  it.each([2, 3, 4, 5, 6])('with %i players always end in one winner', (n) => {
    for (const mode of ['quick', 'classic'] as const) {
      let state = newLobby(n, mode)
      for (let player = 0; player < n; player++) {
        const placements = randomPlacements(state.config)
        state = applyEvent(state, { type: 'place', player, placements }, 1)
      }
      state = applyEvent(state, { type: 'start', player: 0 }, 1)
      const size = state.config.boardSize
      let shots = 0
      while (state.phase === 'playing') {
        const player = state.turnPlayer as number
        const targets = state.players.flatMap((p, i) =>
          i !== player && p.outAt === null ? [i] : [],
        )
        const target = targets[Math.floor(Math.random() * targets.length)]
        const used = new Set(
          state.players[target].incoming.map((s) => s.row * size + s.col),
        )
        const free = Array.from({ length: size * size }, (_, i) => i).filter(
          (i) => !used.has(i),
        )
        const cell = free[Math.floor(Math.random() * free.length)]
        state = fireAt(
          state,
          player,
          target,
          Math.floor(cell / size),
          cell % size,
        )
        expect(++shots).toBeLessThanOrEqual(n * size * size)
      }
      expect(state.players.filter((p) => p.outAt === null)).toHaveLength(1)
      expect(state.players[state.winner as number].outAt).toBeNull()
    }
  })
})
