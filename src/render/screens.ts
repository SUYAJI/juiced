import { GAME, SCREEN_H, SCREEN_W } from '../game/constants'
import { MUSIC_LIST, STAGES, TRACKS, musicTitle } from '../game/songs'
import { COPYRIGHT, HOWTO, MENU, SE_NAMES } from '../game/text'
import type { GameState } from '../game/types'
import {
  banner,
  blink,
  checker,
  cursorPip,
  fadeIn,
  fadeOut,
  fill,
  pad,
  panel,
  rect,
  type Ctx,
} from './draw'
import {
  drawKana,
  drawText,
  drawTextCentered,
  draw7,
  draw7Centered,
  draw7Outlined,
  drawTextScaled,
  KANA_ADVANCE,
  width7,
} from './font'
import { C, PAL, STAGE_PAL } from './palette'
import {
  DROP,
  DROP_HAPPY,
  DROP_SQUASH,
  FRUIT,
  ROW_FRUIT,
  drawBrick,
  drawBubble,
  drawSprite,
} from './sprites'
import { DEV_SPLASH_MS, PUB_SPLASH_MS } from '../game/constants'

const W = SCREEN_W
const H = SCREEN_H

// ---- splash screens --------------------------------------------------------

/** The made-up Japanese developer: three drops bounce in, then the name. */
export function drawDev(ctx: Ctx, since: number): void {
  fill(ctx, '#fff8ec')
  const t = since / 1000
  const colors = [C.orange, C.pink, C.cyan]
  const groundY = 58
  colors.forEach((c, i) => {
    const start = 0.15 + i * 0.18
    const k = Math.max(0, t - start)
    let y: number
    if (k < 0.32) y = -10 + (groundY - 5 + 10) * (k / 0.32) ** 2
    else {
      const b = k - 0.32
      y =
        groundY -
        5 -
        Math.max(
          0,
          Math.sin(Math.min(1, b / 0.28) * Math.PI) * 9 * Math.exp(-b * 3),
        )
    }
    const x = 64 + i * 12
    ctx.fillStyle = c
    ctx.fillRect(x + 1, Math.round(y), 3, 5)
    ctx.fillRect(x, Math.round(y) + 1, 5, 3)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x + 1, Math.round(y) + 1, 1, 1)
  })
  rect(ctx, 52, groundY + 1, 56, 1, '#e8dcc2')
  if (t > 0.95) {
    draw7Centered(ctx, GAME.developer, W / 2, 70, C.ink, 2)
    drawKana(
      ctx,
      'つぶソフト',
      Math.round(W / 2 - (5 * KANA_ADVANCE) / 2),
      92,
      C.dim,
    )
  }
  fadeIn(ctx, since, '#fff8ec')
  fadeOut(ctx, DEV_SPLASH_MS - since, '#fff8ec')
}

/** The made-up American publisher, with a picnic blanket. */
export function drawPub(ctx: Ctx, since: number): void {
  fill(ctx, C.night)
  // gingham
  const gx = 56
  const gy = 22
  for (let y = 0; y < 36; y += 4)
    for (let x = 0; x < 48; x += 4) {
      const a = (x / 4) % 2 === 0
      const b = (y / 4) % 2 === 0
      rect(
        ctx,
        gx + x,
        gy + y,
        4,
        4,
        a && b ? C.red : a || b ? '#f49a8c' : '#fff4ec',
      )
    }
  rect(ctx, gx, gy + 36, 48, 1, '#0d0a24')
  // an ant crossing the bottom edge
  const ax = gx - 6 + ((since / 40) % 64)
  rect(ctx, Math.round(ax), gy + 38, 1, 1, C.ink)
  rect(ctx, Math.round(ax) + 2, gy + 38, 2, 1, C.ink)
  draw7Outlined(ctx, 'PICNIC', W / 2 - width7('PICNIC'), 66, C.cream, C.ink, 2)
  draw7Centered(ctx, 'INTERACTIVE', W / 2, 86, C.yellow)
  if (since > 1000) drawTextCentered(ctx, 'PRESENTS', W / 2, 104, C.dim)
  fadeIn(ctx, since)
  fadeOut(ctx, PUB_SPLASH_MS - since)
}

