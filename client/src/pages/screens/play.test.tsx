import type { GameView, PublicPlayer } from '@battleships/shared/api'
import { GAME_MODES } from '@battleships/shared/types'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Act } from '../../hooks/use-game'
import type { SeatApi } from '../../lib/api'
import { PlayScreen } from './play'

const api = { fire: vi.fn(), skip: vi.fn(), back: vi.fn() }
const act: Act = async (action) => {
  await action(api as unknown as SeatApi)
}

function player(index: number, over: Partial<PublicPlayer> = {}): PublicPlayer {
  return {
    index,
    name: `P${index}`,
    host: index === 0,
    ready: true,
    out: false,
    incoming: [],
    sunk: [],
    shipsLeft: 3,
    wins: 0,
    ...over,
  }
}

function view(over: Partial<GameView> = {}): GameView {
  return {
    id: 'g',
    gameNumber: 1,
    phase: 'playing',
    config: GAME_MODES.quick,
    you: 0,
    yourFleet: [],
    players: [player(0), player(1), player(2)],
    turnPlayer: 0,
    shotsLeft: 1,
    suddenDeath: false,
    skipInMs: 30_000,
    lastShot: null,
    backing: null,
    standings: null,
    turns: 0,
    durationMs: 0,
    nextGameId: null,
    ...over,
  }
}

const show = (v: GameView) =>
  render(<PlayScreen view={v} busy={false} act={act} />)
const square = (name: string) => screen.getByRole('button', { name })
const fireButton = () => screen.queryByRole('button', { name: /^Fire at/ })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('firing', () => {
  it('sends nothing until an aimed shot is confirmed', () => {
    show(view())
    fireEvent.click(screen.getByRole('button', { name: /^P2/ }))
    fireEvent.click(square('C4'))
    expect(api.fire).not.toHaveBeenCalled()
    fireEvent.click(fireButton() as HTMLElement)
    expect(api.fire).toHaveBeenCalledWith({ target: 2, row: 2, col: 3 })
  })

  it('drops the aim when the target changes', () => {
    show(view())
    fireEvent.click(square('C4'))
    fireEvent.click(screen.getByRole('button', { name: /^P2/ }))
    expect(fireButton()).toBeNull()
  })

  it('never carries an aim over to another rival', () => {
    const { rerender } = show(view())
    const update = (v: GameView) =>
      rerender(<PlayScreen view={v} busy={false} act={act} />)
    fireEvent.click(square('C4'))
    // Skipped, and the rival is knocked out before the next turn.
    const players = [player(0), player(1, { out: true }), player(2)]
    update(view({ turnPlayer: 2, players }))
    update(view({ players }))
    expect(fireButton()).toBeNull()
  })

  it('locks the board when it is someone else’s turn', () => {
    show(view({ turnPlayer: 1 }))
    expect(square('A1')).toBeDisabled()
  })
})

describe('an idle player', () => {
  it('can be skipped only once the wait is over', () => {
    const { rerender } = show(view({ turnPlayer: 1, skipInMs: 1 }))
    expect(screen.queryByRole('button', { name: /^Skip/ })).toBeNull()
    rerender(
      <PlayScreen
        view={view({ turnPlayer: 1, skipInMs: 0 })}
        busy={false}
        act={act}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Skip/ }))
    expect(api.skip).toHaveBeenCalled()
  })
})

describe('a knocked-out player', () => {
  it('can back any survivor, and only survivors', () => {
    show(
      view({
        players: [
          player(0, { out: true }),
          player(1, { out: true }),
          player(2),
          player(3),
        ],
        turnPlayer: 2,
        backing: { pick: null, canPick: true, points: 0 },
      }),
    )
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    fireEvent.click(screen.getByRole('radio', { name: /^P3/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Back/ }))
    expect(api.back).toHaveBeenCalledWith(3)
  })
})
