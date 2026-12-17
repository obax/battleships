/** Small synthesised effects, so there are no audio files to load. */
const MUTE_KEY = 'battleships:muted'

let context: AudioContext | null = null

export function isMuted(): boolean {
  return localStorage.getItem(MUTE_KEY) === 'yes'
}

export function setMuted(muted: boolean) {
  localStorage.setItem(MUTE_KEY, muted ? 'yes' : 'no')
}

interface Note {
  from: number
  to?: number
  at?: number
  length: number
  wave?: OscillatorType
  volume?: number
}

const EFFECTS = {
  miss: [{ from: 520, to: 180, length: 0.25, volume: 0.12 }],
  hit: [
    { from: 180, to: 50, length: 0.35, wave: 'square', volume: 0.12 },
    { from: 880, to: 440, length: 0.12, volume: 0.1 },
  ],
  sunk: [
    { from: 220, to: 40, length: 0.8, wave: 'sawtooth', volume: 0.14 },
    { from: 660, at: 0.15, length: 0.15 },
    { from: 880, at: 0.3, length: 0.3 },
  ],
  turn: [
    { from: 587, length: 0.12 },
    { from: 880, at: 0.12, length: 0.2 },
  ],
  suddenDeath: [
    { from: 110, length: 0.4, wave: 'sawtooth' },
    { from: 110, at: 0.5, length: 0.4, wave: 'sawtooth' },
    { from: 165, at: 1, length: 0.8, wave: 'sawtooth' },
  ],
  finish: [
    { from: 523, length: 0.15 },
    { from: 659, at: 0.15, length: 0.15 },
    { from: 784, at: 0.3, length: 0.15 },
    { from: 1047, at: 0.45, length: 0.5 },
  ],
} satisfies Record<string, Note[]>

export type Effect = keyof typeof EFFECTS

export function play(effect: Effect) {
  if (isMuted() || typeof AudioContext === 'undefined') return
  context ??= new AudioContext()
  // Browsers hold audio until the player has touched the page.
  if (context.state === 'suspended') void context.resume()
  const notes: Note[] = EFFECTS[effect]
  for (const { from, to, at = 0, length, wave, volume = 0.1 } of notes) {
    const start = context.currentTime + at
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = wave ?? 'triangle'
    oscillator.frequency.setValueAtTime(from, start)
    if (to)
      oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
    gain.gain.setValueAtTime(volume, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + length)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + length)
  }
}
