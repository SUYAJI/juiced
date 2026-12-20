// The cartridge's music. The title, menu, round and round-clear music are
// recordings by Juhani Junkala (CC0), played from packed files. The short
// stings (the two logo screens and the "too bad" one) are played by the
// chip voices from the tracker-style lines below: 16 steps to a bar, a
// note name (C5, F#5) or '.' for a rest.

export type SongId = 'fail' | 'dev' | 'pub'

export type DrumStyle =
  'none' | 'bell' | 'light' | 'beat' | 'drive' | 'fill' | 'end'
export type BassStyle = 'quarters' | 'eighths' | 'held'
export type HarmonyStyle = 'stabs' | 'arp' | 'pad'

export interface Song {
  id: SongId
  title: string
  bpm: number
  lead: string[]
  /** One chord per bar, or two separated by a space. */
  chords: string[]
  drums: DrumStyle[]
  bass: BassStyle
  harmony: HarmonyStyle
}

// ---- stings ---------------------------------------------------------------

const FAIL: Song = {
  id: 'fail',
  title: 'TOO BAD',
  bpm: 96,
  lead: [
    'E5 . . . D5 . . . C5 . . . . . . .',
    'G4 . . . . . . . . . . . . . . .',
  ],
  chords: ['Am', 'G'],
  drums: ['none', 'end'],
  bass: 'held',
  harmony: 'pad',
}

const DEV: Song = {
  id: 'dev',
  title: 'TSUBU',
  bpm: 150,
  lead: ['C6 E6 G6 . C7 . . . . . . . . . . .'],
  chords: ['C'],
  drums: ['none'],
  bass: 'held',
  harmony: 'pad',
}

const PUB: Song = {
  id: 'pub',
  title: 'PICNIC',
  bpm: 132,
  lead: ['G4 . C5 . E5 . G5 . . . . . . . . .'],
  chords: ['C'],
  drums: ['end'],
  bass: 'held',
  harmony: 'pad',
}

export const SONGS: Record<SongId, Song> = { fail: FAIL, dev: DEV, pub: PUB }

// ---- recorded tracks --------------------------------------------------------
// From Juhani Junkala's "5 Chiptunes (Action)" and "4 Chiptunes (Adventure)"
// (CC0, opengameart.org). tools/pack_music.py makes the files.

export type TrackId = 'theme' | 'menu' | 'lunch' | 'recess' | 'clear'

export interface Track {
  id: TrackId
  title: string
  /** Path from the page, packed by tools/pack_music.py. */
  file: string
  bpm: number
}

const track = (id: TrackId, title: string, bpm: number): Track => ({
  id,
  title,
  file: `music/${id}.txt`,
  bpm,
})

export const TRACKS: Record<TrackId, Track> = {
  theme: track('theme', 'PARTY TIME', 172),
  menu: track('menu', 'BUBBLE BREAK', 180),
  lunch: track('lunch', 'LUNCH BELL', 140),
  recess: track('recess', 'RECESS RUSH', 154),
  clear: track('clear', 'ROUND CLEAR', 170),
}

// ---- the two rounds ---------------------------------------------------------
// A round is one play of its track with bubbles on the beat. Each chart
// line is a bar of 16 steps: a row number where a bubble arrives, '.' for
// nothing, and a trailing '*' for a berry bubble, worth double.

export interface Stage {
  track: TrackId
  title: string
  bpm: number
  /** Rows the chart uses, top to bottom. */
  rows: [number, number]
  chart: string[]
}

const LUNCH: Stage = {
  track: 'lunch',
  title: TRACKS.lunch.title,
  bpm: TRACKS.lunch.bpm,
  rows: [1, 3],
  chart: [
    '. . . . . . . . . . . . . . . .',
    '. . . . . . . . . . . . . . . .',
    '2 . . . . . . . 1 . . . 2 . . .',
    '1 . . . 2 . . . 1 . . . . . . .',
    '2 . . . . . . . 1 . . . . . . .',
    '2 . . . 2 . . . 2 . . . . . . .',
    '2 . . . . . . . 1 . . . 2 . . .',
    '1 . . . 1 . . . 2 . . . . . . .',
    '3 . . . . . . . 3 . . . . . . .',
    '3 . . . 3 . . . 2 . . . . . . .',
    '3 . . . . . . . 3 . . . 3 . . .',
    '3 . . . 2 . . . 2 . . . . . . .',
    '2 . . . . . . . 3 . . . . . . .',
    '2 . . . 2 . . . 2 . . . . . . .',
    '2 . . . . . . . 3 . . . 2 . . .',
    '1 . . . 2 . . . 2 . . . . . . .',
    '2 . . . . . . . 3 . . . . . . .',
    '2 . . . 2 . . . 3 . . . . . . .',
    '2 . . . . . . . 3 . . . 2 . . .',
    '1 . . . 1 . . . 1 . . . . . . .',
    '2 . . . . . . . 3 . . . . . . .',
    '3 . . . 3 . . . 2 . . . . . . .',
    '3 . . . . . . . 3 . . . 3 . . .',
    '3 . . . . . . . . . . . . . . .',
  ],
}

