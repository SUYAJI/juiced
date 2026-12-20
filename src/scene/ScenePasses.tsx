import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { clamp01 } from '../experience/anim'
import type { ExperienceStore } from '../experience/store'

// Draws each frame in passes, so the cafeteria can look like a console
// render from around 2001 while the lunchbox and handheld stay sharp:
//
//  - The room is drawn on its own at a low resolution, without
//    anti-aliasing, and stretched up to fill the screen. Its depth comes
//    along, so the lunchbox and handheld, drawn next at full resolution,
//    still tuck behind anything in front of them.
//  - While the handheld is up in front of you, everything behind it (the
//    lunchbox included) goes out of focus: the low-resolution room is
//    blurred, faded in once the device has lifted clear of the bag, and the
//    device is drawn sharp on top. While the camera is still, the blurred
//    background is kept from the last frame and only the device is redrawn.

/** Lines in the room's picture, like a standard-definition console. */
const LINES = 480
/** Blur radius at full strength, as a fraction of the screen height. */
const BLUR = 0.008
const TAPS = 7
const TAP_SIGMA = 2.5

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const DOWN = /* glsl */ `
uniform sampler2D tex;
uniform vec2 texel;
varying vec2 vUv;
void main() {
  gl_FragColor = 0.25 * (
    texture2D(tex, vUv + texel * vec2(-1.0, -1.0)) +
    texture2D(tex, vUv + texel * vec2(1.0, -1.0)) +
    texture2D(tex, vUv + texel * vec2(-1.0, 1.0)) +
    texture2D(tex, vUv + texel * vec2(1.0, 1.0)));
}`

const BLUR_FRAG = /* glsl */ `
uniform sampler2D tex;
uniform vec2 dir;
uniform float weights[${TAPS}];
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tex, vUv) * weights[0];
  for (int i = 1; i < ${TAPS}; i++) {
    vec2 o = dir * float(i);
    c += (texture2D(tex, vUv + o) + texture2D(tex, vUv - o)) * weights[i];
  }
  gl_FragColor = c;
}`

const composite = (withDepth: boolean) => /* glsl */ `
uniform sampler2D room;
uniform sampler2D blurred;
uniform sampler2D depth;
uniform float amount;
varying vec2 vUv;
void main() {
  vec3 a = texture2D(room, vUv).rgb;
  vec3 b = texture2D(blurred, vUv).rgb;
  gl_FragColor = vec4(mix(a, b, amount), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${withDepth ? 'gl_FragDepth = texture2D(depth, vUv).r;' : ''}
}`

function gaussian(): number[] {
  const w = Array.from({ length: TAPS }, (_, i) =>
    Math.exp(-(i * i) / (2 * TAP_SIGMA * TAP_SIGMA)),
  )
  const sum = w[0] + 2 * w.slice(1).reduce((a, b) => a + b, 0)
  return w.map((x) => x / sum)
}

/** 0 with the handheld in the bag, 1 once it is held up to play. */
export function focusStrength(exp: ExperienceStore, now: number): number {
  const snap = exp.get()
  const t = exp.elapsed(now)
  const d = exp.durations
  let k = 0
  if (snap.state === 'pickingUpHandheld') k = clamp01(t / d.pickUp)
  else if (snap.state === 'handheldActive') k = 1
  else if (snap.state === 'returningHandheld') k = 1 - clamp01(t / d.putBack)
  // starts once the device is above the walls of the bag
  const x = clamp01((k - 0.4) / 0.55)
  return x * x * (3 - 2 * x)
}

