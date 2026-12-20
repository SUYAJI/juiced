import * as THREE from 'three'
import type { Atlas } from './atlas'
import type { Batch, Place } from './batch'

// The things on the tables and the floor, each built in its own
// centimeters with its base at y = 0 and its front toward +z.

const HALF_PI = Math.PI / 2

export const C = {
  tray: '#cfd8c4',
  crust: '#e3b46c',
  cheese: '#f6c64f',
  pepperoni: '#b8352a',
  tot: '#d39a45',
  corn: '#f4cf45',
  peach: '#ffad5c',
  cupPlastic: '#f1ede4',
  foil: '#d4d8de',
  white: '#fbfaf5',
  paper: '#fbf8f0',
  kraft: '#c99d6b',
  bread: '#f0d49c',
  crust2: '#c98d4a',
  jelly: '#7a2b5f',
  apple: '#d8342c',
  leaf: '#4c9a3c',
  stem: '#6b4a2e',
  cardboard: '#e8e2d2',
  steel: '#c3c8cd',
  black: '#26262b',
}

// ---- lunch -------------------------------------------------------------------

/** Molded school lunch tray with rectangle pizza, tots, corn and peaches. */
export function lunchTray(b: Batch, variant = 0): void {
  const T = variant % 2 ? '#e8d9b5' : C.tray
  b.rbox(36, 1.4, 26, 0.6, T, { p: [0, 0.7, 0] })
  // rim and dividers
  b.rbox(36, 2.6, 1.2, 0.5, T, { p: [0, 1.3, 12.4] })
  b.rbox(36, 2.6, 1.2, 0.5, T, { p: [0, 1.3, -12.4] })
  b.rbox(1.2, 2.6, 26, 0.5, T, { p: [17.4, 1.3, 0] })
  b.rbox(1.2, 2.6, 26, 0.5, T, { p: [-17.4, 1.3, 0] })
  b.box(0.9, 2.2, 24, T, { p: [1, 1.5, 0] })
  b.box(16, 2.2, 0.9, T, { p: [9.4, 1.5, 0] })
  b.box(0.9, 2.2, 11.4, T, { p: [9.4, 1.5, 6.2] })

  // rectangle pizza with little cubes of pepperoni
  b.rbox(13, 1.3, 9, 0.4, C.crust, { p: [-8, 2.05, -4], r: [0, 0.06, 0] })
  b.box(12, 0.3, 8, C.cheese, { p: [-8, 2.75, -4], r: [0, 0.06, 0] })
  for (let i = 0; i < 9; i++) {
    const x = -12.5 + (i % 3) * 4.3 + ((i * 7) % 3) * 0.4
    const z = -7 + Math.floor(i / 3) * 3 + ((i * 5) % 2) * 0.5
    b.box(0.8, 0.7, 0.8, C.pepperoni, { p: [x, 3.1, z], r: [0, i * 0.7, 0] })
  }
  // chocolate chip cookie
  b.cyl(3, 3, 0.8, '#c98b4a', { p: [-9, 1.8, 6.5] }, 16)
  for (let i = 0; i < 5; i++)
    b.sphere(
      0.35,
      '#4a2a18',
      {
        p: [-9 + Math.cos(i * 2.4) * 1.8, 2.25, 6.5 + Math.sin(i * 2.4) * 1.8],
      },
      6,
      4,
    )
  // tater tots
  for (let i = 0; i < 7; i++) {
    const x = 3.6 + (i % 4) * 3.3
    const z = -9.5 + Math.floor(i / 4) * 3.6
    b.cyl(
      1.1,
      1.1,
      2.6,
      C.tot,
      { p: [x, 2.3, z], r: [0, i * 0.9, HALF_PI] },
      10,
    )
  }
  // corn
  b.sphere(3, C.corn, { p: [5.1, 1.6, 6.2], s: [1.15, 0.38, 1.7] }, 12, 6)
  for (let i = 0; i < 10; i++)
    b.sphere(
      0.45,
      C.corn,
      { p: [3.3 + (i % 4) * 1.2, 2.5, 3 + Math.floor(i / 4) * 2.2] },
      6,
      4,
    )
  // peach cup with the foil peeled back
  b.cyl(3.4, 2.8, 4.2, C.cupPlastic, { p: [13.2, 2.8, 6.2] }, 18)
  b.cyl(3.2, 3.2, 0.3, C.peach, { p: [13.2, 4.7, 6.2] }, 18)
  b.rbox(2.2, 0.7, 1.3, 0.3, '#ff9a3c', { p: [12.6, 5, 5.6], r: [0, 0.5, 0] })
  b.box(6.4, 4.4, 0.06, C.foil, { p: [13.2, 6.4, 2.6], r: [-0.55, 0, 0] })
  // spork in its wrapper on the rim
  b.rbox(1.8, 0.5, 15, 0.24, C.paper, { p: [-14, 2.9, 4], r: [0, 0.2, 0] })
}

