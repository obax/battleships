import {
  buildFleet,
  formatCoord,
  placementProblem,
  randomPlacements,
  shipCells,
} from '@battleships/shared/board'
import { GameError } from '@battleships/shared/errors'
import { DEFAULT_CONFIG } from '@battleships/shared/types'
import { describe, expect, it } from 'vitest'
import { ROW_FLEET } from './test-fixtures'

describe('formatCoord', () => {
  it('labels rows with letters and columns from 1', () => {
    expect(formatCoord({ row: 0, col: 0 })).toBe('A1')
    expect(formatCoord({ row: 1, col: 3 })).toBe('B4')
    expect(formatCoord({ row: 9, col: 9 })).toBe('J10')
  })
})

describe('shipCells', () => {
  it('extends right for horizontal and down for vertical', () => {
    expect(shipCells({ row: 2, col: 3 }, 3, 'horizontal')).toEqual([
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
    ])
    expect(shipCells({ row: 2, col: 3 }, 2, 'vertical')).toEqual([
      { row: 2, col: 3 },
      { row: 3, col: 3 },
    ])
  })
})

describe('placementProblem', () => {
  it('accepts a ship that ends exactly on the last column', () => {
    const problem = placementProblem(
      [],
      { ship: 'Carrier', row: 0, col: 5, orientation: 'horizontal' },
      DEFAULT_CONFIG,
    )
    expect(problem).toBeNull()
  })

  it('rejects a ship that hangs off the board', () => {
    const problem = placementProblem(
      [],
      { ship: 'Carrier', row: 0, col: 6, orientation: 'horizontal' },
      DEFAULT_CONFIG,
    )
    expect(problem).toEqual({
      code: 'out_of_bounds',
      message: 'Carrier does not fit on the board there',
    })
  })

  it('rejects overlap but allows ships to touch', () => {
    const existing = buildFleet(
      [{ ship: 'Destroyer', row: 5, col: 5, orientation: 'horizontal' }],
      { ...DEFAULT_CONFIG, fleet: [{ name: 'Destroyer', size: 2 }] },
    )
    const overlapping = placementProblem(
      existing,
      { ship: 'Cruiser', row: 4, col: 6, orientation: 'vertical' },
      DEFAULT_CONFIG,
    )
    expect(overlapping).toEqual({
      code: 'overlap',
      message: 'Cruiser would overlap another ship at F7',
    })

    const touching = placementProblem(
      existing,
      { ship: 'Cruiser', row: 6, col: 5, orientation: 'horizontal' },
      DEFAULT_CONFIG,
    )
    expect(touching).toBeNull()
  })
})

describe('buildFleet', () => {
  it('requires exactly one of every ship', () => {
    const missingOne = ROW_FLEET.slice(1)
    expect(() => buildFleet(missingOne, DEFAULT_CONFIG)).toThrow(GameError)
    expect(() => buildFleet(missingOne, DEFAULT_CONFIG)).toThrow(
      /Expected exactly one/,
    )

    const duplicated = [...ROW_FLEET.slice(1), ROW_FLEET[1]]
    expect(() => buildFleet(duplicated, DEFAULT_CONFIG)).toThrow(GameError)
  })

  it('expands placements into cells', () => {
    const fleet = buildFleet(ROW_FLEET, DEFAULT_CONFIG)
    expect(fleet.map((s) => s.name)).toEqual([
      'Carrier',
      'Battleship',
      'Cruiser',
      'Submarine',
      'Destroyer',
    ])
    expect(fleet[4].cells).toEqual([
      { row: 4, col: 0 },
      { row: 4, col: 1 },
    ])
  })
})

describe('randomPlacements', () => {
  it('always produces a legal full fleet', () => {
    for (let i = 0; i < 50; i++) {
      const fleet = buildFleet(randomPlacements(DEFAULT_CONFIG), DEFAULT_CONFIG)
      expect(fleet.flatMap((s) => s.cells)).toHaveLength(17)
    }
  })
})
