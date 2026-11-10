import { GameError } from '@battleships/shared/errors'
import { describe, expect, it } from 'vitest'
import { applyEvent } from './game'
import {
  fireAt,
  gameInPlay,
  newGame,
  passTurn,
  ROW_FLEET,
} from './test-fixtures'

describe('joining and placing', () => {
  it('moves to placing once both players have joined', () => {
    let state = newGame()
    expect(state.phase).toBe('waiting')
    state = applyEvent(state, { type: 'join', player: 0 }, 1)
    expect(state.phase).toBe('waiting')
    state = applyEvent(state, { type: 'join', player: 1 }, 2)
    expect(state.phase).toBe('placing')
  })

  it('starts the game once both fleets are placed', () => {
    const state = gameInPlay()
    expect(state.phase).toBe('p1_turn')
    expect(state.startedAt).toBe(1004)
  })

  it('rejects placing twice or outside the placing phase', () => {
    const state = gameInPlay()
    expect(() =>
      applyEvent(state, { type: 'place', player: 0, placements: ROW_FLEET }, 5),
    ).toThrow(GameError)
  })

  it('does not mutate the state it is given', () => {
    const before = newGame()
    const snapshot = structuredClone(before)
    applyEvent(before, { type: 'join', player: 0 }, 1)
    expect(before).toEqual(snapshot)
  })
})

describe('firing', () => {
  it('records a miss and passes the turn', () => {
    const state = fireAt(gameInPlay(), 0, 9, 9)
    expect(state.players[0].shots).toEqual([
      { row: 9, col: 9, result: 'miss', sunk: null, seq: 0, at: 2000 },
    ])
    expect(state.phase).toBe('p2_turn')
    expect(state.turn).toBe(1)
  })

  it('records a hit and still passes the turn under classic rules', () => {
    const state = fireAt(gameInPlay(), 0, 0, 0)
    expect(state.players[0].shots[0].result).toBe('hit')
    expect(state.phase).toBe('p2_turn')
  })

  it('lets a hit keep the turn under shoot_again_on_hit', () => {
    let state = gameInPlay({ turnRule: 'shoot_again_on_hit' })
    state = fireAt(state, 0, 0, 0)
    expect(state.phase).toBe('p1_turn')
    state = fireAt(state, 0, 9, 9)
    expect(state.phase).toBe('p2_turn')
  })

  it('refuses shots out of turn, off the board, or at a used square', () => {
    const state = fireAt(gameInPlay(), 0, 9, 9)
    expect(() => fireAt(state, 0, 0, 0)).toThrow(/not your turn/)
    expect(() => fireAt(state, 1, 10, 0)).toThrow(/off the board/)
    const again = passTurn(state, 1)
    expect(() => fireAt(again, 0, 9, 9)).toThrow(/already fired at J10/)
  })

  it('announces a ship as sunk on the hit that completes it', () => {
    let state = gameInPlay()
    state = fireAt(state, 0, 4, 0)
    expect(state.players[0].shots.at(-1)?.sunk).toBeNull()
    state = passTurn(state, 1)
    state = fireAt(state, 0, 4, 1)
    expect(state.players[0].shots.at(-1)?.sunk).toBe('Destroyer')
  })

  it('finishes the game when the last ship is sunk', () => {
    let state = gameInPlay()
    const targets = state.players[1].fleet?.flatMap((s) => s.cells) ?? []
    for (const [i, t] of targets.entries()) {
      state = fireAt(state, 0, t.row, t.col, 3000 + i)
      if (i < targets.length - 1) {
        expect(state.phase).toBe('p2_turn')
        state = passTurn(state, 1)
      }
    }
    expect(state.phase).toBe('finished')
    expect(state.winner).toBe(0)
    expect(state.finishedAt).toBe(3016)
    expect(() => fireAt(state, 1, 0, 0)).toThrow(/not in play/)
  })
})
