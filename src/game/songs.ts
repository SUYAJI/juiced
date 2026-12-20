// The cartridge's music, written like a tracker: 16 steps to a bar, one
// line of melody per bar, one or two chords per bar, and a drum style per
// bar. Harmony, bass and drums are generated from the chords, the way a
// small sound driver would. All of it is original except the stage 1
// intro, which plays the Westminster quarter chime (1793, public domain),
// the tune most school bells ring.
//
// Melody tokens: a note name (C5, F#5), '.' for a rest. A trailing '*'
// marks a berry bubble, worth double.

export type SongId = 'lunch' | 'recess' | 'clear' | 'fail' | 'dev' | 'pub'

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
  /** Bars [from, to) whose melody notes are bubbles; the rest plays itself. */
  play?: [number, number]
  /** Rows the chart may use, top to bottom. */
  rows?: [number, number]
  loop?: boolean
}

const fill = <T>(n: number, v: T): T[] => Array.from({ length: n }, () => v)

// ---- stage 1 -------------------------------------------------------------

const LUNCH: Song = {
  id: 'lunch',
  title: 'LUNCH BELL',
  bpm: 100,
  lead: [
    // the bell
    'E5 . . . D5 . . . C5 . . . G4 . . .',
    'C5 . . . E5 . . . D5 . . . G4 . . .',
    // A
    'E5 . . . G5 . . . A5 . . . G5 . . .',
    'E5 . . . C5 . . . D5 . . . E5 . . .',
    'F5 . . . A5 . . . C6 . . . A5 . . .',
    'G5 . . . . . . . D5 . . . G5 . . .',
    'E5 . . . G5 . . . A5 . G5 . E5 . . .',
    'C6 . . . A5 . . . G5 . . . E5 . . .',
    'F5 . . . E5 . . . D5 . . . G5 . . .',
    'C5 . . . . . . . . . . . . . . .',
    // B
    'A5 . A5 . C6 . . . A5 . G5 . F5 . . .',
    'E5 . . . G5 . . . C6 . . . . . . .',
    'A5 . A5 . C6 . . . D6 . C6 . A5 . . .',
    'G5 . . . . . . . B5 . . . D6 . . .',
    'C6 . B5 . A5 . . . E5 . . . A5 . . .',
    'G5 . . . E5 . . . D5 . . . E5 . . .',
    'F5 . . . A5 . . . G5 . . . B5 . . .',
    'C6 . . . . . . . G5 . . . . . . .',
    // A, once more
    'E5 . . . G5 . . . A5 . G5 . E5 . . .',
    'C6 . . . A5 . . . G5 . . . E5 . . .',
    'F5 . . . E5 . . . D5 . . . G5 . . .',
    'C5 . . . E5 . . . G5 . . . C6 . . .',
    // the bell again
    'E5 . . . D5 . . . C5 . . . G4 . . .',
    'C5 . . . . . . . . . . . . . . .',
  ],
  chords: [
    'C',
    'G',
    'C',
    'Am',
    'F',
    'G',
    'C',
    'Am',
    'Dm G',
    'C',
    'F',
    'C',
    'F',
    'G',
    'Am',
    'Em',
    'F G',
    'C',
    'C',
    'Am',
    'Dm G',
    'C',
    'C',
    'C',
  ],
  drums: [
    'bell',
    'fill',
    ...fill(7, 'beat' as DrumStyle),
    'fill',
    ...fill(7, 'beat' as DrumStyle),
    'fill',
    'beat',
    'beat',
    'beat',
    'fill',
    'light',
    'end',
  ],
  bass: 'quarters',
  harmony: 'stabs',
  play: [2, 22],
  rows: [1, 3],
}

// ---- stage 2 -------------------------------------------------------------

const A_SECTION = [
  'G5 . G5 . B5 . D6 . . . B5 . D6 . . .',
  'E6* . . . D6 . B5 . G5 . . . E5 . . .',
  'C6 . C6 . E6 . C6 . A5 . . . G5 . . .',
  'F#5 . A5 . D6* . . . A5 . . . F#5 . . .',
  'G5 . B5 . D6 . . . B5 . D6 . E6 . D6 .',
  'B5 . . . G5 . . . E5 . G5 . B5 . . .',
  'C6 . . . B5 . . . A5 . . . D6* . . .',
  'G5 . . . . . . . D6 . B5 . G5 . . .',
]