// ---- title -----------------------------------------------------------------

function cloud(ctx: Ctx, x: number, y: number): void {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x + 3, y, 8, 2)
  ctx.fillRect(x + 1, y + 2, 14, 3)
  ctx.fillRect(x, y + 4, 18, 3)
  ctx.fillStyle = C.skyLight
  ctx.fillRect(x + 1, y + 7, 16, 1)
}

/** Big blocky letters with a dark outline, each its own color. */
function logoWord(ctx: Ctx, word: string, y: number, colors: string[]): void {
  const scale = 4
  const w = word.length * 4 * scale - scale
  const x = Math.round((W - w) / 2)
  for (const [dx, dy] of [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
    [-2, -2],
    [2, -2],
    [-2, 2],
    [2, 2],
    [0, 4],
    [2, 4],
    [-2, 4],
  ])
    drawTextScaled(ctx, word, x + dx, y + dy, scale, () => C.ink)
  drawTextScaled(ctx, word, x, y, scale, (i) => colors[i % colors.length])
  // a shine on each letter
  for (let i = 0; i < word.length; i++)
    rect(ctx, x + i * 16, y, 2, 2, '#ffffff')
}

export function drawTitle(ctx: Ctx, s: GameState, now: number): void {
  const since = now - s.screenAt
  rect(ctx, 0, 0, W, 96, C.sky)
  rect(ctx, 0, 96, W, 32, C.skyLight)
  cloud(ctx, Math.round(((now / 90) % (W + 40)) - 30), 10)
  cloud(ctx, Math.round(((now / 140 + 90) % (W + 40)) - 30), 78)
  // fruit bubbles rising behind the logo
  for (let i = 0; i < 6; i++) {
    const speed = 22 + (i % 3) * 6
    const y = H - (((now / 1000) * speed + i * 31) % (H + 20))
    const x = 8 + i * 25 + Math.round(Math.sin(now / 600 + i) * 3)
    drawBubble(ctx, x, Math.round(y), ROW_FRUIT[i % 4], C.cyan)
  }
  draw7Outlined(ctx, "PIP'S", 34, 10, C.yellow, C.ink)
  logoWord(ctx, 'JUICE', 20, [C.pink, C.yellow, C.cyan, C.green, C.orange])
  logoWord(ctx, 'PARTY', 46, [C.orange, C.purple, C.pink, C.yellow, C.cyan])
  const kx = Math.round(W / 2 - (8 * KANA_ADVANCE) / 2)
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    drawKana(ctx, 'ジュースパーティ', kx + dx, 72 + dy, C.ink)
  drawKana(ctx, 'ジュースパーティ', kx, 72, '#ffffff')
  if (since > 700 && blink(now))
    draw7Outlined(
      ctx,
      'PUSH START',
      W / 2 - width7('PUSH START') / 2,
      92,
      C.cream,
      C.ink,
    )
  // floor and Pip, bouncing to the theme
  for (let x = 0; x < W; x += 8) {
    drawBrick(ctx, x, 128, STAGE_PAL[0])
    drawBrick(ctx, x, 136, STAGE_PAL[0])
  }
  const beat = 60 / TRACKS.theme.bpm
  const k = ((now / 1000) % beat) / beat
  const hop = Math.round(Math.sin(k * Math.PI) * 6)
  if (k > 0.92) drawSprite(ctx, DROP_SQUASH, 13, 122)
  else drawSprite(ctx, DROP, 14, 119 - hop)
  drawTextCentered(ctx, COPYRIGHT[0], W / 2 + 6, 110, C.ink)
  drawTextCentered(ctx, COPYRIGHT[1], W / 2 + 6, 118, C.ink)
  if (!s.audioReady)
    drawTextCentered(ctx, 'PRESS ANY BUTTON FOR SOUND', W / 2, 2, C.ink)
  fadeIn(ctx, since, '#ffffff')
}

// ---- main menu ---------------------------------------------------------------

