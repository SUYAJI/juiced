import type { ChartNote } from './chart'
import { LATE_WINDOW } from './constants'

export type Judgment = 'pop' | 'miss'
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'

/** Share of bubbles needed to clear a round. */
export const CLEAR_AT = 0.6

/**
 * Bubbles settled at song time `t` with Pip on `row`. A bubble that has
 * reached Pip pops if he's on its row. One on another row is missed once
 * it's more than LATE_WINDOW past him; until then he can still hop in.
 */
export function settle(
  chart: ChartNote[],
  results: (Judgment | null)[],
  t: number,
  row: number,
): { pops: number[]; misses: number[] } {
  const pops: number[] = []
  const misses: number[] = []
  for (let i = 0; i < chart.length; i++) {
    const n = chart[i]
    if (n.t > t) break
    if (results[i] !== null) continue
    if (n.row === row) pops.push(i)
    else if (t - n.t > LATE_WINDOW) misses.push(i)
  }
  return { pops, misses }
}

/** Points for a pop: berries are worth double, plus a little for every ten in a row. */
export function points(berry: boolean, combo: number): number {
  return (berry ? 200 : 100) + Math.floor(combo / 10) * 10
}

export function accuracy(popped: number, total: number): number {
  return total === 0 ? 0 : popped / total
}

export function gradeFor(acc: number): Grade {
  if (acc >= 0.95) return 'S'
  if (acc >= 0.85) return 'A'
  if (acc >= 0.72) return 'B'
  if (acc >= CLEAR_AT) return 'C'
  return 'D'
}
