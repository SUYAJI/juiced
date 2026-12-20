import { SCREEN_H, SCREEN_W } from '../game/constants'
import { draw7, draw7Centered, width7 } from './font'
import { C } from './palette'
import { DROP, drawSprite } from './sprites'

// Shared pieces for the cartridge's screens.

export type Ctx = CanvasRenderingContext2D

export function fill(ctx: Ctx, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H)
}

export function rect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** Scrolling two-tone checkerboard, the classic menu backdrop. */
export function checker(
  ctx: Ctx,
  now: number,
  a: string,
  b: string,
  size = 8,
): void {
  const off = Math.floor(now / 70) % (size * 2)
  fill(ctx, a)
  ctx.fillStyle = b
  for (let y = -size * 2; y < SCREEN_H + size; y += size)
    for (let x = -size * 2; x < SCREEN_W + size; x += size)
      if (((x + y) / size) % 2 === 0) ctx.fillRect(x + off, y + off, size, size)
}

/** A menu window: cream, dark border, the corners nipped off. */
export function panel(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fillColor: string = C.cream,
): void {
  rect(ctx, x + 1, y, w - 2, h, C.ink)
  rect(ctx, x, y + 1, w, h - 2, C.ink)
  rect(ctx, x + 2, y + 1, w - 4, h - 2, fillColor)
  rect(ctx, x + 1, y + 2, w - 2, h - 4, fillColor)
  // inner shadow line
  rect(ctx, x + 2, y + h - 3, w - 4, 1, C.creamDark)
}

/** Title bar across the top of a menu screen. */
export function banner(ctx: Ctx, text: string): void {
  rect(ctx, 0, 0, SCREEN_W, 15, C.ink)
  rect(ctx, 0, 15, SCREEN_W, 1, C.pink)
  draw7Centered(ctx, text, SCREEN_W / 2, 4, C.cream)
}

/** Pip's little head pointing at a menu line. */
export function cursorPip(ctx: Ctx, x: number, y: number, now: number): void {
  const bob = Math.floor(now / 250) % 2
  drawSprite(ctx, DROP, x + bob, y - 1)
}

/** Text that blinks on and off. */
export function blink(now: number, period = 520): boolean {
  return Math.floor(now / period) % 2 === 0
}

/**
 * Game Boy screens fade by stepping their palette, not by blending. This
 * lays a stepped dark veil over the screen for the first moments.
 */
export function fadeIn(
  ctx: Ctx,
  since: number,
  to: string = C.black,
  ms = 240,
): void {
  if (since >= ms) return
  const step = Math.floor((since / ms) * 4)
  const alpha = [1, 0.66, 0.33, 0.15][step] ?? 0
  ctx.globalAlpha = alpha
  fill(ctx, to)
  ctx.globalAlpha = 1
}

export function fadeOut(
  ctx: Ctx,
  left: number,
  to: string = C.black,
  ms = 240,
): void {
  if (left >= ms) return
  const step = Math.floor((1 - Math.max(0, left) / ms) * 4)
  const alpha = [0.15, 0.33, 0.66, 1][Math.min(3, step)]
  ctx.globalAlpha = alpha
  fill(ctx, to)
  ctx.globalAlpha = 1
}

export const pad = (n: number, w: number) =>
  String(Math.max(0, Math.floor(n))).padStart(w, '0')

/** Left-aligned label and right-aligned value on one line, 5x7. */
export function row7(
  ctx: Ctx,
  label: string,
  value: string,
  x: number,
  right: number,
  y: number,
  c: string,
  vc = c,
): void {
  draw7(ctx, label, x, y, c)
  draw7(ctx, value, right - width7(value), y, vc)
}
