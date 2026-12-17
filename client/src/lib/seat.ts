/**
 * Remembers which seat this browser holds in each game, so reopening the
 * shared invite link can offer the way back in instead of a second seat.
 */
const key = (gameId: string) => `battleships:seat:${gameId}`
const NAME_KEY = 'battleships:name'

export function rememberSeat(gameId: string, path: string) {
  localStorage.setItem(key(gameId), path)
}

export function recallSeat(gameId: string): string | null {
  return localStorage.getItem(key(gameId))
}

/** Forgets a seat that no longer exists, unless a newer one replaced it. */
export function forgetSeat(gameId: string, token: string) {
  if (recallSeat(gameId)?.endsWith(`?p=${token}`)) {
    localStorage.removeItem(key(gameId))
  }
}

export function rememberName(name: string) {
  localStorage.setItem(NAME_KEY, name)
}

export function recallName(): string {
  return localStorage.getItem(NAME_KEY) ?? ''
}
