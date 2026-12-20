import type { ChartNote } from './chart'
import type { Grade, Judgment } from './judge'
import type { SaveData } from './save'

/** Handheld power. The flat test page starts 'on'; the 3D device starts 'off'. */
export type Power = 'off' | 'booting' | 'on'

export type Screen =
  | 'dev' // developer splash
  | 'pub' // publisher splash
  | 'title'
  | 'menu'
  | 'select' // round select
  | 'howto'
  | 'sound' // sound test
  | 'options'
  | 'records'
  | 'stage'
  | 'results'

/** A round in progress. Mutated in place while playing; the renderer reads it every frame. */
export interface Run {
  stage: number
  chart: ChartNote[]
  results: (Judgment | null)[]
  /** performance.now() of each pop or miss, for effects. */
  judgedAt: number[]
  row: number
  fromRow: number
  /** performance.now() when Pip last hopped. */
  hopAt: number
  score: number
  combo: number
  maxCombo: number
  popped: number
  miss: number
  paused: boolean
  pauseCursor: number
  /** Song time when every bubble had been judged. */
  doneAt: number | null
  cleared: boolean | null
}

export interface Result {
  stage: number
  score: number
  popped: number
  miss: number
  maxCombo: number
  accuracy: number
  grade: Grade
  cleared: boolean
  newRecord: boolean
  unlocked: boolean
}

export interface GameState {
  power: Power
  /** performance.now() when the boot sequence began. */
  bootStartedAt: number
  audioReady: boolean

  screen: Screen
  /** performance.now() when this screen appeared. */
  screenAt: number
  /** Highlighted item on the current list. */
  cursor: number
  /** How to Play page. */
  page: number
  /** Sound test: 0 = music row, 1 = sound effect row; numbers are 0-based. */
  soundRow: number
  musicNo: number
  seNo: number
  /** Number of the music playing in the sound test, or null. */
  soundPlaying: number | null
  /** Options: asking before erasing the records. */
  confirmErase: boolean

  save: SaveData
  run: Run | null
  result: Result | null
  /** performance.now() of the last cleared round, for the handheld's celebration. */
  clearedAt: number | null
}
