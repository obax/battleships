import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Board } from './board'

describe('Board', () => {
  it('labels every cell and reports clicks as coordinates', () => {
    const onCellClick = vi.fn()
    render(
      <Board
        size={3}
        title="Target"
        cell={() => ({ kind: 'water' })}
        onCellClick={onCellClick}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'B3' }))
    expect(onCellClick).toHaveBeenCalledWith({ row: 1, col: 2 })
    expect(screen.getAllByRole('button')).toHaveLength(9)
  })

  it('ignores clicks while disabled', () => {
    const onCellClick = vi.fn()
    render(
      <Board
        size={2}
        title="Target"
        cell={() => ({ kind: 'water' })}
        onCellClick={onCellClick}
        disabled
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'A1' }))
    expect(onCellClick).not.toHaveBeenCalled()
  })
})
