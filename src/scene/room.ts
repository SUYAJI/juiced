import * as THREE from 'three'
import type { Atlas } from './atlas'
import { Batch, seeded, type Place, type Rect, type V3 } from './batch'
import * as P from './props'

// Lays out the cafeteria: three long tables with stools, the lunch
// clutter on them and on the floor, a stage at the far end, the serving
// line, windows, doors and posters. Centimeters; the lunchbox sits at the
// origin on the middle table, whose top is at y = 0.

export const FLOOR_Y = -65 // a kids' table is about 65 cm tall
export const CEILING_Y = FLOOR_Y + 300
export const ROOM = { minX: -700, maxX: 700, minZ: -600, maxZ: 700 }

export const COLORS = {
  wall: '#efe4cd',
  stripe: '#ec8a72',
  teal: '#3fa6a0',
  tileA: '#f1e8d6',
  tileB: '#a9d6bd',
  edge: '#7b5537',
  ceiling: '#f6f1e6',
  base: '#5b4636',
  steel: '#c3c8cd',
  curtain: '#7c1f2e',
  curtain2: '#922a3b',
  door: '#4a7fa8',
}

/** Props closer than this to the lunchbox get real shadows. */
export const NEAR_R = 48
const HALF_PI = Math.PI / 2
const FULL: Rect = { u0: 0, v0: 0, u1: 1, v1: 1 }
const TABLE_DEPTH = 76
const TABLE_LENGTH = 360
export const TABLE_ZS = [-10, -300, 320]

export interface RoomGeometry {
  /** Lit, near the lunchbox: casts and receives shadows. */
  near: THREE.BufferGeometry
  /** Lit, everything else. */
  far: THREE.BufferGeometry
  /** Brushed steel. */
  metal: THREE.BufferGeometry
  /** Unlit: lights, the sky through the windows, the exit sign. */
  unlit: THREE.BufferGeometry
  /** Soft round shadows on the table and floor. */
  blobs: THREE.BufferGeometry
  /** Wood-grain table tops. */
  tops: THREE.BufferGeometry
}

interface Kit {
  near: Batch
  far: Batch
  metal: Batch
  unlit: Batch
  blobs: Batch
  tops: Batch
  a: Atlas
}

/** Runs fn with t applied to every batch, for props that span several. */
function atAll(k: Kit, t: Place, fn: () => void) {
  const bs = [k.near, k.far, k.metal, k.unlit, k.blobs, k.tops]
  const run = (i: number): void =>
    i === bs.length ? fn() : bs[i].at(t, () => run(i + 1))
  run(0)
}

function blob(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  ry = 0,
) {
  k.blobs.plane(
    w,
    d,
    '#000000',
    { p: [x, y + 0.15, z], r: [-HALF_PI, 0, ry] },
    FULL,
  )
}

/**
 * Puts a prop at p turned ry around y. Near the lunchbox it goes in the
 * batch with real shadows; elsewhere it gets a soft blob underneath.
 */
function put(
  k: Kit,
  p: V3,
  ry: number,
  build: (b: Batch) => void,
  shadow?: [number, number],
) {
  const near = p[1] > -1 && Math.hypot(p[0], p[2]) < NEAR_R
  const b = near ? k.near : k.far
  b.at({ p, r: [0, ry, 0] }, () => build(b))
  if (!near && shadow) blob(k, p[0], p[1], p[2], shadow[0], shadow[1], ry)
}

