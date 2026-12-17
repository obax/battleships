import { placementProblem, shipCells } from '@battleships/shared/board'
import type {
  Coord,
  GameConfig,
  PlacedShip,
  Placement,
  ShipName,
} from '@battleships/shared/types'

function sizeOf(config: GameConfig, ship: ShipName): number {
  return config.fleet.find((s) => s.name === ship)?.size ?? 0
}

export function toShips(
  placements: readonly Placement[],
  config: GameConfig,
): PlacedShip[] {
  return placements.map((p) => ({
    name: p.ship,
    cells: shipCells(p, sizeOf(config, p.ship), p.orientation),
  }))
}

/** Put one ship somewhere new, or return null if another ship is in the way. */
function settle(
  placements: readonly Placement[],
  moved: Placement,
  config: GameConfig,
): Placement[] | null {
  // Slide back from the edge rather than refusing a tap near it.
  const last = config.boardSize - sizeOf(config, moved.ship)
  const placement =
    moved.orientation === 'horizontal'
      ? { ...moved, col: Math.min(moved.col, last) }
      : { ...moved, row: Math.min(moved.row, last) }
  const others = placements.filter((p) => p.ship !== moved.ship)
  if (placementProblem(toShips(others, config), placement, config)) return null
  return placements.map((p) => (p.ship === moved.ship ? placement : p))
}

export function moveShip(
  placements: readonly Placement[],
  ship: ShipName,
  to: Coord,
  config: GameConfig,
): Placement[] | null {
  const current = placements.find((p) => p.ship === ship)
  return current ? settle(placements, { ...current, ...to }, config) : null
}

export function rotateShip(
  placements: readonly Placement[],
  ship: ShipName,
  config: GameConfig,
): Placement[] | null {
  const current = placements.find((p) => p.ship === ship)
  if (!current) return null
  const orientation =
    current.orientation === 'horizontal' ? 'vertical' : 'horizontal'
  return settle(placements, { ...current, orientation }, config)
}
