import { GAME } from './constants'
import type { Grade } from './judge'

// Every line of English in the cartridge, in one place. Written the way a
// small American publisher's translation of a 1999 Japanese game might
// read: all capitals, friendly, a little stiff in places.

export const MENU = [
  'GAME START',
  'HOW TO PLAY',
  'SOUND TEST',
  'OPTION',
  'RECORDS',
] as const

export const HOWTO: string[][] = [
  [
    'FRUIT BUBBLES FLOAT',
    'TO PIP ON THE BEAT.',
    '',
    "ON PIP'S ROW, THEY",
    'POP INTO JUICE!',
  ],
  [
    'BUBBLE ON ANOTHER',
    'ROW? HOP THERE WITH',
    'THE + PAD BEFORE',
    'IT REACHES PIP!',
  ],
  [
    'PURPLE BERRY BUBBLES',
    'ARE WORTH DOUBLE!',
    '',
    'FILL UP THE GLASS',
    'TO CLEAR THE ROUND.',
  ],
]

export const GRADE_LINE: Record<Grade, string> = {
  S: 'JUICE MASTER!!',
  A: 'VERY TASTY!',
  B: 'GOOD JUICE!',
  C: 'JUICE IS OK.',
  D: 'TOO WATERY...',
}

export const SE_NAMES = [
  'CURSOR',
  'DECIDE',
  'CANCEL',
  'POP',
  'MISS',
  'BUZZER',
  'PAUSE',
  'PUFF',
]

export const COPYRIGHT = [
  `(C)${GAME.developerYear} ${GAME.developer}`,
  `(C)${GAME.publisherYear} ${GAME.publisher}`,
]