function menuBack(ctx: Ctx, now: number): void {
  checker(ctx, now, C.plum, C.plumLight)
}

function hint(ctx: Ctx, text: string): void {
  rect(ctx, 0, H - 10, W, 10, C.ink)
  drawTextCentered(ctx, text, W / 2, H - 7, C.cream)
}

export function drawMenu(ctx: Ctx, s: GameState, now: number): void {
  menuBack(ctx, now)
  banner(ctx, GAME.title)
  panel(ctx, 26, 30, 108, 86)
  MENU.forEach((item, i) => {
    const y = 40 + i * 14
    const on = s.cursor === i
    draw7(ctx, item, 48, y, on ? C.pink : C.ink)
    if (on) cursorPip(ctx, 36, y, now)
  })
  hint(ctx, 'A:OK  B:BACK')
  fadeIn(ctx, now - s.screenAt)
}

// ---- round select ------------------------------------------------------------

export function drawSelect(ctx: Ctx, s: GameState, now: number): void {
  menuBack(ctx, now)
  banner(ctx, 'SELECT ROUND')
  STAGES.forEach((song, i) => {
    const y = 26 + i * 50
    const on = s.cursor === i
    const open = i < s.save.unlocked
    panel(ctx, 16, y, 128, 44, on ? '#fffbe9' : C.cream)
    if (on) {
      rect(ctx, 15, y + 2, 1, 40, C.pink)
      rect(ctx, 144, y + 2, 1, 40, C.pink)
      cursorPip(ctx, 6, y + 18, now)
    }
    draw7(ctx, `ROUND ${i + 1}`, 24, y + 7, on ? C.pink : C.dim)
    if (open) {
      draw7(ctx, song.title, 24, y + 19, C.ink)
      const rec = s.save.records[i]
      drawText(
        ctx,
        rec ? `HI ${pad(rec.score, 6)}  RANK ${rec.grade}` : 'NO RECORD YET',
        24,
        y + 32,
        C.dim,
      )
      drawSprite(ctx, FRUIT[ROW_FRUIT[(i * 2 + 1) % 4]], 128, y + 8)
    } else {
      draw7(ctx, '? ? ? ? ?', 24, y + 19, C.dim)
      drawText(ctx, 'CLEAR ROUND 1 FIRST', 24, y + 32, C.dim)
      // padlock
      rect(ctx, 127, y + 8, 7, 1, C.dim)
      rect(ctx, 126, y + 9, 1, 4, C.dim)
      rect(ctx, 134, y + 9, 1, 4, C.dim)
      rect(ctx, 124, y + 13, 13, 9, C.dim)
      rect(ctx, 130, y + 16, 1, 3, C.cream)
    }
  })
  hint(ctx, 'A:PLAY  B:BACK')
  fadeIn(ctx, now - s.screenAt)
}

// ---- how to play ---------------------------------------------------------------

function miniLedge(ctx: Ctx, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) drawBrick(ctx, x + i * 8, y, STAGE_PAL[0])
}