const RECESS: Stage = {
  track: 'recess',
  title: TRACKS.recess.title,
  bpm: TRACKS.recess.bpm,
  rows: [0, 3],
  chart: [
    '. . . . . . . . . . . . . . . .',
    '. . . . . . . . . . . . . . . .',
    '1 . . . 1 . . . 1 . . . 1 . . .',
    '2 . . . 2 . . . 3 . . . . . . .',
    '2 . . . 2 . . . 1 . . . 1 . . .',
    '1* . . . 1 . . . 0 . . . 0 . . .',
    '1 . . . 1 . . . 1 . . . 1 . . .',
    '2 . . . 2 . . . 3 . . . . . . .',
    '2 . . . 2 . . . 1 . . . 1 . . .',
    '1* . . . 1 . . . 0 . . . 0 . . .',
    '0 . . . 1 . . . 2 . . . 1 . . .',
    '2 . . . 2 . . . 3 . . . . . . .',
    '2 . . . 2 . . . 3 . . . 3 . . .',
    '3* . . . 3 . . . 2 . . . 2 . . .',
    '2 . . . 3 . . . 2 . . . 1 . . .',
    '2 . . . 2 . . . 2 . . . . . . .',
    '1 . . . 1 . . . 2 . . . 2 . . .',
    '2* . . . 2 . . . 1 . . . 1 . . .',
    '1 . . . 2 . . . 1 . . . 2 . . .',
    '2 . . . 2 . . . 1 . . . . . . .',
    '2 . . . 2 . . . 3 . . . 3 . . .',
    '3* . . . 3 . . . 2 . . . 2 . . .',
    '3 . . . 3 . . . 3 . . . 2 . . .',
    '2 . . . 2 . . . 1 . . . . . . .',
    '2 . . . 2 . . . 3 . . . 3 . . .',
    '3* . . . 3 . . . 2 . . . 2 . . .',
    '1 . . . 1 . . . 2 . . . 1 . . .',
    '1 . . . 1 . . . 1 . . . . . . .',
    '2 . . . 2 . . . 3 . . . 3 . . .',
    '3* . . . 3 . . . 2 . . . 2 . . .',
    '2 . . . 2 . . . 3 . . . 2 . . .',
    '3 . . . 3 . . . 2 . . . . . . .',
    '2 . . . 2 . . . 1 . . . 1 . . .',
    '1* . . . 1 . . . 2 . . . 2 . . .',
    '2 . . . 2 . . . 3 . . . 2 . . .',
    '1 . . . . . . . . . . . . . . .',
  ],
}

/** The two rounds, in order. */
export const STAGES = [LUNCH, RECESS] as const

export type MusicId = SongId | TrackId

export const isTrack = (id: MusicId): id is TrackId => id in TRACKS

export function musicTitle(id: MusicId): string {
  return isTrack(id) ? TRACKS[id].title : SONGS[id].title
}

/** What the sound test lists, by number. */
export const MUSIC_LIST: MusicId[] = [
  'theme',
  'menu',
  'lunch',
  'recess',
  'clear',
  'fail',
]

// ---- note helpers ----------------------------------------------------------

const NAMES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

export function midi(note: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(note)
  if (!m) throw new Error(`bad note ${note}`)
  const pc = NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  return pc + (Number(m[3]) + 1) * 12
}

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function noteName(m: number): string {
  return `${SHARPS[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`
}

export interface Token {
  note: string
  berry: boolean
}

/** One bar of melody as 16 steps (null for rests). */
export function parseBar(bar: string): (Token | null)[] {
  const steps = bar.trim().split(/\s+/)
  if (steps.length !== 16) throw new Error(`bar needs 16 steps: ${bar}`)
  return steps.map((s) => {
    if (s === '.') return null
    const berry = s.endsWith('*')
    return { note: berry ? s.slice(0, -1) : s, berry }
  })
}

/** Root (as a MIDI note in octave 3) and the chord's tones above it. */
export function chordTones(name: string): { root: number; tones: number[] } {
  const m = /^([A-G])(#|b)?(m)?$/.exec(name)
  if (!m) throw new Error(`bad chord ${name}`)
  const root = midi(`${m[1]}${m[2] ?? ''}3`)
  const third = m[3] ? 3 : 4
  return { root, tones: [0, third, 7] }
}

/** Seconds per 16th-note step. */
export const stepSeconds = (song: { bpm: number }) => 60 / song.bpm / 4

/** How long a round's track runs. */
export const stageSeconds = (stage: Stage) =>
  stage.chart.length * 16 * stepSeconds(stage)
