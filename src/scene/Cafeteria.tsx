import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { blobTexture, buildAtlas } from './atlas'
import { buildRoom, CEILING_Y, COLORS, FLOOR_Y, ROOM } from './room'

// A late-90s school cafeteria around the lunchbox, in centimeters like the
// rest of the scene. Chunky shapes, flat colors, soft light: most of it is
// built once into a handful of merged meshes (see room.ts).

export { COLORS as CAFETERIA_COLORS }

function canvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeat: [number, number] = [1, 1],
) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 8
  return t
}

const W = ROOM.maxX - ROOM.minX
const L = ROOM.maxZ - ROOM.minZ
const H = CEILING_Y - FLOOR_Y
const CZ = (ROOM.minZ + ROOM.maxZ) / 2

function makeTextures() {
  // 12 inch vinyl tiles in a checkerboard, two tiles per texture repeat
  const floor = canvasTexture(
    256,
    (ctx, s) => {
      const h = s / 2
      ctx.fillStyle = COLORS.tileA
      ctx.fillRect(0, 0, s, s)
      ctx.fillStyle = COLORS.tileB
      ctx.fillRect(h, 0, h, h)
      ctx.fillRect(0, h, h, h)
      ctx.strokeStyle = 'rgba(0,0,0,0.06)'
      ctx.lineWidth = 2
      ctx.strokeRect(0, 0, h, h)
      ctx.strokeRect(h, h, h, h)
    },
    [W / 61, L / 61],
  )

  // painted cinder block: 40 x 20 cm blocks with soft mortar lines
  const drawWall = (ctx: CanvasRenderingContext2D, s: number) => {
    ctx.fillStyle = COLORS.wall
    ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = 'rgba(120,100,70,0.12)'
    ctx.lineWidth = 3
    const rows = 4
    const rh = s / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(s, y)
      ctx.stroke()
      const offset = r % 2 ? s / 4 : 0
      for (let x = offset; x <= s; x += s / 2) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x, y + rh)
        ctx.stroke()
      }
    }
  }
  const wallX = canvasTexture(256, drawWall, [W / 80, H / 80])
  const wallZ = canvasTexture(256, drawWall, [L / 80, H / 80])

  // honey wood-grain laminate tabletops
  const woodgrain = canvasTexture(
    512,
    (ctx, s) => {
      ctx.fillStyle = '#dcb37c'
      ctx.fillRect(0, 0, s, s)
      let seed = 11
      const rand = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647
      }
      for (let i = 0; i < 70; i++) {
        const y0 = rand() * s
        ctx.strokeStyle =
          rand() > 0.5 ? 'rgba(170,115,60,0.22)' : 'rgba(245,215,165,0.35)'
        ctx.lineWidth = 1 + rand() * 3
        ctx.beginPath()
        for (let x = 0; x <= s; x += 16) {
          const y =
            y0 + Math.sin(x / 60 + i) * 4 + Math.sin(x / 23 + i * 2) * 1.5
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    },
    [3, 1],
  )
  return { floor, wallX, wallZ, woodgrain }
}

function build() {
  const tex = makeTextures()
  const atlas = buildAtlas()
  const blob = blobTexture()
  const geo = buildRoom(atlas)
  const mats = {
    floor: new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.85 }),
    wallX: new THREE.MeshStandardMaterial({ map: tex.wallX, roughness: 0.95 }),
    wallZ: new THREE.MeshStandardMaterial({ map: tex.wallZ, roughness: 0.95 }),
    tops: new THREE.MeshStandardMaterial({
      map: tex.woodgrain,
      roughness: 0.6,
    }),
    matte: new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      roughness: 0.8,
    }),
    metal: new THREE.MeshStandardMaterial({
      map: atlas.texture,
      vertexColors: true,
      roughness: 0.38,
      metalness: 0.6,
    }),
    unlit: new THREE.MeshBasicMaterial({
      map: atlas.texture,
      vertexColors: true,
    }),
    blobs: new THREE.MeshBasicMaterial({
      map: blob,
      color: '#3a2c22',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  }
  const dispose = () => {
    Object.values(tex).forEach((t) => t.dispose())
    atlas.texture.dispose()
    blob.dispose()
    Object.values(geo).forEach((g) => g.dispose())
    Object.values(mats).forEach((m) => m.dispose())
  }
  return { geo, mats, dispose }
}

/** The cafeteria the lunchbox sits in. */
export function Cafeteria() {
  const { geo, mats, dispose } = useMemo(build, [])
  useEffect(() => dispose, [dispose])
  const wallY = FLOOR_Y + H / 2
  return (
    <group name="cafeteria">
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, FLOOR_Y, CZ]}
        material={mats.floor}
        receiveShadow
      >
        <planeGeometry args={[W, L]} />
      </mesh>
      <mesh position={[0, wallY, ROOM.minZ]} material={mats.wallX}>
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh
        position={[0, wallY, ROOM.maxZ]}
        rotation-y={Math.PI}
        material={mats.wallX}
      >
        <planeGeometry args={[W, H]} />
      </mesh>
      <mesh
        position={[ROOM.minX, wallY, CZ]}
        rotation-y={Math.PI / 2}
        material={mats.wallZ}
      >
        <planeGeometry args={[L, H]} />
      </mesh>
      <mesh
        position={[ROOM.maxX, wallY, CZ]}
        rotation-y={-Math.PI / 2}
        material={mats.wallZ}
      >
        <planeGeometry args={[L, H]} />
      </mesh>

      <mesh geometry={geo.tops} material={mats.tops} receiveShadow />
      <mesh
        geometry={geo.near}
        material={mats.matte}
        castShadow
        receiveShadow
      />
      <mesh geometry={geo.far} material={mats.matte} />
      <mesh geometry={geo.metal} material={mats.metal} />
      <mesh geometry={geo.unlit} material={mats.unlit} />
      <mesh geometry={geo.blobs} material={mats.blobs} renderOrder={1} />
    </group>
  )
}