export function drawHowto(ctx: Ctx, s: GameState, now: number): void {
  menuBack(ctx, now)
  banner(ctx, 'HOW TO PLAY')
  // a little live picture of the idea
  rect(ctx, 16, 22, 128, 50, C.black)
  rect(ctx, 16, 22, 128, 1, C.dim)
  rect(ctx, 16, 71, 128, 1, C.dim)
  const cycle = 1400
  const k = (now % cycle) / cycle // 0..1, the bubble arrives at 0.75
  const pipX = 26
  const upper = 46
  const lower = 64
  if (s.page === 1) {
    miniLedge(ctx, 18, upper, 3)
    miniLedge(ctx, 18, lower, 3)
  } else miniLedge(ctx, 18, lower, 3)
  const row = s.page === 1 ? upper : lower
  const bx = Math.round(pipX - 3 + (0.75 - k) * 150)
  const caught = k >= 0.75
  const fruit = s.page === 2 ? 'berry' : 'orange'
  if (!caught && bx < 140)
    drawBubble(ctx, bx, row - 13, fruit, s.page === 2 ? C.purple : C.cyan)
  // on the hop page Pip goes up a beat early, as a player would
  const onUpper = s.page === 1 && k > 0.45
  const pipY = (onUpper ? upper : lower) - 9
  drawSprite(ctx, caught ? DROP_HAPPY : DROP, pipX, pipY)
  if (caught && k < 0.9) {
    const label = s.page === 2 ? 'X2!' : 'POP!'
    draw7Outlined(
      ctx,
      label,
      pipX + 4 - width7(label) / 2,
      pipY - 11,
      C.yellow,
      C.black,
    )
  }
  if (s.page === 0)
    for (let i = 1; i < 3; i++) {
      const x = bx + i * 34
      if (x < 140) drawBubble(ctx, x, lower - 13, ROW_FRUIT[i], C.cyan)
    }
  if (s.page === 2) {
    // the glass, filling
    const gx = 120
    rect(ctx, gx, 34, 1, 30, C.dim)
    rect(ctx, gx + 13, 34, 1, 30, C.dim)
    rect(ctx, gx, 63, 14, 1, C.dim)
    const h = Math.round(((now / 60) % 28) + 1)
    rect(ctx, gx + 1, 63 - h, 12, h, C.purple)
  }
  panel(ctx, 8, 78, 144, 52)
  HOWTO[s.page].forEach((line, i) =>
    draw7Centered(ctx, line, W / 2, 84 + i * 9, C.ink),
  )
  hint(ctx, `${s.page + 1}/${HOWTO.length}  A:NEXT  B:BACK`)
  fadeIn(ctx, now - s.screenAt)
}

// ---- sound test ---------------------------------------------------------------

export function drawSound(ctx: Ctx, s: GameState, now: number): void {
  menuBack(ctx, now)
  banner(ctx, 'SOUND TEST')
  panel(ctx, 12, 26, 136, 70)
  const lines: [string, number, string][] = [
    ['MUSIC', s.musicNo, musicTitle(MUSIC_LIST[s.musicNo])],
    ['SE', s.seNo, SE_NAMES[s.seNo]],
  ]
  lines.forEach(([label, n, name], i) => {
    const y = 34 + i * 30
    const on = s.soundRow === i
    draw7(ctx, label, 32, y, on ? C.pink : C.ink)
    draw7(ctx, `< ${pad(n + 1, 2)} >`, 96, y, on ? C.pink : C.ink)
    draw7(ctx, name, 32, y + 11, C.dim)
    if (on) cursorPip(ctx, 20, y, now)
  })
  // a little equalizer while music plays
  const playing = s.soundPlaying !== null
  for (let i = 0; i < 12; i++) {
    const h = playing
      ? 2 + Math.round(Math.abs(Math.sin(now / (90 + i * 13) + i * 1.7)) * 14)
      : 2
    rect(
      ctx,
      40 + i * 7,
      120 - h,
      5,
      h,
      [C.pink, C.yellow, C.cyan, C.green][i % 4],
    )
  }
  const beat = playing ? Math.abs(Math.sin(now / 160)) * 4 : 0
  drawSprite(ctx, playing ? DROP_HAPPY : DROP, 18, 111 - Math.round(beat))
  hint(ctx, 'A:PLAY  B:STOP  <>:NUMBER')
  fadeIn(ctx, now - s.screenAt)
}

// ---- options -------------------------------------------------------------------

export function drawOptions(ctx: Ctx, s: GameState, now: number): void {
  menuBack(ctx, now)
  banner(ctx, 'OPTION')
  panel(ctx, 12, 26, 136, 64)
  const ms = s.save.offsetMs
  const items = [
    `TIMING  < ${ms > 0 ? '+' : ms < 0 ? '-' : ' '}${pad(Math.abs(ms), 3)}MS >`,
    'ERASE RECORDS',
    'EXIT',
  ]
  items.forEach((item, i) => {
    const y = 36 + i * 16
    const on = s.cursor === i
    draw7(ctx, item, 30, y, on ? C.pink : C.ink)
    if (on) cursorPip(ctx, 18, y, now)
  })
  panel(ctx, 12, 96, 136, 30, C.cream)
  drawTextCentered(ctx, 'BUBBLES AND MUSIC OUT OF STEP?', W / 2, 103, C.ink)
  drawTextCentered(ctx, 'CHANGE TIMING TO LINE THEM UP.', W / 2, 112, C.ink)
  if (s.confirmErase) {
    panel(ctx, 12, 26, 136, 64, '#fffbe9')
    draw7Centered(ctx, 'ERASE ALL', W / 2, 38, C.red)
    draw7Centered(ctx, 'RECORDS?', W / 2, 48, C.red)
    draw7Centered(ctx, 'A:YES  B:NO', W / 2, 70, C.ink)
  }
  hint(ctx, '<>:CHANGE  A:OK  B:BACK')
  fadeIn(ctx, now - s.screenAt)
}

