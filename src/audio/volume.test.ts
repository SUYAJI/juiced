import { describe, expect, it } from 'vitest'
import { DEFAULT_LEVEL, levelToDb, loadVolume } from './volume'

describe('volume', () => {
  it('starts at half, well under the mix level', () => {
    globalThis.localStorage?.clear?.()
    expect(loadVolume()).toEqual({ level: DEFAULT_LEVEL, muted: false })
    expect(DEFAULT_LEVEL).toBe(0.5)
    expect(levelToDb(DEFAULT_LEVEL)).toBeCloseTo(-8.04, 1)
  })

  it('maps the slider to decibels', () => {
    expect(levelToDb(1)).toBe(4)
    expect(levelToDb(0.25)).toBeCloseTo(-20.08, 1)
    expect(levelToDb(0)).toBe(-Infinity)
  })
})
