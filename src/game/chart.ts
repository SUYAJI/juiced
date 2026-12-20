import { midi, parseBar, stepSeconds, type Song } from './songs'

/** One bubble: when it reaches Pip, on which row, and what it plays. */
export interface ChartNote {
  /** Song time in seconds when it should be popped. */
  t: number
  row: number
  note: string
  berry: boolean
}

/**
 * Turns a stage's melody into bubbles. Rows follow the tune: a higher note
 * than the last one comes in one row up, a lower one a row down, the same
 * note on the same row, so every bubble is one press (A on your row, or a
 * hop up or down into it). After a pause of two beats or more the tune
 * starts again from where its pitch sits in the song's range. Berry
 * bubbles stay on the row you're on and take B.
 */
export function buildChart(song: Song): ChartNote[] {
  if (!song.play || !song.rows) return []
  const [from, to] = song.play
  const [top, bottom] = song.rows
  const dt = stepSeconds(song)
  const beat = dt * 4

  const pitches: number[] = []
  for (let b = from; b < to; b++)
    for (const tok of parseBar(song.lead[b]))
      if (tok) pitches.push(midi(tok.note))
  const lo = Math.min(...pitches)
  const hi = Math.max(...pitches)
  const band = (m: number) => {
    const k = hi === lo ? 0.5 : (m - lo) / (hi - lo)
    return Math.round(bottom - k * (bottom - top))
  }

  const notes: ChartNote[] = []
  let prev: { m: number; row: number; t: number } | null = null
  for (let b = from; b < to; b++) {
    parseBar(song.lead[b]).forEach((tok, s) => {
      if (!tok) return
      const t = (b * 16 + s) * dt
      const m = midi(tok.note)
      let row: number
      if (!prev || t - prev.t >= 2 * beat - 1e-6) row = band(m)
      else if (tok.berry || m === prev.m) row = prev.row
      else
        row = Math.min(bottom, Math.max(top, prev.row + (m > prev.m ? -1 : 1)))
      notes.push({ t, row, note: tok.note, berry: tok.berry })
      prev = { m, row, t }
    })
  }
  return notes
}