/** Half-pint gable-top carton. kind is the atlas label for the front. */
export function milkCarton(
  b: Batch,
  a: Atlas,
  kind: 'milk' | 'choco' = 'milk',
): void {
  const W = 6.4
  const H = 9.6
  const G = 2.6
  b.box(W, H, W, C.white, { p: [0, H / 2, 0] })
  const front = a.rect(kind)
  const side = a.rect('milkSide')
  const o = W / 2 + 0.02
  b.plane(W, H, '#ffffff', { p: [0, H / 2, o] }, front)
  b.plane(W, H, '#ffffff', { p: [0, H / 2, -o], r: [0, Math.PI, 0] }, front)
  b.plane(W, H, '#ffffff', { p: [o, H / 2, 0], r: [0, HALF_PI, 0] }, side)
  b.plane(W, H, '#ffffff', { p: [-o, H / 2, 0], r: [0, -HALF_PI, 0] }, side)
  // gable roof, its triangular ends and the sealed fin
  const slope = Math.atan2(G, W / 2)
  const L = Math.hypot(G, W / 2)
  b.box(W, 0.1, L, C.white, { p: [0, H + G / 2, W / 4], r: [slope, 0, 0] })
  b.box(W, 0.1, L, C.white, { p: [0, H + G / 2, -W / 4], r: [-slope, 0, 0] })
  const tri = new THREE.Shape([
    new THREE.Vector2(-W / 2, 0),
    new THREE.Vector2(W / 2, 0),
    new THREE.Vector2(0, G),
  ])
  b.shape(tri, '#ecebe4', { p: [W / 2 - 0.4, H, 0], r: [0, HALF_PI, 0] })
  b.shape(tri, '#ecebe4', { p: [-W / 2 + 0.4, H, 0], r: [0, -HALF_PI, 0] })
  b.box(W, 1.2, 0.3, C.white, { p: [0, H + G + 0.5, 0] })
}

/** Juice box with its straw in. */
export function juiceBox(b: Batch, a: Atlas): void {
  b.rbox(6, 10.5, 4, 0.3, '#f59a3c', { p: [0, 5.25, 0] })
  b.plane(5.6, 10.1, '#ffffff', { p: [0, 5.25, 2.02] }, a.rect('juice'))
  b.plane(
    5.6,
    10.1,
    '#ffffff',
    { p: [0, 5.25, -2.02], r: [0, Math.PI, 0] },
    a.rect('juice'),
  )
  b.plane(
    3.6,
    10.1,
    '#ffffff',
    { p: [3.02, 5.25, 0], r: [0, HALF_PI, 0] },
    a.rect('juiceSide'),
  )
  b.plane(
    3.6,
    10.1,
    '#ffffff',
    { p: [-3.02, 5.25, 0], r: [0, -HALF_PI, 0] },
    a.rect('juiceSide'),
  )
  b.cyl(0.26, 0.26, 6.5, '#f4f0e6', { p: [1.6, 13, 0], r: [0, 0, -0.22] }, 8)
  b.cyl(0.26, 0.26, 2.2, '#f4f0e6', { p: [2.9, 16.4, 0], r: [0, 0, -1.1] }, 8)
}