const RECESS: Song = {
  id: 'recess',
  title: 'RECESS RUSH',
  bpm: 128,
  lead: [
    // the recess bell, ringing
    'G5 B5 G5 B5 G5 B5 G5 B5 G5 B5 G5 B5 G5 B5 G5 B5',
    'D6 . . . . . . . . . . . . . . .',
    ...A_SECTION,
    // B
    'E6 . . E6 . . D6 . C6 . . . A5 . . .',
    'B5 . . . G5 . . . D5 . . . G5 . . .',
    'C6 . . C6 . . B5 . A5 . . . E5 . . .',
    'F#5 . A5 . D6 . . . F#5* . . . A5 . . .',
    'E6 . D6 . C6 . . . E6 . D6 . C6 . . .',
    'D6 . . . B5 . . . F#5 . . . B5 . . .',
    'C6 . . . E6* . . . D6 . . . F#5 . . .',
    'G5 . . . . . . . . . . . G5* . . .',
    // A again, with a new ending
    ...A_SECTION.slice(0, 4),
    'G5 . B5 . D6 . . . B5 . D6 . E6 . D6 .',
    'E6 . . . D6 . . . B5 . . . G5 . . .',
    'C6 . . . A5 . . . D6* . . . F#5 . . .',
    'G5 . . . . . . . . . . . . . . .',
    // run home
    'D6 . B5 . G5 . D5 . G5 . B5 . D6 . G6 .',
    'G6 . . . . . . . . . . . . . . .',
  ],
  chords: [
    'G',
    'D',
    'G',
    'Em',
    'C',
    'D',
    'G',
    'Em',
    'C D',
    'G',
    'C',
    'G',
    'Am',
    'D',
    'C',
    'Bm',
    'C D',
    'G',
    'G',
    'Em',
    'C',
    'D',
    'G',
    'Em',
    'C D',
    'G',
    'G',
    'G',
  ],
  drums: [
    'none',
    'fill',
    ...fill(7, 'drive' as DrumStyle),
    'fill',
    ...fill(7, 'drive' as DrumStyle),
    'fill',
    ...fill(7, 'drive' as DrumStyle),
    'fill',
    'beat',
    'end',
  ],
  bass: 'eighths',
  harmony: 'arp',
  play: [2, 26],
  rows: [0, 3],
}

// ---- jingles -------------------------------------------------------------

const CLEAR: Song = {
  id: 'clear',
  title: 'ROUND CLEAR',
  bpm: 140,
  lead: [
    'C5 E5 G5 C6 . . E6 . . . G6 . . . . .',
    'G6 . . . . . . . . . . . . . . .',
  ],
  chords: ['C', 'C'],
  drums: ['fill', 'end'],
  bass: 'held',
  harmony: 'pad',
}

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

export const SONGS: Record<SongId, Song> = {
  lunch: LUNCH,
  recess: RECESS,
  clear: CLEAR,
  fail: FAIL,
  dev: DEV,
  pub: PUB,
}

/** The two rounds, in order. */
export const STAGES = [LUNCH, RECESS] as const

// ---- recorded tracks --------------------------------------------------------
// The title and menu music are outside recordings (CC0), played from files
// instead of the chip voices. tools/pack_music.py makes the files.

export type TrackId = 'theme' | 'menu'

export interface Track {
  id: TrackId
  title: string
  /** Path from the page, packed by tools/pack_music.py. */
  file: string
  bpm: number
}

export const TRACKS: Record<TrackId, Track> = {
  theme: {
    id: 'theme',
    title: 'PARTY TIME',
    file: 'music/theme.txt',
    bpm: 139.15,
  },
  menu: { id: 'menu', title: 'BUBBLE BREAK', file: 'music/menu.txt', bpm: 150 },
}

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
export const stepSeconds = (song: Song) => 60 / song.bpm / 4

export const songSeconds = (song: Song) =>
  song.lead.length * 16 * stepSeconds(song)