export function ScenePasses({ exp }: { exp: ExperienceStore }) {
  const { gl, scene, camera } = useThree()
  const res = useMemo(() => {
    const float =
      gl.extensions.has('EXT_color_buffer_float') ||
      gl.extensions.has('EXT_color_buffer_half_float')
    const type = float ? THREE.HalfFloatType : THREE.UnsignedByteType
    const low = new THREE.WebGLRenderTarget(1, 1, {
      type,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthTexture: new THREE.DepthTexture(1, 1),
    })
    const opts = { type, depthBuffer: false }
    const qa = new THREE.WebGLRenderTarget(1, 1, opts)
    const qb = new THREE.WebGLRenderTarget(1, 1, opts)
    const shader = (
      fragmentShader: string,
      uniforms: Record<string, THREE.IUniform>,
    ) =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
      })
    const down = shader(DOWN, {
      tex: { value: null },
      texel: { value: new THREE.Vector2() },
    })
    const blur = shader(BLUR_FRAG, {
      tex: { value: null },
      dir: { value: new THREE.Vector2() },
      weights: { value: gaussian() },
    })
    const uniforms = () => ({
      room: { value: low.texture },
      blurred: { value: qa.texture },
      depth: { value: low.depthTexture },
      amount: { value: 0 },
    })
    const comp = shader(composite(false), uniforms())
    // writes the room's depth too, so the lunchbox can be drawn into it
    const compDepth = shader(composite(true), uniforms())
    compDepth.depthTest = true
    compDepth.depthWrite = true
    compDepth.depthFunc = THREE.AlwaysDepth
    const quad = new FullScreenQuad(down)
    return { low, qa, qb, down, blur, comp, compDepth, quad }
  }, [gl])

  useEffect(
    () => () => {
      const { low, qa, qb, down, blur, comp, compDepth, quad } = res
      low.depthTexture?.dispose()
      ;[low, qa, qb].forEach((t) => t.dispose())
      ;[down, blur, comp, compDepth].forEach((m) => m.dispose())
      quad.dispose()
    },
    [res],
  )

  const size = useRef(new THREE.Vector2())
  const cached = useRef<{ cam: THREE.Matrix4; w: number; h: number } | null>(
    null,
  )
  const saved = useMemo(() => new Map<THREE.Material, [boolean, boolean]>(), [])

  useFrame(() => {
    const s = focusStrength(exp, performance.now())
    const { low, qa, qb, down, blur, comp, compDepth, quad } = res
    gl.getDrawingBufferSize(size.current)
    const w = size.current.x
    const h = size.current.y
    const lh = Math.min(h, LINES)
    const lw = Math.max(1, Math.round((w * lh) / h))
    const bw = Math.max(1, Math.round(lw / 2))
    const bh = Math.max(1, Math.round(lh / 2))
    if (low.width !== lw || low.height !== lh || qa.width !== bw) {
      low.setSize(lw, lh)
      qa.setSize(bw, bh)
      qb.setSize(bw, bh)
      cached.current = null
    }

    const room = scene.getObjectByName('cafeteria')
    const lunchbox = scene.getObjectByName('lunchbox')
    const device = scene.getObjectByName('device-rig')
    const background = scene.background
    const playing = s > 0.0005
    // what is drawn sharp on top: the handheld in play, otherwise both
    const heroes = (playing ? [device] : [lunchbox, device]).filter(
      Boolean,
    ) as THREE.Object3D[]

    const c = cached.current
    const still =
      playing &&
      s >= 1 &&
      c &&
      c.w === w &&
      c.h === h &&
      c.cam.equals(camera.matrixWorld)

    if (!still) {
      // 1. the room, small. If shadows are redrawn this frame, the sharp
      // things stay in for them but draw nothing.
      const shadows = gl.shadowMap.needsUpdate
      for (const o of heroes) {
        if (!shadows) {
          o.visible = false
          continue
        }
        o.traverse((m) => {
          const mats = (m as THREE.Mesh).material
          if (!mats) return
          for (const mat of Array.isArray(mats) ? mats : [mats]) {
            if (!saved.has(mat))
              saved.set(mat, [mat.colorWrite, mat.depthWrite])
            mat.colorWrite = false
            mat.depthWrite = false
          }
        })
      }
      gl.setRenderTarget(low)
      gl.clear()
      gl.render(scene, camera)
      for (const o of heroes) o.visible = true
      saved.forEach(([cw, dw], m) => {
        m.colorWrite = cw
        m.depthWrite = dw
      })
      saved.clear()

      // 2. in play, shrink by half again and blur across and down
      if (playing) {
        const sigma = Math.max(0.3, s) * BLUR * bh
        const step = sigma / TAP_SIGMA
        quad.material = down
        down.uniforms.tex.value = low.texture
        down.uniforms.texel.value.set(1 / lw, 1 / lh)
        gl.setRenderTarget(qa)
        quad.render(gl)
        quad.material = blur
        blur.uniforms.tex.value = qa.texture
        blur.uniforms.dir.value.set(step / bw, 0)
        gl.setRenderTarget(qb)
        quad.render(gl)
        blur.uniforms.tex.value = qb.texture
        blur.uniforms.dir.value.set(0, step / bh)
        gl.setRenderTarget(qa)
        quad.render(gl)
      }
      cached.current =
        playing && s >= 1 ? { cam: camera.matrixWorld.clone(), w, h } : null
    }

    // 3. the room on screen (with its depth unless in play), then the sharp
    // things on top
    gl.setRenderTarget(null)
    const m = playing ? comp : compDepth
    quad.material = m
    m.uniforms.amount.value = playing ? Math.min(1, s * 2.5) : 0
    quad.render(gl)
    scene.background = null
    const hidden = playing ? scene.getObjectByName('backdrop') : room
    if (hidden) hidden.visible = false
    gl.autoClear = false
    if (playing) gl.clearDepth()
    gl.render(scene, camera)
    gl.autoClear = true
    if (hidden) hidden.visible = true
    scene.background = background
  }, 1)

  return null
}