export function crumpledWrapper(b: Batch, t: Place): void {
  b.at(t, () => {
    b.cyl(0.32, 0.28, 2.4, C.paper, { p: [0, 0.3, 0], r: [0, 0.3, HALF_PI] }, 6)
    b.cyl(
      0.3,
      0.3,
      2,
      C.paper,
      { p: [1.9, 0.3, 0.6], r: [0, -0.6, HALF_PI] },
      6,
    )
    b.sphere(0.5, C.paper, { p: [0.95, 0.4, 0.2] }, 6, 4)
  })
}

/** Paper lunch bag with a name on it, top folded over. */
export function paperBag(
  b: Batch,
  a: Atlas,
  label: 'bag' | 'bag2' = 'bag',
): void {
  b.box(13, 22, 8, C.kraft, { p: [0, 11, 0] })
  b.plane(12.6, 19, '#ffffff', { p: [0, 10, 4.02] }, a.rect(label))
  b.box(13.2, 3.2, 8.8, '#bf9260', { p: [0, 22.6, 0.6], r: [0.22, 0, 0] })
}

export function sandwich(b: Batch, t: Place): void {
  b.at(t, () => {
    b.rbox(10, 1.1, 10, 0.5, C.crust2, { p: [0, 0.55, 0] })
    b.box(9.4, 0.5, 9.4, C.jelly, { p: [0, 1.25, 0] })
    b.rbox(10, 1.1, 10, 0.5, C.bread, { p: [0, 2, 0] })
    // the baggie's zipper strip
    b.box(11.5, 0.3, 0.5, '#4f8fe8', { p: [0, 0.2, 5.6] })
  })
}

export function apple(b: Batch, t: Place, bitten = false): void {
  b.at(t, () => {
    b.sphere(3.8, C.apple, { p: [0, 3.4, 0], s: [1, 0.9, 1] }, 14, 10)
    b.cyl(0.25, 0.3, 1.6, C.stem, { p: [0, 7.2, 0], r: [0, 0, 0.3] }, 6)
    b.sphere(1, C.leaf, { p: [0.9, 7.4, 0], s: [1.4, 0.3, 0.7] }, 8, 4)
    if (bitten)
      b.sphere(1.8, '#f6eccb', { p: [3.1, 4, 0.8], s: [0.6, 1, 1] }, 10, 6)
  })
}

export function thermos(b: Batch): void {
  b.cyl(3.6, 3.6, 16, '#2f5fbf', { p: [0, 8, 0] }, 18)
  b.cyl(3.4, 3.6, 1, '#e8402f', { p: [0, 0.5, 0] }, 18)
  b.cyl(3.8, 3.8, 4.4, '#e8402f', { p: [0, 18.2, 0] }, 18)
  b.torus(
    3,
    0.5,
    '#26262b',
    { p: [3.6, 9, 0], r: [0, 0, -HALF_PI] },
    Math.PI,
    12,
  )
}

/** Cracker, cheese and lunch meat kit in a yellow tray. */
export function crackerKit(b: Batch): void {
  b.rbox(16, 2.4, 11, 0.6, '#ffd23f', { p: [0, 1.2, 0] })
  for (let i = 0; i < 5; i++)
    b.cyl(
      1.9,
      1.9,
      0.3,
      '#e9c07a',
      { p: [-4.5 + i * 0.6, 2.7, -2.4], r: [0, 0, 1.2] },
      12,
    )
  for (let i = 0; i < 4; i++)
    b.box(3.6, 0.35, 3.6, '#ffb52e', {
      p: [3.6, 2.6 + i * 0.36, -2.4],
      r: [0, i * 0.1, 0],
    })
  for (let i = 0; i < 4; i++)
    b.cyl(2.1, 2.1, 0.25, '#f2a7a2', { p: [3.6, 2.6 + i * 0.27, 2.6] }, 14)
  b.rbox(4.5, 1, 2.4, 0.4, '#e8402f', { p: [-4, 2.9, 2.8] })
}

