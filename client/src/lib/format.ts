export function percent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`
}

export function duration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes === 0 ? `${seconds}s` : `${minutes}m ${seconds}s`
}

export function playerName(index: 0 | 1): string {
  return `Player ${index + 1}`
}
