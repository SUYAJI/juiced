import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Collects lots of small static shapes into one geometry with per-vertex
// colors, so a room full of props costs a single draw call. Shapes are
// placed with a transform stack, so a prop can be built in its own
// coordinates and then dropped anywhere with at().

export type V3 = [number, number, number]

export interface Place {
  p?: V3
  r?: V3
  s?: V3 | number
}

/** A region of the label atlas, in UV space (v up). */
export interface Rect {
  u0: number
  v0: number
  u1: number
  v1: number
}

const euler = new THREE.Euler()
const quat = new THREE.Quaternion()
const v = new THREE.Vector3()
const n = new THREE.Vector3()
const color = new THREE.Color()

export function matrix(t: Place = {}): THREE.Matrix4 {
  const s = t.s === undefined ? 1 : t.s
  const sv = typeof s === 'number' ? [s, s, s] : s
  euler.set(...(t.r ?? [0, 0, 0]))
  quat.setFromEuler(euler)
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...(t.p ?? [0, 0, 0])),
    quat,
    new THREE.Vector3(sv[0], sv[1], sv[2]),
  )
}

export class Batch {
  private pos: number[] = []
  private nor: number[] = []
  private uv: number[] = []
  private col: number[] = []
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()]
  /** UV of a plain white spot in the atlas, used by unlabeled shapes. */
  private white: [number, number]

  constructor(white: [number, number] = [0, 0]) {
    this.white = white
  }

  /** Runs fn with t applied on top of the current transform. */
  at(t: Place, fn: () => void): void {
    this.stack.push(this.top().clone().multiply(matrix(t)))
    fn()
    this.stack.pop()
  }

  private top(): THREE.Matrix4 {
    return this.stack[this.stack.length - 1]
  }

  /** Adds a geometry (which is left untouched and can be disposed after). */
  geo(
    g: THREE.BufferGeometry,
    c: THREE.ColorRepresentation,
    t?: Place,
    rect?: Rect,
  ): void {
    const m = this.top().clone().multiply(matrix(t))
    const nm = new THREE.Matrix3().getNormalMatrix(m)
    const src = g.index ? g.toNonIndexed() : g
    const P = src.attributes.position
    const N = src.attributes.normal
    const U = src.attributes.uv
    color.set(c)
    // a mirrored transform flips the winding: walk each triangle backwards
    const flip = m.determinant() < 0
    for (let i = 0; i < P.count; i++) {
      const k = flip ? i - (i % 3) + (2 - (i % 3)) : i
      v.fromBufferAttribute(P, k).applyMatrix4(m)
      this.pos.push(v.x, v.y, v.z)
      n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize()
      this.nor.push(n.x, n.y, n.z)
      if (rect && U) {
        this.uv.push(
          rect.u0 + U.getX(k) * (rect.u1 - rect.u0),
          rect.v0 + U.getY(k) * (rect.v1 - rect.v0),
        )
      } else this.uv.push(this.white[0], this.white[1])
      this.col.push(color.r, color.g, color.b)
    }
    if (src !== g) src.dispose()
  }

  private once(
    g: THREE.BufferGeometry,
    c: THREE.ColorRepresentation,
    t?: Place,
    rect?: Rect,
  ) {
    this.geo(g, c, t, rect)
    g.dispose()
  }

  box(
    w: number,
    h: number,
    d: number,
    c: THREE.ColorRepresentation,
    t?: Place,
    rect?: Rect,
  ) {
    this.once(new THREE.BoxGeometry(w, h, d), c, t, rect)
  }

  /** Rounded box; r is the corner radius. */
  rbox(
    w: number,
    h: number,
    d: number,
    r: number,
    c: THREE.ColorRepresentation,
    t?: Place,
  ) {
    this.once(
      new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)),
      c,
      t,
    )
  }

  cyl(
    rTop: number,
    rBottom: number,
    h: number,
    c: THREE.ColorRepresentation,
    t?: Place,
    seg = 14,
    open = false,
  ) {
    this.once(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open), c, t)
  }

  sphere(r: number, c: THREE.ColorRepresentation, t?: Place, ws = 12, hs = 8) {
    this.once(new THREE.SphereGeometry(r, ws, hs), c, t)
  }

  torus(
    r: number,
    tube: number,
    c: THREE.ColorRepresentation,
    t?: Place,
    arc = Math.PI * 2,
    seg = 24,
  ) {
    this.once(new THREE.TorusGeometry(r, tube, 8, seg, arc), c, t)
  }

  /** A flat rectangle facing +z (rotate it to lay it down). */
  plane(
    w: number,
    h: number,
    c: THREE.ColorRepresentation,
    t?: Place,
    rect?: Rect,
  ) {
    this.once(new THREE.PlaneGeometry(w, h), c, t, rect)
  }

  /** A flat disc facing +z. */
  disc(
    r: number,
    c: THREE.ColorRepresentation,
    t?: Place,
    rect?: Rect,
    seg = 20,
  ) {
    this.once(new THREE.CircleGeometry(r, seg), c, t, rect)
  }

  /** A flat outline facing +z, or a slab of the given depth. */
  shape(s: THREE.Shape, c: THREE.ColorRepresentation, t?: Place, depth = 0) {
    const g = depth
      ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false })
      : new THREE.ShapeGeometry(s)
    this.once(g, c, t)
  }

  get vertexCount(): number {
    return this.pos.length / 3
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.computeBoundingSphere()
    g.computeBoundingBox()
    this.pos = []
    this.nor = []
    this.uv = []
    this.col = []
    return g
  }
}

/** Deterministic random numbers, so the room is the same on every load. */
export function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
