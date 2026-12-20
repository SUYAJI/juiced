import { C, PAL, type StagePalette } from './palette'

/** A sprite is rows of characters; `.` is transparent, others index a map. */
export interface Sprite {
  rows: string[]
  colors: Record<string, string>
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  override?: Record<string, string>,
): void {
  const colors = override ? { ...sprite.colors, ...override } : sprite.colors
  for (let r = 0; r < sprite.rows.length; r++) {
    const row = sprite.rows[r]
    for (let c = 0; c < row.length; c++) {
      const ch = row[c]
      if (ch === '.') continue
      const color = colors[ch]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x + c, y + r, 1, 1)
    }
  }
}

// ---- Pip, the juice drop (7 x 9) -----------------------------------------

const PIP_COLORS = { b: PAL.drop, d: PAL.dropDark, e: PAL.eye, h: PAL.white }

export const DROP: Sprite = {
  rows: [
    '...b...',
    '..bbb..',
    '..bbb..',
    '.bbbbb.',
    '.bhbbb.',
    'bbbbbbb',
    'beebebb',
    'bbbbbbb',
    '.ddddd.',
  ],
  colors: PIP_COLORS,
}

/** Squashed on landing (9 x 6). */
export const DROP_SQUASH: Sprite = {
  rows: [
    '..bbbbb..',
    '.bhbbbbb.',
    'bbbbbbbbb',
    'bbeebebbb',
    'bbbbbbbbb',
    '.ddddddd.',
  ],
  colors: PIP_COLORS,
}

/** Happy, after a pop (7 x 9). */
export const DROP_HAPPY: Sprite = {
  rows: [
    '...b...',
    '..bbb..',
    '..bbb..',
    '.bbbbb.',
    '.bhbbb.',
    'bbbbbbb',
    'bebbbeb',
    'bbebebb',
    '.ddddd.',
  ],
  colors: PIP_COLORS,
}

/** Glum, after a miss (7 x 9). */
export const DROP_SAD: Sprite = {
  rows: [
    '...b...',
    '..bbb..',
    '..bbb..',
    '.bbbbb.',
    '.bhbbb.',
    'bbbbbbb',
    'beebeeb',
    'bbbbbbb',
    '.ddedd.',
  ],
  colors: PIP_COLORS,
}

// ---- Fruit (7 x 7) ---------------------------------------------------------

export type Fruit = 'cherry' | 'orange' | 'lime' | 'peach' | 'berry'

export const FRUIT: Record<Fruit, Sprite> = {
  cherry: {
    rows: [
      '...ll..',
      '..l..l.',
      '.l...l.',
      'rrr.rrr',
      'rhr.rhr',
      'rrr.rrr',
      '.d...d.',
    ],
    colors: { r: C.red, h: PAL.white, d: '#9c1f1a', l: PAL.leaf },
  },
  orange: {
    rows: [
      '...l...',
      '..ll...',
      '.ooooo.',
      'ohooooo',
      'ooooooo',
      'ooooooo',
      '.ddddd.',
    ],
    colors: { o: PAL.orange, d: PAL.orangeDark, l: PAL.leaf, h: PAL.white },
  },
  lime: {
    rows: [
      '..ggg..',
      '.ggggg.',
      'ghggggg',
      'ggggggg',
      'ggggggg',
      '.gdddg.',
      '..ddd..',
    ],
    colors: { g: PAL.lime, d: PAL.limeDark, h: PAL.white },
  },
  peach: {
    rows: [
      '...ll..',
      '.ppppp.',
      'phpppqp',
      'ppppqpp',
      'pppppqp',
      '.ppppp.',
      '..ddd..',
    ],
    colors: {
      p: '#ffb07c',
      q: '#ff8a65',
      d: '#e0704a',
      h: '#fff1e0',
      l: PAL.leaf,
    },
  },
  berry: {
    rows: [
      '...l...',
      '..b.b..',
      '.bbbbb.',
      'bhbbbbb',
      '.bbbbb.',
      '..bdb..',
      '...d...',
    ],
    colors: { b: PAL.berry, d: PAL.berryDark, l: PAL.leaf, h: PAL.white },
  },
}

/** Which fruit floats on which row, top to bottom. */
export const ROW_FRUIT: Fruit[] = ['cherry', 'orange', 'lime', 'peach']

// ---- bubbles -------------------------------------------------------------

/** Outline of a 13 x 13 bubble, computed once. */
const RING: [number, number][] = []
const SHINE: [number, number][] = []
for (let y = 0; y < 13; y++)
  for (let x = 0; x < 13; x++) {
    const d = Math.hypot(x - 6, y - 6)
    if (d > 5.3 && d <= 6.4) RING.push([x, y])
    else if (d > 3.6 && d <= 4.4 && x < 6 && y < 6 && x + y < 8)
      SHINE.push([x, y])
  }

export function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fruit: Fruit,
  ring: string,
): void {
  ctx.fillStyle = ring
  for (const [dx, dy] of RING) ctx.fillRect(x + dx, y + dy, 1, 1)
  ctx.fillStyle = PAL.white
  for (const [dx, dy] of SHINE) ctx.fillRect(x + dx, y + dy, 1, 1)
  drawSprite(ctx, FRUIT[fruit], x + 3, y + 3)
}

// ---- bricks --------------------------------------------------------------

/** One 8 x 8 block with a bevel, like an arcade stage's walls. */
export function drawBrick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  p: StagePalette,
): void {
  ctx.fillStyle = p.brick
  ctx.fillRect(x, y, 8, 8)
  ctx.fillStyle = p.light
  ctx.fillRect(x, y, 7, 1)
  ctx.fillRect(x, y, 1, 7)
  ctx.fillStyle = p.dark
  ctx.fillRect(x + 7, y, 1, 8)
  ctx.fillRect(x, y + 7, 8, 1)
  ctx.fillRect(x + 3, y + 3, 2, 2)
}
