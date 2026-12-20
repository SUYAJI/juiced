import * as THREE from 'three'
import type { Rect } from './batch'

// Every printed thing in the cafeteria (carton panels, pogs, posters, the
// bulletin board, the menu board, the view out of the windows) is drawn
// once into a single canvas, so all of it shares one texture and one
// material. All the designs are made up.

const SIZE = 1024
const PAD = 6

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

const SANS = '"Arial Black", "Helvetica Neue", Arial, sans-serif'
const HAND = '"Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive'

function rand(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function text(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  font = SANS,
  weight = '900',
) {
  ctx.font = `${weight} ${size}px ${font}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = fill
  ctx.fillText(s, x, y)
}

function fitText(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  maxW: number,
  fill: string,
  font = SANS,
) {
  ctx.font = `900 ${size}px ${font}`
  const w = ctx.measureText(s).width
  text(ctx, s, x, y, w > maxW ? (size * maxW) / w : size, fill, font)
}

function circle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

// ---- carton and package panels ---------------------------------------------

const milkFront =
  (band: string, kind: string): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = '#fbfaf5'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = band
    ctx.fillRect(0, 0, w, 54)
    ctx.save()
    ctx.translate(w / 2, 28)
    ctx.rotate(-0.06)
    fitText(ctx, 'Cardinal', 0, -6, 26, w - 16, '#ffffff', 'Georgia, serif')
    ctx.restore()
    text(ctx, 'FARMS', w / 2, 44, 11, '#ffe7a8')
    // a little farm: sky, hill, red barn
    ctx.fillStyle = '#bfe3f5'
    ctx.fillRect(10, 62, w - 20, 62)
    ctx.fillStyle = '#6cbf5a'
    ctx.beginPath()
    ctx.ellipse(w / 2, 136, 70, 34, 0, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#c8392f'
    ctx.beginPath()
    ctx.moveTo(48, 118)
    ctx.lineTo(48, 92)
    ctx.lineTo(64, 78)
    ctx.lineTo(80, 92)
    ctx.lineTo(80, 118)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(58, 102, 12, 16)
    circle(ctx, 98, 76, 9, '#ffd24a')
    ctx.fillStyle = band
    ctx.fillRect(0, 128, w, 6)
    fitText(ctx, kind, w / 2, 150, 22, w - 12, band)
    text(ctx, '1/2 PINT', w / 2, 174, 13, '#355c9c')
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'
    ctx.strokeRect(1, 1, w - 2, h - 2)
  }

const milkSide: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#fbfaf5'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#355c9c'
  ctx.fillRect(0, 0, w, 20)
  text(ctx, 'GRADE A', w / 2, 40, 16, '#c8392f')
  ;['PASTEURIZED', 'HOMOGENIZED', 'VITAMINS A & D'].forEach((s, i) =>
    fitText(ctx, s, w / 2, 70 + i * 18, 11, w - 16, '#3b3b3b'),
  )
  ctx.fillStyle = '#e9e5da'
  ctx.fillRect(14, 126, w - 28, 50)
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#9a968c'
    ctx.fillRect(20, 132 + i * 9, (w - 40) * (0.5 + ((i * 37) % 50) / 100), 3)
  }
}

const juiceFront: Draw = (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#ffb347')
  g.addColorStop(1, '#f2742b')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // orange slice
  circle(ctx, w / 2, 92, 44, '#fff4d6')
  circle(ctx, w / 2, 92, 38, '#ffa62b')
  ctx.strokeStyle = '#fff4d6'
  ctx.lineWidth = 3
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(w / 2, 92)
    ctx.lineTo(w / 2 + Math.cos(a) * 38, 92 + Math.sin(a) * 38)
    ctx.stroke()
  }
  circle(ctx, w / 2, 92, 6, '#fff4d6')
  ctx.fillStyle = '#3fa34d'
  ctx.beginPath()
  ctx.ellipse(w / 2 + 30, 50, 16, 8, -0.6, 0, Math.PI * 2)
  ctx.fill()
  text(ctx, '100%', w / 2, 158, 26, '#ffffff')
  text(ctx, 'JUICE', w / 2, 184, 20, '#7a2d0c')
  text(ctx, 'ORANGE', w / 2, 207, 12, '#ffffff')
}

const juiceSide: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#f59a3c'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#3fa34d'
  ctx.fillRect(0, 0, w, 28)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(10, 110, w - 20, 90)
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#8a8a8a'
    ctx.fillRect(16, 118 + i * 10, (w - 32) * (0.4 + ((i * 29) % 60) / 100), 3)
  }
}

const chips: Draw = (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#e2382f')
  g.addColorStop(0.5, '#ff5a45')
  g.addColorStop(1, '#b81f1a')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // starburst
  ctx.fillStyle = '#ffd23f'
  ctx.beginPath()
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    const r = i % 2 ? 34 : 48
    ctx.lineTo(w / 2 + Math.cos(a) * r, 70 + Math.sin(a) * r)
  }
  ctx.fill()
  ctx.save()
  ctx.translate(w / 2, 70)
  ctx.rotate(-0.15)
  text(ctx, 'CRUNCH', 0, 0, 20, '#c8392f')
  ctx.restore()
  fitText(ctx, 'POTATO CHIPS', w / 2, 132, 16, w - 16, '#ffffff')
  ctx.fillStyle = '#f7d27a'
  ctx.beginPath()
  ctx.ellipse(w / 2, 156, 22, 12, 0.3, 0, Math.PI * 2)
  ctx.fill()
}

const paperBag =
  (name: string): Draw =>
  (ctx, w, h) => {
    ctx.fillStyle = '#c99d6b'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(90,60,30,0.25)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, 30)
    ctx.lineTo(w, 34)
    ctx.moveTo(12, 0)
    ctx.lineTo(16, h)
    ctx.stroke()
    ctx.save()
    ctx.translate(w / 2, 100)
    ctx.rotate(-0.12)
    text(ctx, name, 0, 0, 30, '#1e1b2e', HAND, '700')
    ctx.restore()
  }

const crayonBox: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#2f5fbf'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#e8402f'
  ctx.beginPath()
  ctx.moveTo(0, 40)
  ctx.quadraticCurveTo(w / 2, 20, w, 44)
  ctx.lineTo(w, 82)
  ctx.quadraticCurveTo(w / 2, 62, 0, 86)
  ctx.fill()
  fitText(ctx, 'CRAYONS', w / 2, 60, 16, w - 10, '#ffffff')
  text(ctx, '24', w / 2, 108, 22, '#ffd23f')
}

const spaceTin: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#1c2a5e'
  ctx.fillRect(0, 0, w, h)
  const r = rand(5)
  for (let i = 0; i < 40; i++)
    circle(ctx, r() * w, r() * h, r() * 1.6 + 0.5, '#ffffff')
  circle(ctx, 140, 48, 26, '#f28c3a')
  ctx.strokeStyle = '#ffd23f'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.ellipse(140, 48, 42, 10, -0.3, 0, Math.PI * 2)
  ctx.stroke()
  // rocket
  ctx.save()
  ctx.translate(58, 72)
  ctx.rotate(0.6)
  ctx.fillStyle = '#eef1f5'
  ctx.beginPath()
  ctx.moveTo(0, -36)
  ctx.quadraticCurveTo(14, -16, 12, 22)
  ctx.lineTo(-12, 22)
  ctx.quadraticCurveTo(-14, -16, 0, -36)
  ctx.fill()
  circle(ctx, 0, -8, 6, '#5ec3e8')
  ctx.fillStyle = '#e8402f'
  ctx.fillRect(-18, 10, 8, 16)
  ctx.fillRect(10, 10, 8, 16)
  ctx.fillStyle = '#ffd23f'
  ctx.beginPath()
  ctx.moveTo(-8, 22)
  ctx.lineTo(0, 44)
  ctx.lineTo(8, 22)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = '#ffd23f'
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, w - 6, h - 6)
}

const memphis: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  const r = rand(9)
  for (let i = 0; i < 14; i++) {
    const x = r() * w
    const y = r() * h
    const k = i % 4
    if (k === 0) {
      ctx.fillStyle = '#ff5fa2'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 16, y + 4)
      ctx.lineTo(x + 6, y + 18)
      ctx.fill()
    } else if (k === 1) {
      ctx.strokeStyle = '#2ec4b6'
      ctx.lineWidth = 4
      ctx.beginPath()
      for (let j = 0; j < 4; j++) ctx.lineTo(x + j * 8, y + (j % 2) * 8)
      ctx.stroke()
    } else if (k === 2) circle(ctx, x, y, 5, '#1b1b1b')
    else {
      ctx.strokeStyle = '#ffd23f'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(x, y, 9, 0, Math.PI)
      ctx.stroke()
    }
  }
  ctx.strokeStyle = '#7b3fbf'
  ctx.lineWidth = 8
  ctx.strokeRect(4, 4, w - 8, h - 8)
}

// ---- pogs -------------------------------------------------------------------

const pog =
  (i: number): Draw =>
  (ctx, w) => {
    const c = w / 2
    const R = w / 2 - 2
    circle(ctx, c, c, R, '#ffffff')
    const inner = R - 6
    ctx.save()
    ctx.beginPath()
    ctx.arc(c, c, inner, 0, Math.PI * 2)
    ctx.clip()
    switch (i) {
      case 0: // yin and yang
        circle(ctx, c, c, inner, '#111111')
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(c, c, inner, -Math.PI / 2, Math.PI / 2)
        ctx.fill()
        circle(ctx, c, c - inner / 2, inner / 2, '#ffffff')
        circle(ctx, c, c + inner / 2, inner / 2, '#111111')
        circle(ctx, c, c - inner / 2, 5, '#111111')
        circle(ctx, c, c + inner / 2, 5, '#ffffff')
        break
      case 1: // smiley
        circle(ctx, c, c, inner, '#ffd23f')
        circle(ctx, c - 12, c - 8, 5, '#222222')
        circle(ctx, c + 12, c - 8, 5, '#222222')
        ctx.strokeStyle = '#222222'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(c, c + 2, 20, 0.2 * Math.PI, 0.8 * Math.PI)
        ctx.stroke()
        break
      case 2: {
        // flames
        circle(ctx, c, c, inner, '#2b0f3a')
        const cols = ['#e8402f', '#ff8a2b', '#ffd23f']
        cols.forEach((col, k) => {
          ctx.fillStyle = col
          ctx.beginPath()
          ctx.moveTo(c - 30 + k * 6, c + 30)
          for (let j = 0; j <= 6; j++)
            ctx.lineTo(
              c - 30 + k * 6 + j * (10 - k * 2),
              c - 4 + k * 8 - (j % 2) * (26 - k * 6),
            )
          ctx.lineTo(c + 30 - k * 6, c + 30)
          ctx.fill()
        })
        break
      }
      case 3: // eight ball
        circle(ctx, c, c, inner, '#141414')
        circle(ctx, c - 4, c - 4, 16, '#ffffff')
        text(ctx, '8', c - 4, c - 3, 20, '#141414')
        break
      case 4: {
        // checkers
        const s = 11
        for (let y = 0; y < w; y += s)
          for (let x = 0; x < w; x += s) {
            ctx.fillStyle = (x / s + y / s) % 2 ? '#111111' : '#e8402f'
            ctx.fillRect(x, y, s, s)
          }
        break
      }
      case 5: {
        // spiral
        circle(ctx, c, c, inner, '#7b3fbf')
        ctx.strokeStyle = '#3df2c3'
        ctx.lineWidth = 5
        ctx.beginPath()
        for (let a = 0; a < Math.PI * 8; a += 0.2) {
          const r = (a / (Math.PI * 8)) * inner
          ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r)
        }
        ctx.stroke()
        break
      }
      case 6: // lightning
        circle(ctx, c, c, inner, '#2ec4b6')
        ctx.fillStyle = '#ffd23f'
        ctx.beginPath()
        ctx.moveTo(c + 6, c - 34)
        ctx.lineTo(c - 14, c + 4)
        ctx.lineTo(c, c + 4)
        ctx.lineTo(c - 8, c + 34)
        ctx.lineTo(c + 16, c - 6)
        ctx.lineTo(c + 2, c - 6)
        ctx.fill()
        break
      default: {
        // slammer: brushed metal with a starburst
        const g = ctx.createLinearGradient(0, 0, w, w)
        g.addColorStop(0, '#8d949c')
        g.addColorStop(0.5, '#e6e9ee')
        g.addColorStop(1, '#7a8088')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, w)
        ctx.fillStyle = '#e8402f'
        ctx.beginPath()
        for (let j = 0; j < 16; j++) {
          const a = (j / 16) * Math.PI * 2
          const r = j % 2 ? 12 : 28
          ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r)
        }
        ctx.fill()
      }
    }
    ctx.restore()
  }

// ---- walls ------------------------------------------------------------------

const posterFrame = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: string,
) => {
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, w - 4, h - 4)
}

const pyramid: Draw = (ctx, w, h) => {
  posterFrame(ctx, w, h, '#fff8e6')
  fitText(ctx, 'EAT SMART!', w / 2, 30, 30, w - 20, '#e8402f')
  const top = 60
  const base = h - 24
  const bands = [
    '#ffd23f',
    '#3f8fd6',
    '#a1683a',
    '#6cbf5a',
    '#f28c3a',
    '#e9c27a',
  ]
  const heights = [0.12, 0.18, 0.18, 0.18, 0.17, 0.17].reverse()
  let y = base
  bands
    .slice()
    .reverse()
    .forEach((col, i) => {
      const bh = heights[i] * (base - top)
      const halfAt = (yy: number) => ((yy - top) / (base - top)) * (w / 2 - 18)
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(w / 2 - halfAt(y), y)
      ctx.lineTo(w / 2 + halfAt(y), y)
      ctx.lineTo(w / 2 + halfAt(y - bh), y - bh)
      ctx.lineTo(w / 2 - halfAt(y - bh), y - bh)
      ctx.fill()
      ctx.strokeStyle = '#fff8e6'
      ctx.lineWidth = 3
      ctx.stroke()
      y -= bh
    })
}

const handwash: Draw = (ctx, w, h) => {
  posterFrame(ctx, w, h, '#bfe6f7')
  const r = rand(3)
  for (let i = 0; i < 14; i++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(r() * w, 60 + r() * 120, 6 + r() * 16, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#ff9ec7'
  ctx.beginPath()
  ctx.roundRect(w / 2 - 40, 120, 80, 44, 14)
  ctx.fill()
  fitText(ctx, 'WASH', w / 2, 34, 34, w - 20, '#1f5fa8')
  fitText(ctx, 'YOUR HANDS!', w / 2, 210, 24, w - 20, '#1f5fa8')
}

const readPoster: Draw = (ctx, w, h) => {
  posterFrame(ctx, w, h, '#7b3fbf')
  const r = rand(4)
  for (let i = 0; i < 10; i++) {
    const x = r() * w
    const y = r() * h
    ctx.fillStyle = '#ffd23f'
    ctx.beginPath()
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * Math.PI * 2 - Math.PI / 2
      const rr = j % 2 ? 3 : 8
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
    }
    ctx.fill()
  }
  fitText(ctx, 'READ!', w / 2, 62, 64, w - 20, '#3df2c3')
  // open book
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(w / 2, 150)
  ctx.quadraticCurveTo(w / 2 - 40, 128, w / 2 - 74, 140)
  ctx.lineTo(w / 2 - 74, 206)
  ctx.quadraticCurveTo(w / 2 - 40, 196, w / 2, 216)
  ctx.quadraticCurveTo(w / 2 + 40, 196, w / 2 + 74, 206)
  ctx.lineTo(w / 2 + 74, 140)
  ctx.quadraticCurveTo(w / 2 + 40, 128, w / 2, 150)
  ctx.fill()
  ctx.strokeStyle = '#7b3fbf'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(w / 2, 150)
  ctx.lineTo(w / 2, 216)
  ctx.stroke()
}

/** Kids' crayon drawings, one per index. */
function drawing(
  ctx: CanvasRenderingContext2D,
  i: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  const stroke = (col: string, pts: number[][]) => {
    ctx.strokeStyle = col
    ctx.beginPath()
    pts.forEach(([px, py]) => ctx.lineTo(px * w, py * h))
    ctx.stroke()
  }
  switch (i % 6) {
    case 0: // house and sun
      stroke('#e8402f', [
        [0.2, 0.85],
        [0.2, 0.5],
        [0.45, 0.3],
        [0.7, 0.5],
        [0.7, 0.85],
        [0.2, 0.85],
      ])
      stroke('#3f8fd6', [
        [0.4, 0.85],
        [0.4, 0.65],
        [0.5, 0.65],
        [0.5, 0.85],
      ])
      circle(ctx, 0.85 * w, 0.18 * h, 10, '#ffd23f')
      stroke('#6cbf5a', [
        [0, 0.9],
        [1, 0.88],
      ])
      break
    case 1: // rainbow
      ;[
        '#e8402f',
        '#ff8a2b',
        '#ffd23f',
        '#6cbf5a',
        '#3f8fd6',
        '#7b3fbf',
      ].forEach((c, k) => {
        ctx.strokeStyle = c
        ctx.beginPath()
        ctx.arc(w / 2, h * 0.9, w * 0.42 - k * 5, Math.PI, 0)
        ctx.stroke()
      })
      break
    case 2: // family
      for (let k = 0; k < 3; k++) {
        const cx = (0.25 + k * 0.25) * w
        const s = k === 2 ? 0.7 : 1
        ctx.strokeStyle = ['#7b3fbf', '#e8402f', '#3f8fd6'][k]
        ctx.beginPath()
        ctx.arc(cx, h * (0.32 + (1 - s) * 0.2), 8 * s, 0, Math.PI * 2)
        ctx.stroke()
        stroke(ctx.strokeStyle as string, [
          [cx / w, 0.42 + (1 - s) * 0.2],
          [cx / w, 0.7],
        ])
        stroke(ctx.strokeStyle as string, [
          [cx / w - 0.08, 0.88],
          [cx / w, 0.7],
          [cx / w + 0.08, 0.88],
        ])
        stroke(ctx.strokeStyle as string, [
          [cx / w - 0.09, 0.52 + (1 - s) * 0.1],
          [cx / w + 0.09, 0.52 + (1 - s) * 0.1],
        ])
      }
      break
    case 3: // flower
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2
        circle(
          ctx,
          w / 2 + Math.cos(a) * 12,
          h * 0.35 + Math.sin(a) * 12,
          8,
          '#ff7eb6',
        )
      }
      circle(ctx, w / 2, h * 0.35, 7, '#ffd23f')
      stroke('#3fa34d', [
        [0.5, 0.48],
        [0.5, 0.92],
      ])
      break
    case 4: // fish
      ctx.fillStyle = '#ff8a2b'
      ctx.beginPath()
      ctx.ellipse(w * 0.45, h * 0.5, w * 0.25, h * 0.18, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(w * 0.68, h * 0.5)
      ctx.lineTo(w * 0.86, h * 0.34)
      ctx.lineTo(w * 0.86, h * 0.66)
      ctx.fill()
      circle(ctx, w * 0.33, h * 0.46, 3, '#111111')
      stroke('#3f8fd6', [
        [0.05, 0.9],
        [0.3, 0.85],
        [0.55, 0.9],
        [0.8, 0.85],
        [0.95, 0.9],
      ])
      break
    default: // dinosaur-ish
      ctx.fillStyle = '#6cbf5a'
      ctx.beginPath()
      ctx.ellipse(w * 0.5, h * 0.6, w * 0.26, h * 0.16, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(w * 0.76, h * 0.38, w * 0.08, h * 0.08, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(w * 0.68, h * 0.4, w * 0.06, h * 0.2)
      ctx.fillRect(w * 0.36, h * 0.66, w * 0.05, h * 0.2)
      ctx.fillRect(w * 0.56, h * 0.66, w * 0.05, h * 0.2)
  }
  ctx.restore()
}

const bulletin: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#3f8fd6'
  ctx.fillRect(0, 0, w, h)
  // scalloped border
  const r = 14
  ctx.fillStyle = '#ffd23f'
  for (let x = r; x < w; x += r * 2) {
    circle(ctx, x, 0, r, '#ffd23f')
    circle(ctx, x, h, r, '#ffd23f')
  }
  for (let y = r; y < h; y += r * 2) {
    circle(ctx, 0, y, r, '#ffd23f')
    circle(ctx, w, y, r, '#ffd23f')
  }
  // cut-out paper letters
  const title = 'OUR ART'
  const cols = [
    '#e8402f',
    '#ffffff',
    '#ff8a2b',
    '#6cbf5a',
    '#ffffff',
    '#ff7eb6',
    '#ffd23f',
  ]
  ctx.font = `900 34px ${SANS}`
  let x = w / 2 - ctx.measureText(title).width / 2
  for (let i = 0; i < title.length; i++) {
    const ch = title[i]
    const cw = ctx.measureText(ch).width
    ctx.save()
    ctx.translate(x + cw / 2, 42)
    ctx.rotate(((i * 37) % 10) / 50 - 0.1)
    text(ctx, ch, 0, 0, 34, cols[i])
    ctx.restore()
    x += cw + 2
  }
  // six drawings, slightly crooked, each with a push pin
  for (let i = 0; i < 6; i++) {
    const cx = 30 + (i % 3) * 160
    const cy = 74 + Math.floor(i / 3) * 88
    ctx.save()
    ctx.translate(cx + 66, cy + 38)
    ctx.rotate(((i * 53) % 9) / 90 - 0.05)
    drawing(ctx, i, -66, -38, 132, 76)
    circle(ctx, 0, -32, 4, ['#e8402f', '#6cbf5a', '#ffd23f'][i % 3])
    ctx.restore()
  }
}

const menu: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#b9bec4'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#1d1d22'
  ctx.fillRect(8, 8, w - 16, h - 16)
  ctx.strokeStyle = 'rgba(255,255,255,0.05)'
  for (let y = 12; y < h - 8; y += 6) {
    ctx.beginPath()
    ctx.moveTo(8, y)
    ctx.lineTo(w - 8, y)
    ctx.stroke()
  }
  text(
    ctx,
    "TODAY'S LUNCH",
    w / 2,
    28,
    18,
    '#ffffff',
    'Courier New, monospace',
    '700',
  )
  ;['PIZZA', 'TATER TOTS', 'CORN', 'PEACHES', 'MILK'].forEach((s, i) =>
    text(
      ctx,
      s,
      w / 2,
      58 + i * 22,
      17,
      '#f4f1e8',
      'Courier New, monospace',
      '700',
    ),
  )
}

const exitSign: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  text(ctx, 'EXIT', w / 2, h / 2 + 2, 34, '#e4251b')
}

const clock: Draw = (ctx, w) => {
  const c = w / 2
  circle(ctx, c, c, c, '#fbfaf3')
  ctx.strokeStyle = '#222222'
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    const r0 = i % 5 ? c - 8 : c - 14
    ctx.lineWidth = i % 5 ? 1 : 3
    ctx.beginPath()
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0)
    ctx.lineTo(c + Math.cos(a) * (c - 4), c + Math.sin(a) * (c - 4))
    ctx.stroke()
  }
  ;[12, 3, 6, 9].forEach((n, i) => {
    const a = (i / 4) * Math.PI * 2 - Math.PI / 2
    text(
      ctx,
      String(n),
      c + Math.cos(a) * (c - 28),
      c + Math.sin(a) * (c - 28),
      16,
      '#222222',
    )
  })
  // quarter to twelve, lunch time
  const hand = (a: number, len: number, width: number, col: string) => {
    ctx.strokeStyle = col
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(c, c)
    ctx.lineTo(c + Math.cos(a) * len, c + Math.sin(a) * len)
    ctx.stroke()
  }
  hand((11.75 / 12) * Math.PI * 2 - Math.PI / 2, c * 0.5, 6, '#222222')
  hand((45 / 60) * Math.PI * 2 - Math.PI / 2, c * 0.75, 4, '#222222')
  hand((12 / 60) * Math.PI * 2 - Math.PI / 2, c * 0.8, 1.5, '#e4251b')
  circle(ctx, c, c, 4, '#222222')
}

const sky: Draw = (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#5fb4ec')
  g.addColorStop(0.75, '#bfe6fb')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  const r = rand(21)
  for (let k = 0; k < 4; k++) {
    const cx = 20 + r() * (w - 40)
    const cy = 24 + r() * 60
    for (let j = 0; j < 5; j++)
      circle(
        ctx,
        cx + (j - 2) * 12,
        cy + (j % 2) * -6,
        12 + (j % 3) * 3,
        '#ffffff',
      )
  }
  // hill and a line of round trees
  ctx.fillStyle = '#8fd36e'
  ctx.fillRect(0, h - 34, w, 34)
  for (let x = -10; x < w + 20; x += 26)
    circle(ctx, x, h - 40 + Math.sin(x) * 4, 18, x % 52 ? '#3f9a4a' : '#56b455')
  ctx.fillStyle = '#3f9a4a'
  ctx.fillRect(0, h - 40, w, 8)
}

const keys: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#fbfaf3'
  ctx.fillRect(0, 0, w, h)
  const n = 26
  const kw = w / n
  ctx.strokeStyle = '#9a968c'
  ctx.lineWidth = 1
  for (let i = 0; i <= n; i++) {
    ctx.beginPath()
    ctx.moveTo(i * kw, 0)
    ctx.lineTo(i * kw, h)
    ctx.stroke()
  }
  ctx.fillStyle = '#1b1b1b'
  for (let i = 0; i < n - 1; i++) {
    if (i % 7 === 2 || i % 7 === 6) continue
    ctx.fillRect((i + 1) * kw - kw * 0.3, 0, kw * 0.6, h * 0.6)
  }
}

const radiator: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#e6dcc4'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#b8ab8e'
  for (let x = 8; x < w - 8; x += 7) ctx.fillRect(x, 10, 3, h - 20)
}

const pet: Draw = (ctx, w, h) => {
  ctx.fillStyle = '#b9c9a0'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#28331f'
  // a round pixel critter with two ears
  const px = [
    '..x....x..',
    '.xxx..xxx.',
    '.xxxxxxxx.',
    'xx.xxxx.xx',
    'xxxxxxxxxx',
    'xxx.xx.xxx',
    '.xxxxxxxx.',
    '..x....x..',
  ]
  const s = 4
  const ox = (w - 10 * s) / 2
  const oy = (h - 8 * s) / 2
  px.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === 'x') ctx.fillRect(ox + x * s, oy + y * s, s, s)
    }),
  )
}

// ---- assembly -------------------------------------------------------------

const REGIONS: Array<[string, number, number, Draw]> = [
  [
    'white',
    32,
    32,
    (ctx, w, h) => ((ctx.fillStyle = '#ffffff'), ctx.fillRect(0, 0, w, h)),
  ],
  ['board', 512, 256, bulletin],
  ['pyramid', 192, 256, pyramid],
  ['handwash', 192, 256, handwash],
  ['read', 192, 256, readPoster],
  ['juice', 128, 224, juiceFront],
  ['juiceSide', 80, 224, juiceSide],
  ['milk', 128, 192, milkFront('#355c9c', 'LOWFAT MILK')],
  ['milkSide', 128, 192, milkSide],
  ['choco', 128, 192, milkFront('#6b3b22', 'CHOCOLATE')],
  ['bag', 128, 192, paperBag('DANNY')],
  ['bag2', 128, 192, paperBag('Jess')],
  ['sky', 256, 192, sky],
  ['menu', 256, 176, menu],
  ['chips', 128, 176, chips],
  ['folder', 128, 160, memphis],
  ['crayons', 96, 128, crayonBox],
  ['tin', 192, 128, spaceTin],
  ['clock', 128, 128, clock],
  ...Array.from(
    { length: 8 },
    (_, i) => [`pog${i}`, 96, 96, pog(i)] as [string, number, number, Draw],
  ),
  ['radiator', 128, 64, radiator],
  ['pet', 64, 64, pet],
  ['exit', 128, 48, exitSign],
  ['keys', 256, 32, keys],
]

export interface Atlas {
  texture: THREE.CanvasTexture
  rect: (name: string) => Rect
  white: [number, number]
}

export function buildAtlas(): Atlas {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, SIZE, SIZE)
  const rects = new Map<string, Rect>()
  // shelf packing, tallest first
  const order = [...REGIONS].sort((a, b) => b[2] - a[2])
  let x = PAD
  let y = PAD
  let shelf = 0
  for (const [name, w, h, draw] of order) {
    if (x + w + PAD > SIZE) {
      x = PAD
      y += shelf + PAD
      shelf = 0
    }
    if (y + h + PAD > SIZE) throw new Error('label atlas is full')
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    draw(ctx, w, h)
    ctx.restore()
    rects.set(name, {
      u0: x / SIZE,
      u1: (x + w) / SIZE,
      v0: 1 - (y + h) / SIZE,
      v1: 1 - y / SIZE,
    })
    x += w + PAD
    shelf = Math.max(shelf, h)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const white = rects.get('white')!
  return {
    texture,
    rect: (name) => {
      const r = rects.get(name)
      if (!r) throw new Error(`no label called ${name}`)
      return r
    },
    white: [(white.u0 + white.u1) / 2, (white.v0 + white.v1) / 2],
  }
}

/** A soft round shadow, drawn under props that don't get real shadows. */
export function blobTexture(): THREE.CanvasTexture {
  const s = 64
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.45, 'rgba(255,255,255,0.75)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  return new THREE.CanvasTexture(c)
}