function crumpleGeometry(seed: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(4, 1)
  const pos = g.attributes.position
  const r = seeded(seed)
  const seen = new Map<string, number>()
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`
    let s = seen.get(key)
    if (s === undefined) {
      s = 0.72 + r() * 0.5
      seen.set(key, s)
    }
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s)
  }
  g.computeVertexNormals()
  return g
}

// ---- tables -----------------------------------------------------------------

function table(k: Kit, z: number) {
  const L = TABLE_LENGTH
  const D = TABLE_DEPTH
  const f = k.far
  k.tops.plane(
    L - 1.2,
    D - 1.2,
    '#ffffff',
    { p: [0, 0, z], r: [-HALF_PI, 0, 0] },
    FULL,
  )
  f.box(L, 3.1, D, COLORS.edge, { p: [0, -1.65, z] })
  // folding legs at each end, a beam for the stool arms
  for (const side of [-1, 1])
    for (const s of [-1, 1])
      f.cyl(
        1.6,
        1.6,
        -FLOOR_Y - 2,
        COLORS.teal,
        {
          p: [side * (L / 2 - 30), FLOOR_Y / 2 - 1.5, z + s * 22],
          r: [s * 0.32, 0, 0],
        },
        10,
      )
  f.box(L - 60, 4, 4, COLORS.teal, { p: [0, FLOOR_Y + 30, z] })
  // round stools on arms, both sides
  const seatY = FLOOR_Y + 40
  for (let x = -L / 2 + 40; x <= L / 2 - 40; x += 60)
    for (const s of [-1, 1]) {
      const sz = z + s * (D / 2 + 24)
      f.cyl(15, 15, 4, COLORS.teal, { p: [x, seatY - 2, sz] }, 22)
      f.cyl(14.2, 14.2, 0.6, '#36918c', { p: [x, seatY + 0.3, sz] }, 22)
      // a post under the seat, then an arm all the way in to the beam
      const reach = D / 2 + 24
      k.metal.cyl(1.5, 1.5, 9, COLORS.steel, { p: [x, seatY - 7.5, sz] }, 8)
      k.metal.box(3, 3, reach + 1.5, COLORS.steel, {
        p: [x, seatY - 10, z + (s * reach) / 2],
      })
      k.metal.box(5, 5, 5, COLORS.steel, { p: [x, seatY - 10, z + s * 2.5] })
      blob(k, x, FLOOR_Y, sz, 40, 40)
    }
  blob(k, 0, FLOOR_Y, z, L + 40, D + 70)
}

/** One kid's lunch at a seat. s is +1 for the front side, -1 for the back. */
function lunchSpot(
  k: Kit,
  x: number,
  z: number,
  s: number,
  kind: number,
  seed: number,
) {
  const r = seeded(seed)
  const face = s > 0 ? 0 : Math.PI
  const jitter = () => (r() - 0.5) * 0.5
  const a = k.a
  switch (kind % 5) {
    case 0:
      put(k, [x, 0, z], face + jitter(), (b) => P.lunchTray(b, seed), [44, 34])
      put(
        k,
        [x + 24, 0, z - s * 8],
        jitter() * 3,
        (b) => P.milkCarton(b, a, r() > 0.5 ? 'milk' : 'choco'),
        [9, 9],
      )
      break
    case 1:
      put(
        k,
        [x, 0, z - s * 6],
        face + jitter(),
        (b) => P.paperBag(b, a, r() > 0.5 ? 'bag' : 'bag2'),
        [18, 12],
      )
      put(
        k,
        [x + 14, 0, z + s * 4],
        0,
        (b) => P.sandwich(b, { r: [0, jitter(), 0] }),
        [14, 14],
      )
      put(
        k,
        [x - 14, 0, z + s * 6],
        r() * 6,
        (b) => P.apple(b, {}, r() > 0.5),
        [9, 9],
      )
      break
    case 2:
      put(
        k,
        [x, 0, z - s * 4],
        face + jitter(),
        (b) => P.lunchTin(b, a),
        [26, 14],
      )
      put(k, [x + 18, 0, z + s * 6], 0, (b) => P.thermos(b), [10, 10])
      break
    case 3:
      put(k, [x, 0, z], face + jitter(), (b) => P.crackerKit(b), [20, 15])
      put(
        k,
        [x + 15, 0, z - s * 6],
        face + jitter(),
        (b) => P.juiceBox(b, a),
        [9, 7],
      )
      P.crumpledWrapper(k.far, {
        p: [x - 12, 0, z + s * 5],
        r: [0, r() * 6, 0],
      })
      break
    default:
      put(
        k,
        [x, 0, z],
        face + jitter(),
        (b) => P.lunchTray(b, seed + 1),
        [44, 34],
      )
      put(
        k,
        [x - 26, 0, z - s * 10],
        face,
        (b) => P.binder(b, a, { r: [0, jitter(), 0] }),
        [30, 34],
      )
  }
}

function otherTables(k: Kit) {
  const r = seeded(77)
  for (const z of TABLE_ZS.slice(1)) {
    let kind = Math.floor(r() * 5)
    for (const x of [-130, -45, 40, 125]) {
      const s = r() > 0.5 ? 1 : -1
      lunchSpot(
        k,
        x + (r() - 0.5) * 20,
        z + s * 18,
        s,
        kind++,
        Math.floor(r() * 1000),
      )
    }
  }
}

// ---- the lunchbox's own table ------------------------------------------------

function ourTable(k: Kit, crumple: THREE.BufferGeometry) {
  const a = k.a
  // Sky's lunch, around the lunchbox
  put(k, [38, 0, 6], -0.12, (b) => P.lunchTray(b))
  put(k, [-29, 0, 12], 0.5, (b) => P.milkCarton(b, a))
  put(k, [-36, 0, -14], -0.3, (b) => P.juiceBox(b, a))
  P.crumpledWrapper(k.near, { p: [-44, 0, -2], r: [0, 0.8, 0] })
  P.pencil(k.near, { p: [6, 0, 22], r: [0, 0.35, 0] })
  k.near.rbox(4.6, 1.2, 2.2, 0.3, '#f7b8c4', {
    p: [-12, 0.6, 22],
    r: [0, -0.4, 0],
  })
  P.crumpled(k.near, crumple, { p: [22, 1.4, 26], s: [1.1, 0.4, 0.9] })
  for (const [x, z] of [
    [-22, 20],
    [-19.5, 23.5],
    [-24.5, 25],
  ])
    P.coin(k.near, { p: [x, 0, z] })
  // a milk cap game in progress behind and to the left
  P.pogs(k.far, a, { p: [-50, 0, -30], r: [0, 0.4, 0] })
  blob(k, -50, 0, -30, 22, 22)
  // crayons, out of their box
  P.crayon(k.near, '#e8402f', { p: [18, 0, -31], r: [0, 0.5, 0] })
  P.crayon(k.near, '#3f8fd6', { p: [22, 0, -27], r: [0, -0.3, 0] })
  P.crayon(k.near, '#6cbf5a', { p: [27, 0, -33], r: [0, 1.4, 0] })
  P.crayonBox(k.near, a, { p: [33, 0, -38], r: [0, 0.25, 0] })
  P.fruitSnacks(k.near, { p: [42, 0, -24], r: [0, -0.5, 0] })
  // within reach but outside the shadowed patch
  P.virtualPet(k.far, a, { p: [-52, 0, 12], r: [0, 0.9, 0] })
  blob(k, -52, 0, 12, 7, 8)
  P.paperFootball(k.far, { p: [62, 0, -22], r: [0, 0.6, 0] })
  P.slapBracelet(k.far, '#ff3fa4', { p: [64, 0, 25], r: [0, 0.4, 0] })
  blob(k, 64, 0, 25, 9, 9)
  put(k, [70, 0, -6], 0, (b) => P.puddingCup(b, {}), [9, 9])
  P.chipBag(k.far, a, { p: [-74, 0, -10], r: [0, 0.35, 0] })
  blob(k, -74, 0, -10, 18, 22, 0.35)
  P.yoyo(k.far, '#e8402f', { p: [-74, 0, 20], r: [0, 0, 0] })
  blob(k, -74, 0, 20, 8, 8)
  P.scrunchie(k.far, '#8e4fd6', { p: [84, 0, -32] })
  blob(k, 84, 0, -32, 9, 9)
  // along the back edge, in line with the lunchbox from the front
  P.paperFootball(k.far, { p: [-20, 0, -42], r: [0, 2.2, 0] })
  k.far.at({ p: [-33, 0, -40] }, () => {
    k.far.cyl(2.1, 2.1, 0.13, P.C.cardboard, { p: [0, 0.07, 0] }, 20)
    k.far.disc(
      2.05,
      '#ffffff',
      { p: [0, 0.14, 0], r: [-HALF_PI, 0, 2] },
      a.rect('pog6'),
    )
  })
  P.coin(k.far, { p: [-8, 0, -44] })
  // other kids at the far ends of the table
  lunchSpot(k, -132, -30, -1, 1, 11)
  put(k, [-112, 0, -14], 0.3, (b) => P.milkCarton(b, a, 'choco'), [9, 9])
  lunchSpot(k, 130, -28, -1, 3, 12)
  put(k, [112, 0, -38], 0, (b) => P.thermos(b), [10, 10])
  put(k, [-150, 0, 14], 0.15, (b) => P.lunchTin(b, a), [26, 14])
  lunchSpot(k, 140, 16, 1, 0, 13)
}

function floorClutter(k: Kit, crumple: THREE.BufferGeometry) {
  const F = FLOOR_Y
  const a = k.a
  put(
    k,
    [-50, F, 80],
    0.5,
    (b) => P.backpack(b, '#2ec4b6', '#7b3fbf'),
    [38, 26],
  )
  put(
    k,
    [72, F, -94],
    2.7,
    (b) => P.backpack(b, '#e8402f', '#1c2a5e', '#f4f1e8'),
    [38, 26],
  )
  put(
    k,
    [-150, F, -330],
    0.2,
    (b) => P.backpack(b, '#ffd23f', '#3f8fd6'),
    [38, 26],
  )
  put(
    k,
    [110, F, 360],
    3.4,
    (b) => P.backpack(b, '#ff7eb6', '#2ec4b6'),
    [38, 26],
  )
  P.totOnFloor(k.far, { p: [12, F, 64], r: [0, 0.4, 0] })
  P.totOnFloor(k.far, { p: [17, F, 68], r: [0, 1.6, 0] })
  k.far.at({ p: [32, F, 72] }, () => {
    k.far.cyl(2.1, 2.1, 0.13, P.C.cardboard, { p: [0, 0.07, 0] }, 20)
    k.far.disc(
      2.05,
      '#ffffff',
      { p: [0, 0.14, 0], r: [-HALF_PI, 0, 1] },
      a.rect('pog4'),
    )
  })
  P.pencil(k.far, { p: [-96, F, 42], r: [0, 1.2, 0] })
  P.bouncyBall(k.far, { p: [-122, F, 66] })
  blob(k, -122, F, 66, 7, 7)
  P.crumpled(k.far, crumple, { p: [8, F + 2, -100], s: [1, 0.5, 1] })
  P.crumpledWrapper(k.far, { p: [60, F, 58], r: [0, 2, 0] })
  P.coin(k.far, { p: [-30, F, 92] })
  P.crumpled(k.far, crumple, {
    p: [-60, F + 2, -330],
    s: [1.1, 0.5, 0.9],
    r: [0, 1, 0],
  })
  P.totOnFloor(k.far, { p: [60, F, 280], r: [0, 2.2, 0] })
  // under the back of the table, where a phone screen looks past the bag
  P.totOnFloor(k.far, { p: [-48, F, -60], r: [0, 0.9, 0] })
  P.pencil(k.far, { p: [-40, F, -108], r: [0, 0.7, 0] })
  P.crumpled(k.far, crumple, { p: [-15, F + 2, -112], s: [0.9, 0.5, 1] })
  k.far.at({ p: [-56, F, -95] }, () => {
    k.far.cyl(2.1, 2.1, 0.13, P.C.cardboard, { p: [0, 0.07, 0] }, 20)
    k.far.disc(
      2.05,
      '#ffffff',
      { p: [0, 0.14, 0], r: [-HALF_PI, 0, 0.5] },
      a.rect('pog2'),
    )
  })
  for (const z of TABLE_ZS)
    for (const x of [-228, 228]) {
      put(k, [x, F, z], x * 0.01 + z, (b) => P.trashCan(b), [70, 70])
    }
}

// ---- the room ----------------------------------------------------------------

function walls(k: Kit) {
  const f = k.far
  const W = ROOM.maxX - ROOM.minX
  const Lz = ROOM.maxZ - ROOM.minZ
  const cz = (ROOM.minZ + ROOM.maxZ) / 2
  const stripeY = FLOOR_Y + 130
  // coral stripe and dark rubber cove base, all the way round
  const sides: Array<[V3, number, number]> = [
    [[0, 0, ROOM.minZ + 0.6], 0, W],
    [[0, 0, ROOM.maxZ - 0.6], Math.PI, W],
    [[ROOM.minX + 0.6, 0, cz], HALF_PI, Lz],
    [[ROOM.maxX - 0.6, 0, cz], -HALF_PI, Lz],
  ]
  for (const [p, ry, span] of sides) {
    f.plane(span, 18, COLORS.stripe, {
      p: [p[0], stripeY, p[2]],
      r: [0, ry, 0],
    })
    f.at({ p: [p[0], FLOOR_Y, p[2]], r: [0, ry, 0] }, () =>
      f.box(span, 10, 1.6, COLORS.base, { p: [0, 5, 0.4] }),
    )
  }
  // ceiling and its light panels
  f.plane(W, Lz, COLORS.ceiling, { p: [0, CEILING_Y, cz], r: [HALF_PI, 0, 0] })
  for (const x of [-450, -150, 150, 450])
    for (const z of [-400, -100, 200, 500])
      k.unlit.plane(60, 120, '#ffffff', {
        p: [x, CEILING_Y - 0.5, z],
        r: [HALF_PI, 0, 0],
      })
}

function stage(k: Kit) {
  const f = k.far
  const Z = ROOM.minZ
  const top = FLOOR_Y + 80
  // platform and apron
  f.box(440, 80, 120, '#8a5a36', { p: [0, FLOOR_Y + 40, Z + 60] })
  f.box(442, 2.5, 122, '#c99a62', { p: [0, top + 1.25, Z + 60] })
  f.box(442, 5, 2.5, '#5e3b22', { p: [0, top - 2, Z + 121] })
  for (let i = 0; i < 3; i++)
    f.box(80, 26 * (i + 1), 32, '#a87447', {
      p: [262, FLOOR_Y + 13 * (i + 1), Z + 104 - i * 30],
    })
  // proscenium
  const frame = '#e0d2b4'
  f.box(40, 220, 12, frame, { p: [-212, top + 110, Z + 6] })
  f.box(40, 220, 12, frame, { p: [212, top + 110, Z + 6] })
  f.box(464, 40, 12, frame, { p: [0, top + 230, Z + 6] })
  // closed curtains: rows of soft folds, a valance and gold fringe
  for (let x = -184; x <= 184; x += 15.4) {
    const i = Math.round((x + 184) / 15.4)
    const split = Math.abs(x) < 8 ? 0.6 : 0
    f.cyl(
      8.6,
      8.6,
      206,
      i % 2 ? COLORS.curtain : COLORS.curtain2,
      { p: [x + (x < 0 ? -split : split), top + 103, Z + 3] },
      10,
    )
  }
  f.box(390, 32, 8, COLORS.curtain2, { p: [0, top + 196, Z + 9] })
  f.box(390, 4, 8.6, '#d9a43c', { p: [0, top + 179, Z + 9] })
  blob(k, 0, FLOOR_Y, Z + 125, 460, 30)

  // upright piano in front of stage left, with its bench
  f.at({ p: [-270, FLOOR_Y, Z + 160], r: [0, 0.18, 0] }, () => {
    f.box(150, 118, 56, '#6b3f26', { p: [0, 59, 0] })
    f.box(154, 4, 60, '#5a3420', { p: [0, 120, 0] })
    f.box(150, 7, 24, '#5a3420', { p: [0, 70, 38] })
    f.plane(
      146,
      20,
      '#ffffff',
      { p: [0, 73.6, 38], r: [-HALF_PI, 0, 0] },
      k.a.rect('keys'),
    )
    f.box(146, 32, 2, '#7a4a2e', { p: [0, 96, 28.5] })
    for (const x of [-68, 68]) f.box(8, 66, 8, '#5a3420', { p: [x, 33, 46] })
    f.box(80, 4, 34, '#6b3f26', { p: [0, 48, 82] })
    for (const x of [-34, 34])
      for (const z of [-13, 13])
        f.box(4, 46, 4, '#5a3420', { p: [x, 23, 82 + z] })
  })
  blob(k, -270, FLOOR_Y, Z + 185, 190, 140, 0.18)
}

function backWall(k: Kit) {
  const f = k.far
  const Z = ROOM.minZ
  // bulletin board with a metal trim
  f.plane(
    230,
    115,
    '#ffffff',
    { p: [-400, FLOOR_Y + 150, Z + 1.4] },
    k.a.rect('board'),
  )
  for (const [w, h, x, y] of [
    [236, 3, -400, FLOOR_Y + 208],
    [236, 3, -400, FLOOR_Y + 92],
    [3, 118, -518, FLOOR_Y + 150],
    [3, 118, -282, FLOOR_Y + 150],
  ])
    k.metal.box(w, h, 2, COLORS.steel, { p: [x, y, Z + 1.5] })
  // clock
  f.cyl(
    18,
    18,
    3,
    '#3f4a4c',
    { p: [310, FLOOR_Y + 235, Z + 2], r: [HALF_PI, 0, 0] },
    28,
  )
  f.disc(
    16,
    '#ffffff',
    { p: [310, FLOOR_Y + 235, Z + 3.6] },
    k.a.rect('clock'),
    28,
  )
  doors(k, [500, Z], 0)
}

/** Double doors with push bars and an exit sign, centered at (x, z) on a wall. */
function doors(k: Kit, at: [number, number], ry: number) {
  const f = k.far
  atAll(k, { p: [at[0], FLOOR_Y, at[1]], r: [0, ry, 0] }, () => {
    f.box(196, 224, 3, '#d8ccb0', { p: [0, 112, 1.5] })
    for (const x of [-45, 45]) {
      f.box(88, 212, 4, COLORS.door, { p: [x, 106, 3] })
      f.plane(24, 50, '#bfe3f5', { p: [x + (x < 0 ? 14 : -14), 150, 5.1] })
      k.metal.box(70, 5, 5, COLORS.steel, { p: [x, 100, 7] })
    }
    f.box(34, 15, 6, '#f4f2ec', { p: [0, 238, 3] })
    k.unlit.plane(30, 11, '#ffffff', { p: [0, 238, 6.1] }, k.a.rect('exit'))
  })
}

function servingLine(k: Kit) {
  const f = k.far
  const m = k.metal
  const X = ROOM.maxX
  const z0 = -380
  const z1 = 40
  const zc = (z0 + z1) / 2
  const len = z1 - z0
  m.box(70, 86, len, COLORS.steel, { p: [X - 37, FLOOR_Y + 43, zc] })
  m.box(76, 3, len + 4, '#b5bbc1', { p: [X - 38, FLOOR_Y + 87.5, zc] })
  // food wells
  const food = ['#e3b46c', '#d39a45', '#f4cf45', '#ffad5c']
  food.forEach((c, i) => {
    const z = z0 + 60 + i * 95
    m.box(50, 4, 62, '#9aa1a8', { p: [X - 40, FLOOR_Y + 89, z] })
    f.box(46, 2, 56, c, { p: [X - 40, FLOOR_Y + 90.5, z] })
  })
  // tray slide
  for (const y of [82, 87])
    m.cyl(
      1.4,
      1.4,
      len,
      COLORS.steel,
      { p: [X - 82, FLOOR_Y + y, zc], r: [HALF_PI, 0, 0] },
      8,
    )
  for (let z = z0 + 20; z < z1; z += 100)
    m.box(6, 6, 3, COLORS.steel, { p: [X - 76, FLOOR_Y + 84, z] })
  // sneeze guard posts and shelf
  for (let z = z0 + 10; z <= z1 - 10; z += 100)
    m.cyl(1.2, 1.2, 46, COLORS.steel, { p: [X - 62, FLOOR_Y + 112, z] }, 8)
  m.box(26, 2, len, '#d5d9dd', { p: [X - 56, FLOOR_Y + 135, zc] })
  blob(k, X - 50, FLOOR_Y, zc, 110, len + 30)
  // menu board on the wall above
  f.plane(
    150,
    103,
    '#ffffff',
    { p: [X - 1.2, FLOOR_Y + 200, zc], r: [0, -HALF_PI, 0] },
    k.a.rect('menu'),
  )
  // cart with a stack of trays
  m.box(50, 70, 40, COLORS.steel, { p: [X - 60, FLOOR_Y + 35, z1 + 50] })
  for (let i = 0; i < 12; i++)
    f.rbox(36, 1.5, 26, 0.5, P.C.tray, {
      p: [X - 60, FLOOR_Y + 71 + i * 1.6, z1 + 50],
      r: [0, (i % 3) * 0.02, 0],
    })
  blob(k, X - 60, FLOOR_Y, z1 + 50, 70, 60)
  // milk cooler
  f.box(80, 84, 110, '#f3f3f0', { p: [X - 50, FLOOR_Y + 42, z1 + 150] })
  f.box(82, 6, 112, '#3f6fb5', { p: [X - 50, FLOOR_Y + 86, z1 + 150] })
  f.box(2, 20, 60, '#3f6fb5', { p: [X - 91, FLOOR_Y + 55, z1 + 150] })
  blob(k, X - 50, FLOOR_Y, z1 + 150, 100, 130)
  // posters further along
  f.plane(
    76,
    101,
    '#ffffff',
    { p: [X - 1, FLOOR_Y + 160, 360], r: [0, -HALF_PI, 0] },
    k.a.rect('pyramid'),
  )
  f.plane(
    76,
    101,
    '#ffffff',
    { p: [X - 1, FLOOR_Y + 160, 500], r: [0, -HALF_PI, 0] },
    k.a.rect('handwash'),
  )
}

function snowflake(seed: number): THREE.Shape {
  const r = seeded(seed)
  const pts: THREE.Vector2[] = []
  const arms = 6
  for (let i = 0; i < arms * 4; i++) {
    const a = (i / (arms * 4)) * Math.PI * 2
    const k = i % 4
    const rad = k === 0 ? 1 : k === 2 ? 0.55 + r() * 0.15 : 0.32 + r() * 0.1
    pts.push(new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad))
  }
  return new THREE.Shape(pts)
}

function leftWall(k: Kit) {
  const f = k.far
  const X = ROOM.minX
  const flakes = [snowflake(1), snowflake(2), snowflake(3)]
  ;[-300, 0, 300].forEach((z, i) => {
    atAll(k, { p: [X, FLOOR_Y + 170, z], r: [0, HALF_PI, 0] }, () => {
      k.unlit.plane(168, 108, '#ffffff', { p: [0, 0, 0.8] }, k.a.rect('sky'))
      const white = '#f7f5ef'
      f.box(180, 6, 6, white, { p: [0, 57, 3] })
      f.box(180, 6, 6, white, { p: [0, -57, 3] })
      f.box(6, 120, 6, white, { p: [-87, 0, 3] })
      f.box(6, 120, 6, white, { p: [87, 0, 3] })
      f.box(3, 110, 3, white, { p: [0, 0, 2.5] })
      f.box(170, 3, 3, white, { p: [0, 12, 2.5] })
      f.box(194, 4, 16, white, { p: [0, -61, 7] })
      // paper snowflakes taped to the glass
      for (let j = 0; j < 3; j++)
        f.shape(flakes[(i + j) % 3], '#ffffff', {
          p: [-55 + j * 52, ((i + j) % 2) * 26 - 12, 1.2],
          s: 9 + ((i * 3 + j) % 3) * 3,
          r: [0, 0, j],
        })
      // radiator under the sill
      f.box(150, 55, 22, '#e6dcc4', { p: [0, -142.5, 11] })
      f.plane(
        146,
        50,
        '#ffffff',
        { p: [0, -142.5, 22.1] },
        k.a.rect('radiator'),
      )
    })
  })
  // drinking fountain and a fire alarm between the windows
  k.metal.at({ p: [X, FLOOR_Y, -150], r: [0, HALF_PI, 0] }, () => {
    k.metal.box(40, 28, 32, COLORS.steel, { p: [0, 80, 16] })
    k.metal.box(32, 3, 26, '#dfe3e7', { p: [0, 95, 18] })
    k.metal.box(10, 40, 10, '#aab0b6', { p: [0, 48, 6] })
  })
  f.box(4, 14, 10, '#e4251b', { p: [X + 2, FLOOR_Y + 130, 150] })
}

function frontWall(k: Kit) {
  const f = k.far
  const Z = ROOM.maxZ
  doors(k, [-350, Z], Math.PI)
  f.plane(
    90,
    120,
    '#ffffff',
    { p: [150, FLOOR_Y + 155, Z - 1.2], r: [0, Math.PI, 0] },
    k.a.rect('read'),
  )
  // mop bucket and a wet floor sign in the corner
  f.at({ p: [560, FLOOR_Y, 600], r: [0, 0.6, 0] }, () => {
    f.cyl(22, 19, 32, '#ffd23f', { p: [0, 18, 0] }, 18)
    f.box(16, 30, 26, '#3a3d42', { p: [20, 40, 0] })
    f.cyl(1.4, 1.4, 120, '#d8c49a', { p: [-4, 70, -6], r: [0.15, 0, -0.12] }, 8)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        f.cyl(
          1.2,
          1,
          12,
          '#eeeae0',
          { p: [-12 + i * 2.6, 32, -10 + j * 2.6], r: [0.1 * i, 0, 0.1 * j] },
          5,
        )
  })
  f.at({ p: [500, FLOOR_Y, 560], r: [0, -0.4, 0] }, () => {
    for (const s of [-1, 1]) {
      f.box(30, 62, 1.2, '#ffd23f', { p: [0, 31, s * 9], r: [s * 0.28, 0, 0] })
      f.box(26, 6, 1.4, '#26262b', { p: [0, 40, s * 9.6], r: [s * 0.28, 0, 0] })
    }
  })
  blob(k, 540, FLOOR_Y, 585, 110, 80, 0.4)
}

export function buildRoom(atlas: Atlas): RoomGeometry {
  const white = atlas.white
  const k: Kit = {
    near: new Batch(white),
    far: new Batch(white),
    metal: new Batch(white),
    unlit: new Batch(white),
    blobs: new Batch(white),
    tops: new Batch(white),
    a: atlas,
  }
  const crumple = crumpleGeometry(3)
  for (const z of TABLE_ZS) table(k, z)
  ourTable(k, crumple)
  otherTables(k)
  floorClutter(k, crumple)
  walls(k)
  stage(k)
  backWall(k)
  servingLine(k)
  leftWall(k)
  frontWall(k)
  crumple.dispose()
  return {
    near: k.near.build(),
    far: k.far.build(),
    metal: k.metal.build(),
    unlit: k.unlit.build(),
    blobs: k.blobs.build(),
    tops: k.tops.build(),
  }
}
