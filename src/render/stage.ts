import { SCREEN_H, SCREEN_W } from '../game/constants'
import { STAGES, stepSeconds } from '../game/songs'
import { GRADE_LINE } from '../game/text'
import type { GameState, Run } from '../game/types'
import {
  blink,
  checker,
  cursorPip,
  fadeIn,
  fill,
  pad,
  panel,
  rect,
  row7,
  type Ctx,
} from './draw'
import {
  drawText,
  drawTextCentered,
  drawTextScaled,
  draw7,
  draw7Centered,
  draw7Outlined,
  width7,
} from './font'
import { C, STAGE_PAL } from './palette'
import {
  DROP,
  DROP_HAPPY,
  DROP_SAD,
  DROP_SQUASH,
  ROW_FRUIT,
  drawBrick,
  drawBubble,
  drawSprite,
} from './sprites'

const W = SCREEN_W
const H = SCREEN_H

/** Where Pip stands, and where bubbles come out of the wall. */
const PIP_X = 20
const HIT_X = 17 // a bubble's left edge when it touches Pip
const SPAWN_X = 141
/** Seconds a bubble takes from its pipe to Pip, per round. */
const TRAVEL = [1.4, 1.2]
const HOP_MS = 90

/** Top of the platform for a row, spread evenly over the stage. */
function rowTop(stage: number, r: number): number {
  const [top, bottom] = STAGES[stage].rows!
  const spacing = bottom - top + 1 === 4 ? 24 : 30
  return 112 - (bottom - r) * spacing
}

function bubbleX(stage: number, noteT: number, t: number): number {
  return HIT_X + (noteT - t) * ((SPAWN_X - HIT_X) / TRAVEL[stage])
}

const PIPE = {
  body: '#5fd3f3',
  light: '#d4f4ff',
  shade: '#2f86a8',
  edge: '#123a52',
}

/** A pipe mouth facing left, centered on a row's bubble lane. */
function drawPipe(ctx: Ctx, rowY: number): void {
  const y = rowY - 15
  rect(ctx, 141, y + 1, 11, 12, PIPE.edge)
  rect(ctx, 141, y + 2, 11, 10, PIPE.body)
  rect(ctx, 141, y + 3, 11, 2, PIPE.light)
  rect(ctx, 141, y + 9, 11, 2, PIPE.shade)
  rect(ctx, 136, y - 1, 6, 16, PIPE.edge)
  rect(ctx, 137, y, 4, 14, PIPE.body)
  rect(ctx, 137, y, 1, 14, PIPE.light)
  rect(ctx, 140, y, 1, 14, PIPE.shade)
}

/** 3x5 text with a dark one-pixel outline, readable over anything. */
function textOutlined(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    drawText(ctx, text, x + dx, y + dy, C.black)
  drawText(ctx, text, x, y, color)
}

