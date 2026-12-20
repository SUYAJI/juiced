// Colors. The boot screen and Pip keep the handheld's original plum and
// cream; the cartridge adds a small set of candy colors, the way a Game Boy
// Color game picks a handful of 4-color palettes and reuses them.

export const PAL = {
  bg: '#221a3a',
  bgDeep: '#1a1430',
  grid: '#33295a',
  gridBright: '#473a73',
  ink: '#f4ead3',
  inkDim: '#8c80b4',
  inkFaint: '#574a80',
  lane: ['#f2c14e', '#9fd65a', '#5fc9d9', '#ef7aa8'],
  orange: '#f28c38',
  orangeDark: '#b85f1e',
  berry: '#b26bff',
  berryDark: '#6a3aa8',
  lime: '#8fd14f',
  limeDark: '#4f8a2a',
  leaf: '#4caf6a',
  white: '#fff8e8',
  eye: '#2a1f44',
  drop: '#fff1cf',
  dropDark: '#d9c39a',
} as const

export const C = {
  black: '#0b0a14',
  night: '#1b1640',
  plum: '#2a1f55',
  plumLight: '#3a2d70',
  cream: '#fff4d6',
  creamDark: '#e8d6a8',
  ink: '#2a1f44',
  dim: '#8c80b4',
  pink: '#ff6fae',
  yellow: '#ffd23f',
  cyan: '#5fd3f3',
  green: '#8fd14f',
  orange: '#ff9a3c',
  purple: '#9b6bff',
  red: '#e8402f',
  sky: '#7fd0f5',
  skyLight: '#bfe9fb',
  gray: '#7a7296',
} as const

export interface StagePalette {
  brick: string
  light: string
  dark: string
  juice: string
  juiceLight: string
}

export const STAGE_PAL: StagePalette[] = [
  {
    brick: '#f0883e',
    light: '#ffc36b',
    dark: '#a3471c',
    juice: '#ffa53a',
    juiceLight: '#ffd27a',
  },
  {
    brick: '#e8579a',
    light: '#ffa3cc',
    dark: '#8e2a5b',
    juice: '#b26bff',
    juiceLight: '#dcb6ff',
  },
]
