/** Whether playing needs no excuse: lunchtime, or not a working day. */
export function isBreakTime(now: Date): boolean {
  const weekend = now.getDay() === 0 || now.getDay() === 6
  return weekend || (now.getHours() >= 12 && now.getHours() < 14)
}

/** The start screen's raised eyebrow, read from the player's own clock. */
export function lunchVerdict(now: Date): string {
  const time = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return isBreakTime(now)
    ? `It's ${time}. Objection overruled, you're on a break.`
    : `It's ${time}. Is it time for a lunch break yet?`
}