export function chipBag(b: Batch, a: Atlas, t: Place): void {
  b.at(t, () => {
    b.rbox(13, 2.2, 18, 1, '#e2382f', { p: [0, 1.1, 0] })
    b.plane(
      12,
      16,
      '#ffffff',
      { p: [0, 2.22, 0], r: [-HALF_PI, 0, 0] },
      a.rect('chips'),
    )
    b.box(13.4, 0.4, 1.2, C.foil, { p: [0, 1.1, 9] })
    b.box(13.4, 0.4, 1.2, C.foil, { p: [0, 1.1, -9] })
    for (let i = 0; i < 4; i++)
      b.sphere(
        1.4,
        '#f2c96b',
        { p: [3 + i * 2.2, 0.35, 10 + (i % 2) * 2], s: [1, 0.25, 0.8] },
        8,
        4,
      )
  })
}

export function puddingCup(b: Batch, t: Place): void {
  b.at(t, () => {
    b.cyl(3.4, 2.8, 4.6, '#f7f3ea', { p: [0, 2.3, 0] }, 18)
    b.cyl(3.6, 3.6, 0.25, C.foil, { p: [0, 4.7, 0] }, 18)
    b.cyl(3.0, 3.0, 0.2, '#7a4a2a', { p: [0, 4.85, 0] }, 18)
  })
}

export function fruitSnacks(b: Batch, t: Place): void {
  const cols = ['#e8402f', '#ff8a2b', '#7b3fbf', '#6cbf5a', '#ff7eb6']
  b.at(t, () => {
    b.rbox(7, 0.5, 9, 0.2, '#3f8fd6', { p: [0, 0.25, 0], r: [0, 0.3, 0] })
    for (let i = 0; i < 7; i++)
      b.sphere(
        0.6,
        cols[i % cols.length],
        {
          p: [4 + (i % 3) * 1.4, 0.5, -2 + Math.floor(i / 3) * 1.5],
          s: [1, 0.8, 1],
        },
        8,
        5,
      )
  })
}

// ---- 90s school stuff ----------------------------------------------------

/** A stack of milk caps, a few loose ones, and a metal slammer. */
export function pogs(b: Batch, a: Atlas, t: Place): void {
  b.at(t, () => {
    for (let i = 0; i < 9; i++) {
      const y = 0.07 + i * 0.13
      b.cyl(
        2.1,
        2.1,
        0.13,
        C.cardboard,
        { p: [(i % 3) * 0.08, y, ((i * 7) % 3) * 0.08] },
        20,
      )
    }
    b.disc(
      2.05,
      '#ffffff',
      { p: [0.1, 1.24, 0.1], r: [-HALF_PI, 0, 0.4] },
      a.rect('pog1'),
    )
    const loose: Array<[number, number, number, number]> = [
      [-5.5, 2, 0.8, 0],
      [5, -3.2, 2.1, 2],
      [-1.5, 5.4, 4.2, 5],
      [6.8, 3.4, 1.0, 6],
      [-6.2, -4.6, 3.3, 3],
    ]
    for (const [x, z, r, k] of loose) {
      b.cyl(2.1, 2.1, 0.13, C.cardboard, { p: [x, 0.07, z] }, 20)
      b.disc(
        2.05,
        '#ffffff',
        { p: [x, 0.145, z], r: [-HALF_PI, 0, r] },
        a.rect(`pog${k}`),
      )
    }
    // one landed face down
    b.cyl(2.1, 2.1, 0.13, '#d9d3c2', { p: [2.4, 0.07, -7] }, 20)
    // slammer
    b.cyl(2.2, 2.2, 0.4, '#8d949c', { p: [-3.6, 0.2, -6.4] }, 22)
    b.disc(
      2.15,
      '#ffffff',
      { p: [-3.6, 0.41, -6.4], r: [-HALF_PI, 0, 1] },
      a.rect('pog7'),
    )
  })
}

/** A crayon lying on its side, tip toward +x. */
export function crayon(b: Batch, col: string, t: Place): void {
  b.at(t, () => {
    b.at({ p: [0, 0.45, 0], r: [0, 0, -HALF_PI] }, () => {
      b.cyl(0.45, 0.45, 8, col, {}, 10)
      b.cyl(0.47, 0.47, 6, col, { p: [0, -0.6, 0] }, 10)
      b.cyl(0.49, 0.49, 0.2, C.black, { p: [0, 2.2, 0] }, 10)
      b.cyl(0.49, 0.49, 0.2, C.black, { p: [0, -3.4, 0] }, 10)
      b.cyl(0.12, 0.45, 1.2, col, { p: [0, 4.6, 0] }, 10)
    })
  })
}

