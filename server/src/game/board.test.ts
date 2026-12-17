import {
  buildFleet,
  formatCoord,
  placementProblem,
  randomPlacements,
  shipCells,
} from '@battleships/shared/board'
import { GameError } from '@battleships/shared/errors'
import { GAME_MODES } from '@battleships/shared/types'
import { describe, expect, it } from 'vitest'
import { CLASSIC_ROW_FLEET } from './test-fixtures'

const CLASSIC = GAME_MODES.classic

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
      { ship: 'HMS Broken Chain', row: 0, col: 5, orientation: 'horizontal' },
      CLASSIC,
    )
    expect(problem).toBeNull()
  })

  it('rejects a ship that hangs off the board', () => {
    const problem = placementProblem(
      [],
      { ship: 'HMS Broken Chain', row: 0, col: 6, orientation: 'horizontal' },
      CLASSIC,
    )
    expect(problem).toEqual({
      code: 'out_of_bounds',
      message: 'HMS Broken Chain does not fit on the board there',
    })
  })

  it('rejects overlap but allows ships to touch', () => {
    const existing = buildFleet(
      [{ ship: 'HMS Gazumper', row: 5, col: 5, orientation: 'horizontal' }],
      { ...CLASSIC, fleet: [{ name: 'HMS Gazumper', size: 2 }] },
    )
    const overlapping = placementProblem(
      existing,
      { ship: 'HMS Lost Paperwork', row: 4, col: 6, orientation: 'vertical' },
      CLASSIC,
    )
    expect(overlapping).toEqual({
      code: 'overlap',
      message: 'HMS Lost Paperwork would overlap another ship at F7',
    })

    const touching = placementProblem(
      existing,
      { ship: 'HMS Lost Paperwork', row: 6, col: 5, orientation: 'horizontal' },
      CLASSIC,
    )
    expect(touching).toBeNull()
  })
})

describe('buildFleet', () => {
  it('requires exactly one of every ship', () => {
    const missingOne = CLASSIC_ROW_FLEET.slice(1)
    expect(() => buildFleet(missingOne, CLASSIC)).toThrow(GameError)
    expect(() => buildFleet(missingOne, CLASSIC)).toThrow(
      /Expected exactly one/,
    )

    const duplicated = [...CLASSIC_ROW_FLEET.slice(1), CLASSIC_ROW_FLEET[1]]
    expect(() => buildFleet(duplicated, CLASSIC)).toThrow(GameError)
  })

  it('expands placements into cells', () => {
    const fleet = buildFleet(CLASSIC_ROW_FLEET, CLASSIC)
    expect(fleet.map((s) => s.name)).toEqual([
      'HMS Broken Chain',
      'HMS Slow Search',
      'HMS Lost Paperwork',
      'HMS Endless Enquiry',
      'HMS Gazumper',
    ])
    expect(fleet[4].cells).toEqual([
      { row: 4, col: 0 },
      { row: 4, col: 1 },
    ])
  })
})

describe('randomPlacements', () => {
  it.each([
    ['quick', 9],
    ['classic', 17],
  ] as const)('always produces a legal full %s fleet', (mode, cells) => {
    const config = GAME_MODES[mode]
    for (let i = 0; i < 50; i++) {
      const fleet = buildFleet(randomPlacements(config), config)
      expect(fleet.flatMap((s) => s.cells)).toHaveLength(cells)
    }
  })
})
