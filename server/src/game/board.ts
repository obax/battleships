import { GameError } from './errors'
import type {
  Coord,
  GameConfig,
  Orientation,
  PlacedShip,
  Placement,
  ShipSpec,
} from './types'

export function coordKey({ row, col }: Coord): string {
  return `${row},${col}`
}

/** "B4" style label: letters for rows, 1-based numbers for columns. */
export function formatCoord({ row, col }: Coord): string {
  return `${String.fromCharCode(65 + row)}${col + 1}`
}

export function inBounds({ row, col }: Coord, boardSize: number): boolean {
  return row >= 0 && col >= 0 && row < boardSize && col < boardSize
}

export function shipCells(
  bow: Coord,
  size: number,
  orientation: Orientation,
): Coord[] {
  return Array.from({ length: size }, (_, i) =>
    orientation === 'horizontal'
      ? { row: bow.row, col: bow.col + i }
      : { row: bow.row + i, col: bow.col },
  )
}

export function findSpec(fleet: readonly ShipSpec[], name: string): ShipSpec {
  const spec = fleet.find((s) => s.name === name)
  if (!spec) {
    throw new GameError('fleet_mismatch', `Unknown ship "${name}"`)
  }
  return spec
}

/**
 * Why `placement` cannot be added next to `existing`, or null if it can.
 * Ships may touch, they just can't overlap or leave the board.
 */
export function placementProblem(
  existing: readonly PlacedShip[],
  placement: Placement,
  config: GameConfig,
): string | null {
  const spec = findSpec(config.fleet, placement.ship)
  const cells = shipCells(placement, spec.size, placement.orientation)
  if (!cells.every((c) => inBounds(c, config.boardSize))) {
    return `${spec.name} does not fit on the board there`
  }
  const taken = new Set(existing.flatMap((s) => s.cells.map(coordKey)))
  const clash = cells.find((c) => taken.has(coordKey(c)))
  if (clash) {
    return `${spec.name} would overlap another ship at ${formatCoord(clash)}`
  }
  return null
}

/**
 * Turn a full set of placements into a fleet, or throw a GameError
 * explaining the first thing wrong with it.
 */
export function buildFleet(
  placements: readonly Placement[],
  config: GameConfig,
): PlacedShip[] {
  const expected = config.fleet.map((s) => s.name).sort()
  const given = placements.map((p) => p.ship).sort()
  if (expected.join() !== given.join()) {
    throw new GameError(
      'fleet_mismatch',
      `Expected exactly one of each: ${expected.join(', ')}`,
    )
  }

  const fleet: PlacedShip[] = []
  for (const placement of placements) {
    const problem = placementProblem(fleet, placement, config)
    if (problem) {
      const code = problem.includes('overlap') ? 'overlap' : 'out_of_bounds'
      throw new GameError(code, problem)
    }
    const spec = findSpec(config.fleet, placement.ship)
    fleet.push({
      name: spec.name,
      cells: shipCells(placement, spec.size, placement.orientation),
    })
  }
  return fleet
}

/** A random legal placement for every ship in the fleet. */
export function randomPlacements(
  config: GameConfig,
  random: () => number = Math.random,
): Placement[] {
  const placed: PlacedShip[] = []
  const placements: Placement[] = []
  for (const spec of config.fleet) {
    let attempt = 0
    while (true) {
      const candidate: Placement = {
        ship: spec.name,
        row: Math.floor(random() * config.boardSize),
        col: Math.floor(random() * config.boardSize),
        orientation: random() < 0.5 ? 'horizontal' : 'vertical',
      }
      if (placementProblem(placed, candidate, config) === null) {
        placements.push(candidate)
        placed.push({
          name: spec.name,
          cells: shipCells(candidate, spec.size, candidate.orientation),
        })
        break
      }
      if (++attempt > 1000) {
        throw new Error(`Could not find room for ${spec.name}`)
      }
    }
  }
  return placements
}

export function shipAt(fleet: readonly PlacedShip[], target: Coord) {
  const key = coordKey(target)
  return fleet.find((ship) => ship.cells.some((c) => coordKey(c) === key))
}
