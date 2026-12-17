import type { GameView } from '@battleships/shared/api'
import { useEffect, useRef } from 'react'
import { play } from '../lib/sound'

/**
 * Sound and tab title for changes between views. Remote players look away
 * between turns, so the tab itself says when they are needed.
 */
export function useGameAlerts(view: GameView | null) {
  const previous = useRef<GameView | null>(null)

  useEffect(
    () => () => {
      document.title = 'Battleships'
    },
    [],
  )

  useEffect(() => {
    const before = previous.current
    previous.current = view
    if (!view) return

    const yourTurn = view.turnPlayer === view.you
    document.title = yourTurn ? 'Your turn! Battleships' : 'Battleships'

    if (!before || before.id !== view.id) return
    const shot = view.lastShot?.shot
    const turnBegan = yourTurn && before.turnPlayer !== view.you
    if (view.phase === 'finished' && before.phase !== 'finished') play('finish')
    else if (view.suddenDeath && !before.suddenDeath) play('suddenDeath')
    else if (shot && shot.seq !== before.lastShot?.shot.seq) {
      play(shot.sunk ? 'sunk' : shot.result)
      // Let the shot land before calling the next player.
      if (turnBegan) window.setTimeout(() => play('turn'), 700)
    } else if (turnBegan) play('turn')
  }, [view])
}