export function drawStage(
  ctx: Ctx,
  s: GameState,
  run: Run,
  t: number,
  now: number,
): void {
  const p = STAGE_PAL[run.stage]
  const song = STAGES[run.stage]
  const [top, bottom] = song.rows!
  fill(ctx, C.black)

  // walls, floor and the platforms Pip hops between
  for (let x = 0; x < W; x += 8) {
    drawBrick(ctx, x, 8, p)
    drawBrick(ctx, x, 136, p)
  }
  for (let y = 16; y < 136; y += 8) drawBrick(ctx, 0, y, p)
  for (let r = top; r <= bottom; r++) {
    const y = rowTop(run.stage, r)
    for (let x = 8; x < 40; x += 8) drawBrick(ctx, x, y, p)
  }

  // the juice tube, filling as you pop
  const total = run.chart.length
  const juice = total ? run.popped / total : 0
  rect(ctx, 152, 16, 8, 120, '#05040a')
  rect(ctx, 153, 17, 6, 118, '#141026')
  const jh = Math.round(juice * 116)
  rect(ctx, 154, 134 - jh, 4, jh, p.juice)
  if (jh > 0) rect(ctx, 154, 134 - jh, 4, 1, p.juiceLight)
  for (let i = 0; i < 3; i++) {
    const by = 134 - ((now / 30 + i * 37) % Math.max(1, jh))
    if (jh > 6) rect(ctx, 155 + (i % 2), Math.round(by), 1, 1, p.juiceLight)
  }
  rect(ctx, 152, 17, 1, 118, C.dim)
  rect(ctx, 159, 17, 1, 118, C.dim)

  // bubbles
  const travel = TRAVEL[run.stage]
  for (let i = 0; i < run.chart.length; i++) {
    const n = run.chart[i]
    if (n.t - t > travel + 0.05) break
    const res = run.results[i]
    const x = Math.round(bubbleX(run.stage, n.t, t))
    const y =
      rowTop(run.stage, n.row) - 14 + Math.round(Math.sin(n.t * 7 + now / 220))
    const fruit = n.berry ? 'berry' : ROW_FRUIT[n.row]
    if (res === null) {
      if (x <= SPAWN_X)
        drawBubble(ctx, x, y, fruit, n.berry ? C.purple : C.cyan)
    } else if (res === 'miss') {
      if (x > 8) drawBubble(ctx, x, y, fruit, C.gray)
      else if (now - run.judgedAt[i] < 1500 && x > -6) {
        // bursts against the wall
        ctx.fillStyle = C.gray
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2
          ctx.fillRect(
            10 + Math.round(Math.cos(a) * 5),
            y + 6 + Math.round(Math.sin(a) * 5),
            1,
            1,
          )
        }
      }
    } else {
      const age = now - run.judgedAt[i]
      if (age < 320) {
        const r = 4 + age / 30
        const cx = PIP_X + 3
        const cy = rowTop(run.stage, n.row) - 6
        ctx.fillStyle = n.berry ? C.purple : C.yellow
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * Math.PI * 2 + age / 200
          ctx.fillRect(
            cx + Math.round(Math.cos(a) * r),
            cy + Math.round(Math.sin(a) * r),
            1,
            1,
          )
        }
        ctx.fillStyle = STAGE_PAL[run.stage].juice
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.6
          ctx.fillRect(
            cx + Math.round(Math.cos(a) * r * 0.6),
            cy + Math.round(Math.sin(a) * r * 0.6 + age / 40),
            1,
            1,
          )
        }
      }
    }
  }

  // Pip
  const hopK = Math.min(1, (now - run.hopAt) / HOP_MS)
  const y0 = rowTop(run.stage, run.fromRow) - 9
  const y1 = rowTop(run.stage, run.row) - 9
  const py = Math.round(y0 + (y1 - y0) * hopK - Math.sin(hopK * Math.PI) * 4)
  let last = -1
  for (let i = 0; i < run.judgedAt.length; i++)
    if (run.judgedAt[i] > (last < 0 ? 0 : run.judgedAt[last])) last = i
  const lastAge = last >= 0 ? now - run.judgedAt[last] : Infinity
  const lastRes = last >= 0 ? run.results[last] : null
  if (hopK >= 1 && now - run.hopAt < HOP_MS + 70)
    drawSprite(ctx, DROP_SQUASH, PIP_X - 1, y1 + 3)
  else if (lastAge < 180 && lastRes !== 'miss')
    drawSprite(ctx, DROP_HAPPY, PIP_X, py)
  else if (lastAge < 400 && lastRes === 'miss')
    drawSprite(ctx, DROP_SAD, PIP_X, py)
  else drawSprite(ctx, DROP, PIP_X, py)

  // pipes in the right wall, drawn over the bubbles so they slide out of them
  for (let r = top; r <= bottom; r++) drawPipe(ctx, rowTop(run.stage, r))

  // a berry's double points, or a miss
  if (last >= 0 && lastAge < 450) {
    const berry = run.chart[last].berry
    const label = lastRes === 'miss' ? 'MISS' : berry ? 'X2!' : ''
    const ly =
      rowTop(run.stage, run.chart[last].row) - 21 - Math.round(lastAge / 60)
    if (label)
      textOutlined(ctx, label, 44, ly, lastRes === 'miss' ? C.gray : C.purple)
  }

  // score line
  rect(ctx, 0, 0, W, 8, C.black)
  drawText(ctx, `SC ${pad(run.score, 6)}`, 2, 2, C.cream)
  const best = s.save.records[run.stage]?.score ?? 0
  drawText(
    ctx,
    `HI ${pad(Math.max(best, run.score), 6)}`,
    W - 2 - (9 * 4 - 1),
    2,
    C.dim,
  )
  drawText(ctx, `R${run.stage + 1}`, W / 2 - 3, 2, C.yellow)
  if (run.combo >= 5) {
    const label = `${run.combo} COMBO`
    draw7Outlined(
      ctx,
      label,
      Math.round(84 - width7(label) / 2),
      20,
      (i) =>
        [C.yellow, C.pink, C.cyan, C.green][(i + Math.floor(now / 120)) % 4],
      C.black,
    )
  }

  // the countdown before the first bubble
  const bar = stepSeconds(song) * 16
  const beat = bar / 4
  if (t < bar) {
    panel(ctx, 40, 44, 88, 34)
    draw7Centered(ctx, `ROUND ${run.stage + 1}`, 84, 51, C.pink)
    draw7Centered(ctx, song.title, 84, 63, C.ink)
  } else if (t < bar + 3 * beat) {
    draw7Outlined(ctx, 'READY?', 84 - width7('READY?'), 56, C.cream, C.black, 2)
  } else if (t < 2 * bar + beat && blink(now, 120)) {
    draw7Outlined(ctx, 'GO!', 84 - width7('GO!'), 56, C.yellow, C.black, 2)
  }

  // the end of the round
  if (run.doneAt !== null && t > run.doneAt + 0.3) {
    if (run.cleared) {
      const text = 'ROUND CLEAR!'
      draw7Outlined(
        ctx,
        text,
        84 - width7(text),
        52,
        (i) =>
          [C.pink, C.yellow, C.cyan, C.green, C.orange][
            (i + Math.floor(now / 100)) % 5
          ],
        C.black,
        2,
      )
    } else
      draw7Outlined(
        ctx,
        'TOO BAD...',
        84 - width7('TOO BAD...'),
        52,
        C.gray,
        C.black,
        2,
      )
  }

  if (run.paused) {
    // the playfield hides while paused, the way handheld games of the time did
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 8, W, H - 8)
    ctx.clip()
    checker(ctx, now, C.plum, C.plumLight)
    ctx.restore()
    panel(ctx, 40, 44, 80, 52)
    draw7Centered(ctx, 'PAUSE', W / 2, 52, C.pink)
    ;['CONTINUE', 'QUIT'].forEach((item, i) => {
      const y = 66 + i * 12
      draw7(ctx, item, 62, y, run.pauseCursor === i ? C.pink : C.ink)
      if (run.pauseCursor === i) cursorPip(ctx, 50, y, now)
    })
  }
  fadeIn(ctx, now - s.screenAt)
}