export function crayonBox(b: Batch, a: Atlas, t: Place): void {
  b.at(t, () => {
    b.box(9, 2, 12.5, '#2f5fbf', { p: [0, 1, 0] })
    b.plane(
      9,
      12.5,
      '#ffffff',
      { p: [0, 2.01, 0], r: [-HALF_PI, 0, 0] },
      a.rect('crayons'),
    )
  })
}

/** Folded-up note passed in class. */
export function paperFootball(b: Batch, t: Place): void {
  const s = new THREE.Shape([
    new THREE.Vector2(-3.4, -2),
    new THREE.Vector2(3.4, -2),
    new THREE.Vector2(0, 3.6),
  ])
  b.shape(s, C.paper, { ...t, r: [-HALF_PI, 0, t.r?.[1] ?? 0] }, 0.5)
}

export function coin(b: Batch, t: Place): void {
  b.cyl(
    1.2,
    1.2,
    0.18,
    '#c9cdd2',
    { ...t, p: [t.p![0], (t.p![1] ?? 0) + 0.09, t.p![2]] },
    16,
  )
}

export function slapBracelet(b: Batch, col: string, t: Place): void {
  b.at(t, () =>
    b.torus(
      3,
      0.5,
      col,
      { p: [0, 1.1, 0], r: [HALF_PI, 0, 0], s: [1, 1, 2.2] },
      Math.PI * 1.8,
      28,
    ),
  )
}

/** Egg-shaped virtual pet on a keychain, lying face up. */
export function virtualPet(b: Batch, a: Atlas, t: Place): void {
  b.at(t, () => {
    b.at({ p: [0, 1.2, 0], r: [-HALF_PI, 0, 0] }, () => {
      b.sphere(2.2, '#ff9ec7', { s: [1, 1.25, 0.55] }, 16, 10)
      b.rbox(2.2, 2.2, 0.3, 0.3, '#5a5f66', { p: [0, 0.5, 1.08] })
      b.plane(1.6, 1.6, '#ffffff', { p: [0, 0.5, 1.25] }, a.rect('pet'))
      for (let i = -1; i <= 1; i++)
        b.sphere(0.28, '#ffd23f', { p: [i * 0.75, -1.4, 0.95] }, 6, 4)
      b.torus(
        0.7,
        0.14,
        '#c3c8cd',
        { p: [0, 3.1, 0], r: [0, HALF_PI, 0] },
        Math.PI * 2,
        12,
      )
    })
  })
}

export function yoyo(b: Batch, col: string, t: Place): void {
  b.at(t, () => {
    b.cyl(2.6, 2.6, 1.1, col, { p: [0, 0.55, 0] }, 18)
    b.cyl(0.6, 0.6, 0.6, '#eeeeee', { p: [0, 1.4, 0] }, 8)
    b.cyl(2.6, 2.6, 1.1, col, { p: [0, 2.25, 0] }, 18)
    b.torus(
      1.8,
      0.08,
      '#fbf8f0',
      { p: [3.6, 0.1, 1], r: [HALF_PI, 0, 0] },
      Math.PI * 2,
      16,
    )
  })
}

export function scrunchie(b: Batch, col: string, t: Place): void {
  b.at(t, () => {
    b.torus(
      2.4,
      1.1,
      col,
      { p: [0, 1, 0], r: [HALF_PI, 0, 0], s: [1, 1, 0.85] },
      Math.PI * 2,
      18,
    )
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2
      b.sphere(
        1.05,
        col,
        { p: [Math.cos(ang) * 2.4, 1.1, Math.sin(ang) * 2.4] },
        8,
        6,
      )
    }
  })
}

