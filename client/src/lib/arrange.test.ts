import { GAME_MODES, type Placement } from '@battleships/shared/types'
import { describe, expect, it } from 'vitest'
import { moveShip, rotateShip } from './arrange'

const config = GAME_MODES.quick
const [long, middle, short] = config.fleet.map((s) => s.name)
const fleet: Placement[] = [
  { ship: long, row: 0, col: 0, orientation: 'horizontal' },
  { ship: middle, row: 2, col: 0, orientation: 'horizontal' },
  { ship: short, row: 7, col: 0, orientation: 'horizontal' },
]
const find = (placements: Placement[] | null, ship: string) =>
  placements?.find((p) => p.ship === ship)

describe('arranging the fleet', () => {
  it('moves one ship and leaves the rest alone', () => {
    const next = moveShip(fleet, short, { row: 5, col: 5 }, config)
    expect(find(next, short)).toMatchObject({ row: 5, col: 5 })
    expect(find(next, long)).toEqual(fleet[0])
  })

  it('slides a ship back from the edge it would hang over', () => {
    const next = moveShip(fleet, long, { row: 4, col: 7 }, config)
    expect(find(next, long)).toMatchObject({ row: 4, col: 4 })
    const turned = rotateShip(fleet, short, config)
    expect(find(turned, short)).toMatchObject({
      row: 6,
      orientation: 'vertical',
    })
  })

  it('refuses a move on to another ship', () => {
    expect(moveShip(fleet, short, { row: 0, col: 2 }, config)).toBeNull()
    expect(rotateShip(fleet, long, config)).toBeNull()
  })
})
