import { parseBar, stepSeconds, type Stage } from './songs'

/** One bubble: when it reaches Pip, on which row, and whether it's a berry. */
export interface ChartNote {
  /** Song time in seconds when it should be popped. */
  t: number
  row: number
  berry: boolean
}

/** Reads a round's chart lines into bubbles, in time order. */
export function buildChart(stage: Stage): ChartNote[] {
  const dt = stepSeconds(stage)
  const [top, bottom] = stage.rows
  const notes: ChartNote[] = []
  stage.chart.forEach((line, bar) => {
    parseBar(line).forEach((tok, step) => {
      if (!tok) return
      const row = Number(tok.note)
      if (!Number.isInteger(row) || row < top || row > bottom)
        throw new Error(`chart row out of range: ${tok.note}`)
      notes.push({ t: (bar * 16 + step) * dt, row, berry: tok.berry })
    })
  })
  return notes
}