/** Metal lunch tin with a space picture on its sides. */
export function lunchTin(b: Batch, a: Atlas): void {
  b.rbox(20, 15, 9, 1, '#1c2a5e', { p: [0, 7.5, 0] })
  b.plane(18, 12, '#ffffff', { p: [0, 7.5, 4.52] }, a.rect('tin'))
  b.plane(
    18,
    12,
    '#ffffff',
    { p: [0, 7.5, -4.52], r: [0, Math.PI, 0] },
    a.rect('tin'),
  )
  b.torus(4, 0.55, '#d9dde2', { p: [0, 15.2, 0] }, Math.PI, 14)
  b.box(2.4, 1.8, 0.6, '#c3c8cd', { p: [0, 13.5, 4.7] })
}

export function binder(b: Batch, a: Atlas, t: Place): void {
  b.at(t, () => {
    b.rbox(25, 3.2, 30, 0.8, '#7b3fbf', { p: [0, 1.6, 0] })
    b.plane(
      23,
      28,
      '#ffffff',
      { p: [0, 3.22, 0], r: [-HALF_PI, 0, 0] },
      a.rect('folder'),
    )
  })
}

/** 90s color-blocked backpack, leaning back a little. */
export function backpack(
  b: Batch,
  main: string,
  accent: string,
  trim = C.black,
): void {
  b.at({ r: [-0.18, 0, 0] }, () => {
    b.rbox(30, 40, 14, 5, main, { p: [0, 20, 0] })
    b.rbox(30.4, 14, 14.4, 4, accent, { p: [0, 30, 0] })
    b.rbox(24, 16, 6, 3, accent, { p: [0, 12, 8] })
    b.box(18, 0.8, 0.8, trim, { p: [0, 20.4, 11.2] })
    b.torus(3, 0.7, trim, { p: [0, 40, 0] }, Math.PI, 12)
    for (const x of [-7, 7]) b.rbox(5, 34, 2.4, 1, trim, { p: [x, 22, -8] })
  })
}

// ---- floor and room ----------------------------------------------------------

/** Gray utility trash can with a black bag folded over the rim. */
export function trashCan(b: Batch): void {
  b.cyl(28, 25, 76, '#8f9497', { p: [0, 38, 0] }, 24)
  b.torus(
    28,
    1.6,
    '#7c8184',
    { p: [0, 76, 0], r: [HALF_PI, 0, 0] },
    Math.PI * 2,
    24,
  )
  b.cyl(28.8, 28.6, 9, '#1f1f22', { p: [0, 72, 0] }, 24, true)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    b.box(4, 66, 4, '#868b8e', {
      p: [Math.cos(a) * 26.4, 36, Math.sin(a) * 26.4],
      r: [0, -a, 0.04],
    })
  }
  b.sphere(6, C.paper, { p: [4, 77, -6], s: [1, 0.7, 1] }, 8, 6)
  b.rbox(16, 2, 12, 0.6, C.tray, { p: [-6, 78, 4], r: [0.3, 0.4, 0.2] })
}

export function bouncyBall(b: Batch, t: Place): void {
  b.at(t, () => {
    b.sphere(2.2, '#ff3fa4', { p: [0, 2.2, 0] }, 12, 8)
    b.torus(
      2.2,
      0.35,
      '#3df2c3',
      { p: [0, 2.2, 0], r: [0.6, 0.3, 0] },
      Math.PI * 2,
      16,
    )
  })
}

export function pencil(b: Batch, t: Place): void {
  b.at(t, () => {
    b.cyl(0.4, 0.4, 17, '#f5c542', { p: [0, 0.4, 0], r: [0, 0, HALF_PI] }, 6)
    b.cyl(
      0.42,
      0.42,
      1.6,
      '#f29bb0',
      { p: [9, 0.4, 0], r: [0, 0, HALF_PI] },
      10,
    )
    b.cyl(
      0.05,
      0.4,
      1.6,
      '#e7cfa0',
      { p: [-9.3, 0.4, 0], r: [0, 0, HALF_PI] },
      6,
    )
  })
}

export function totOnFloor(b: Batch, t: Place): void {
  b.cyl(
    1.1,
    1.1,
    2.6,
    C.tot,
    { p: [t.p![0], t.p![1] + 1.1, t.p![2]], r: [0, t.r?.[1] ?? 0, HALF_PI] },
    10,
  )
}

export function crumpled(b: Batch, geo: THREE.BufferGeometry, t: Place): void {
  b.geo(geo, C.paper, t)
}