// ---- records ---------------------------------------------------------------------

export function drawRecords(ctx: Ctx, s: GameState, now: number): void {
  menuBack(ctx, now)
  banner(ctx, 'RECORDS')
  STAGES.forEach((song, i) => {
    const y = 24 + i * 52
    panel(ctx, 12, y, 136, 46)
    draw7(ctx, `ROUND ${i + 1}`, 22, y + 7, C.pink)
    draw7(ctx, i < s.save.unlocked ? song.title : '? ? ? ? ?', 70, y + 7, C.ink)
    const rec = s.save.records[i]
    if (rec) {
      draw7(ctx, `HI SCORE ${pad(rec.score, 6)}`, 22, y + 20, C.ink)
      draw7(
        ctx,
        `RANK ${rec.grade}   ${Math.round(rec.accuracy * 100)}%`,
        22,
        y + 31,
        C.ink,
      )
    } else draw7(ctx, '- - -', 22, y + 24, C.dim)
  })
  hint(ctx, 'B:BACK')
  fadeIn(ctx, now - s.screenAt)
}

// ---- the handheld's own boot -------------------------------------------------------

/**
 * The handheld's power-on: a drop falls, lands, and the JUICED wordmark
 * pops in letter by letter, before the cartridge's own screens.
 */
export function drawBoot(ctx: Ctx, elapsed: number, bootMs: number): void {
  const t = elapsed / 1000
  fill(ctx, PAL.bg)
  const word = 'JUICED'
  const scale = 3
  const wordW = word.length * 4 * scale - scale
  const wx = Math.round((W - wordW) / 2)
  const wy = 56
  const landY = wy + 5 * scale + 13
  const fall = Math.min(1, t / 0.45)
  const dropY = Math.round(-12 + (landY - 9 + 12) * fall * fall)
  const dropX = Math.round(W / 2 - 3)
  if (t < 0.45) drawSprite(ctx, DROP, dropX, dropY)
  else {
    const since = t - 0.45
    if (since < 0.12) drawSprite(ctx, DROP_SQUASH, dropX - 1, landY - 6)
    else drawSprite(ctx, DROP, dropX, landY - 9)
    const r = Math.min(70, since * 160)
    rect(ctx, Math.round(W / 2 - r), landY + 1, 1, 1, PAL.inkFaint)
    rect(ctx, Math.round(W / 2 + r), landY + 1, 1, 1, PAL.inkFaint)
  }
  rect(ctx, 16, landY + 1, W - 32, 1, PAL.gridBright)
  const shown = Math.max(
    0,
    Math.min(word.length, Math.floor((t - 0.5) / 0.09) + 1),
  )
  if (shown > 0)
    drawTextScaled(
      ctx,
      word.slice(0, shown),
      wx,
      wy,
      scale,
      (i) => PAL.lane[i % 4],
    )
  if (t > 1.25)
    drawTextCentered(ctx, "FROM SKY'S LUNCH BOX", W / 2, landY + 14, PAL.inkDim)
  fadeOut(ctx, bootMs - elapsed, PAL.bg)
}

/** Unpowered LCD: that flat gray-green with a slightly darker rim. */
export function drawOff(ctx: Ctx): void {
  fill(ctx, '#5c6354')
  rect(ctx, 2, 2, W - 4, H - 4, '#6b7262')
}
