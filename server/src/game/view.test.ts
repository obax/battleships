import { IDLE_SKIP_MS } from '@battleships/shared/types'
import { describe, expect, it } from 'vitest'
import { applyEvent } from './game'
import {
  ALL_CELLS,
  fireAt,
  gameInPlay,
  hitAll,
  newLobby,
  ROW_FLEET,
  SHIP_CELLS,
} from './test-fixtures'
import { viewFor } from './view'

describe('what a player can see', () => {
  it('hides tokens, intact enemy ships and other players’ picks', () => {
    let state = hitAll(gameInPlay(4), 0, 1, ALL_CELLS)
    state = applyEvent(state, { type: 'back', player: 1, pick: 2 }, 1)
    const view = viewFor(state, 3, 0)
    const text = JSON.stringify(view)
    expect(text).not.toContain('tok-')
    expect(view.backing).toBeNull()
    expect(text).not.toMatch(/"backedSinkings"|"pick"/)
    // The only full fleet in the payload is the viewer's own.
    expect(text.match(/fleet/gi)).toHaveLength(2) // yourFleet, config.fleet
    expect(view.players[0].sunk).toEqual([])
    expect(view.players[2].sunk).toEqual([])
  })

  it('shows each player their own fleet and no one else’s', () => {
    // Every seat sits one row lower than the last, so fleets are distinct.
    let state = newLobby(4)
    for (const player of [0, 1, 2, 3]) {
      const placements = ROW_FLEET.map((p) => ({ ...p, row: p.row + player }))
      state = applyEvent(state, { type: 'place', player, placements }, 1)
    }
    state = applyEvent(state, { type: 'start', player: 0 }, 2)
    for (const you of [0, 1, 2, 3]) {
      const rows = viewFor(state, you, 0).yourFleet?.map((s) => s.cells[0].row)
      expect(rows).toEqual([you, you + 1, you + 2])
    }
  })

  it('publishes nothing about a player beyond the agreed fields', () => {
    for (const player of viewFor(gameInPlay(3), 0, 0).players) {
      expect(Object.keys(player).sort()).toEqual([
        'host',
        'incoming',
        'index',
        'name',
        'out',
        'ready',
        'shipsLeft',
        'sunk',
        'wins',
      ])
    }
  })

  it('shows every board’s shots to everyone, including bystanders', () => {
    const state = fireAt(gameInPlay(3), 0, 1, 0, 0)
    for (const you of [0, 1, 2]) {
      const view = viewFor(state, you, 0)
      expect(view.players[1].incoming).toHaveLength(1)
      expect(view.lastShot).toMatchObject({ target: 1, shot: { by: 0 } })
    }
  })

  it('reveals a ship only once every cell of it is hit', () => {
    let state = hitAll(gameInPlay(3), 0, 1, SHIP_CELLS.gazumper.slice(0, 1))
    expect(viewFor(state, 2, 0).players[1].sunk).toEqual([])
    state = hitAll(state, 0, 1, SHIP_CELLS.gazumper.slice(1))
    const [sunk] = viewFor(state, 2, 0).players[1].sunk
    expect(sunk).toEqual({ name: 'HMS Gazumper', cells: SHIP_CELLS.gazumper })
    expect(viewFor(state, 2, 0).players[1].shipsLeft).toBe(2)
  })

  it('counts down to when an idle player can be skipped', () => {
    const state = gameInPlay(2)
    const at = (ms: number) => viewFor(state, 1, state.activeAt + ms).skipInMs
    expect(at(0)).toBe(IDLE_SKIP_MS)
    expect(at(IDLE_SKIP_MS + 5)).toBe(0)
  })
})

describe('the final table', () => {
  it('puts the survivor first, then ranks by points, backing included', () => {
    let state = hitAll(gameInPlay(4), 0, 1, ALL_CELLS)
    state = applyEvent(state, { type: 'back', player: 1, pick: 0 }, 1)
    state = hitAll(state, 0, 2, ALL_CELLS)
    state = hitAll(state, 0, 3, ALL_CELLS)
    const view = viewFor(state, 1, 0)
    const table = view.standings ?? []
    expect(table.map((s) => s.player)).toEqual([0, 1, 3, 2])
    expect(table[0]).toMatchObject({
      hits: 27,
      shipsSunk: 9,
      points: 27 + 27,
      award: 'last_afloat',
    })
    // First out, but six sinkings by their captain earn second place.
    expect(table[1]).toMatchObject({
      backedSinkings: 6,
      points: 12,
      award: 'best_backer',
    })
  })

  it('ranks the survivor first even when someone else scored more', () => {
    // Seat 0 clears two fleets, then loses to seat 3.
    let state = hitAll(gameInPlay(4), 0, 1, ALL_CELLS)
    state = hitAll(state, 0, 2, ALL_CELLS)
    state = hitAll(state, 3, 0, ALL_CELLS)
    const table = viewFor(state, 0, 0).standings ?? []
    expect(table[0].player).toBe(3)
    expect(table[1].player).toBe(0)
    expect(table[1].points).toBeGreaterThan(table[0].points)
    expect(table[1].award).toBe('first_blood')
  })

  it('is withheld until the game is over', () => {
    expect(viewFor(gameInPlay(2), 0, 0).standings).toBeNull()
  })
})
