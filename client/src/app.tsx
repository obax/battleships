import { useLocation } from './lib/router'
import { DevPage } from './pages/dev-page'
import { GamePage } from './pages/game-page'
import { JoinPage } from './pages/join-page'
import { LeaderboardPage } from './pages/leaderboard-page'
import { Lobby } from './pages/lobby'

/**
 * Five routes is not enough to justify a router library:
 *   /              start a game
 *   /g/:id         the invite link, for taking a seat
 *   /g/:id?p=…     one player's private view of a game
 *   /leaderboard   everyone who plays with an email
 *   /dev/:id?p=…   several players' views at once, for testing
 */
export function App() {
  const { pathname, params } = useLocation()
  const gameMatch = pathname.match(/^\/g\/([^/]+)$/)
  if (gameMatch) {
    const id = gameMatch[1]
    const token = params.get('p')
    return token ? (
      <GamePage key={id} id={id} token={token} />
    ) : (
      <JoinPage key={id} id={id} />
    )
  }
  const devMatch = pathname.match(/^\/dev\/([^/]+)$/)
  if (devMatch) return <DevPage id={devMatch[1]} tokens={params.getAll('p')} />
  if (pathname === '/leaderboard') return <LeaderboardPage />
  return <Lobby />
}
