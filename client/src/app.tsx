import { useLocation } from './lib/router'
import { DevPage } from './pages/dev-page'
import { GamePage } from './pages/game-page'
import { Lobby } from './pages/lobby'

/**
 * Three routes is not enough to justify a router library:
 *   /            lobby, creates a game
 *   /g/:id?p=…   one player's view of a game
 *   /dev/:id     both players' views side by side
 */
export function App() {
  const { pathname, params } = useLocation()
  const gameMatch = pathname.match(/^\/g\/([^/]+)$/)
  if (gameMatch) {
    return <GamePage id={gameMatch[1]} token={params.get('p') ?? ''} />
  }
  const devMatch = pathname.match(/^\/dev\/([^/]+)$/)
  if (devMatch) {
    return (
      <DevPage
        id={devMatch[1]}
        tokens={[params.get('a') ?? '', params.get('b') ?? '']}
      />
    )
  }
  return <Lobby />
}
