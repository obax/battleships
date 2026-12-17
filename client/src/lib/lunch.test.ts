import { describe, expect, it } from 'vitest'
import { isBreakTime } from './lunch'

describe('isBreakTime', () => {
  // 17 December 2026 is a Thursday; the 19th is a Saturday.
  it.each([
    [17, 11, 59, false],
    [17, 12, 0, true],
    [17, 13, 59, true],
    [17, 14, 0, false],
    [19, 9, 0, true],
  ])('on the %ith at %i:%i is %s', (day, hour, minute, expected) => {
    expect(isBreakTime(new Date(2026, 11, day, hour, minute))).toBe(expected)
  })
})