// ---- results ------------------------------------------------------------------

const GRADE_COLOR: Record<string, string> = {
  S: C.yellow,
  A: C.pink,
  B: C.cyan,
  C: C.green,
  D: C.gray,
}

export function drawResults(ctx: Ctx, s: GameState, now: number): void {
  const r = s.result
  if (!r) return
  const since = now - s.screenAt
  checker(ctx, now, C.plum, C.plumLight)
  panel(ctx, 6, 6, 148, 132)
  draw7(ctx, `ROUND ${r.stage + 1}`, 14, 13, C.pink)
  draw7(ctx, STAGES[r.stage].title, 64, 13, C.ink)
  rect(ctx, 12, 23, 136, 1, C.creamDark)
  // numbers count up over the first moment
  const k = Math.min(1, since / 700)
  const lines: [string, number, number][] = [
    ['POPPED', r.popped, 3],
    ['MISSED', r.miss, 3],
    ['COMBO', r.maxCombo, 3],
    ['SCORE', r.score, 6],
  ]
  lines.forEach(([label, value, digits], i) =>
    row7(
      ctx,
      label,
      pad(value * k, digits),
      14,
      96,
      31 + i * 13,
      C.ink,
      i === 3 ? C.pink : C.ink,
    ),
  )
  // the rank, big, and the glass of juice it made
  if (since > 800) {
    const g = r.grade
    const gx = 112
    for (const [dx, dy] of [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
      [0, 4],
    ])
      drawTextScaled(ctx, g, gx + dx, 30 + dy, 6, () => C.ink)
    drawTextScaled(ctx, g, gx, 30, 6, () =>
      g === 'S'
        ? [C.yellow, C.pink, C.cyan][Math.floor(now / 140) % 3]
        : GRADE_COLOR[g],
    )
    draw7Centered(ctx, `${Math.round(r.accuracy * 100)}%`, 121, 66, C.ink)
  }
  const gx = 112
  rect(ctx, gx, 78, 1, 18, C.dim)
  rect(ctx, gx + 18, 78, 1, 18, C.dim)
  rect(ctx, gx, 96, 19, 1, C.dim)
  const jh = Math.round(17 * r.accuracy * k)
  rect(ctx, gx + 1, 96 - jh, 17, jh, STAGE_PAL[r.stage].juice)
  if (jh) rect(ctx, gx + 1, 96 - jh, 17, 1, STAGE_PAL[r.stage].juiceLight)
  rect(ctx, gx + 13, 72, 1, 20, C.pink)

  if (since > 900)
    draw7Centered(ctx, GRADE_LINE[r.grade], 64, 90, r.cleared ? C.ink : C.dim)
  if (r.newRecord && blink(now, 300) && since > 900)
    draw7Centered(ctx, 'NEW RECORD!!', 64, 102, C.orange)
  if (r.unlocked && since > 900)
    draw7Centered(ctx, 'ROUND 2 IS OPEN!', W / 2, 114, C.green)
  else if (!r.cleared && since > 900)
    drawTextCentered(ctx, 'FILL THE GLASS 60% TO CLEAR', W / 2, 114, C.dim)
  if (since > 900 && blink(now))
    draw7Centered(ctx, 'PUSH A', W / 2, 126, C.pink)
  fadeIn(ctx, since)
}
