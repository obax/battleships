/**
 * Remembers which seat this browser holds in each game, so reopening the
 * shared invite link can offer the way back in instead of a second seat.
 */
const key = (gameId: string) => `battleships:seat:${gameId}`
const NAME_KEY = 'battleships:name'
const EMAIL_KEY = 'battleships:email'
const RANKED_KEY = 'battleships:ranked-token'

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

/** Prefills the email next time; clearing the field forgets it. */
export function rememberEmail(email: string, token: string) {
  if (email) {
    localStorage.setItem(EMAIL_KEY, email)
    localStorage.setItem(RANKED_KEY, token)
  } else {
    localStorage.removeItem(EMAIL_KEY)
    localStorage.removeItem(RANKED_KEY)
  }
}

export function recallEmail(): string {
  return localStorage.getItem(EMAIL_KEY) ?? ''
}

/** A seat this browser played with an email, to find its leaderboard entry. */
export function recallRankedToken(): string | null {
  return localStorage.getItem(RANKED_KEY)
}
