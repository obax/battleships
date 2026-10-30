import { describe, expect, it } from 'vitest'
import { fireAt, gameInPlay, newGame, passTurn } from './test-fixtures'
import { viewFor } from './view'

describe('viewFor', () => {
  it('never includes the opponent fleet', () => {
    const state = fireAt(gameInPlay(), 0, 0, 0)
    const view = viewFor(state, 1, 5000)
    expect(view.ownBoard.fleet).not.toBeNull()
    expect(JSON.stringify(view)).not.toContain('"token"')
    // Player 1 has not fired, so knows nothing about player 0's ships.
    expect(view.targetBoard.shots).toEqual([])
    expect(view.targetBoard.sunk).toEqual([])
    // Player 1 sees the shot player 0 took at them.
    expect(view.ownBoard.incoming).toHaveLength(1)
    expect(view.lastShot).toEqual({ by: 0, shot: state.players[0].shots[0] })
  })

  it('derives a status for each player', () => {
    const waiting = newGame()
    expect(viewFor(waiting, 0, 0).status).toBe('waiting_for_opponent')

    const playing = gameInPlay()
    expect(viewFor(playing, 0, 0).status).toBe('your_turn')
    expect(viewFor(playing, 1, 0).status).toBe('their_turn')
    expect(viewFor(playing, 0, 0).yourTurn).toBe(true)
  })

  it('reports stats for both players', () => {
    let state = fireAt(gameInPlay(), 0, 0, 0, 1500)
    state = passTurn(state, 1)
    const view = viewFor(state, 0, 2004)
    expect(view.stats.players[0]).toEqual({
      shots: 1,
      hits: 1,
      accuracy: 1,
      shipsSunk: 0,
    })
    expect(view.stats.players[1].accuracy).toBe(0)
    expect(view.stats.turns).toBe(2)
    expect(view.stats.durationMs).toBe(1000)
  })
})

describe('sunk ships on the target board', () => {
  it('reveals a ship only once every cell of it is hit', () => {
    let state = fireAt(gameInPlay(), 0, 4, 0)
    state = passTurn(state, 1)
    expect(viewFor(state, 0, 0).targetBoard.sunk).toEqual([])
    state = fireAt(state, 0, 4, 1)
    expect(viewFor(state, 0, 0).targetBoard.sunk).toEqual([
      {
        name: 'Destroyer',
        cells: [
          { row: 4, col: 0 },
          { row: 4, col: 1 },
        ],
      },
    ])
  })
})
