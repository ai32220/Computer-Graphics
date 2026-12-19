import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { loadingManager } from './models.js'

export const ROOM = { width: 10, depth: 8, height: 3.1 }

// Two tall windows in the left wall. z = centre along the wall.
export const WINDOWS = [
  { z: -1.9, width: 2.6, bottom: 0.3, top: 2.65 },
  { z: 1.9, width: 2.6, bottom: 0.3, top: 2.65 },
]

const WALL = 0.2
const { width: W, depth: D, height: H } = ROOM
const textures = new THREE.TextureLoader(loadingManager)

function texture(file, { color = false } = {}) {
  const map = textures.load(`./textures/${file}`)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.anisotropy = 16
  if (color) map.colorSpace = THREE.SRGBColorSpace
  return map
}

/** Box whose texture has the same real-world size on every face. */
function box(size, position, material, metresPerTile = 1) {
  const geometry = new THREE.BoxGeometry(...size)
  const { position: p, normal: n, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = (p.getX(i) + position[0]) / metresPerTile
    const y = (p.getY(i) + position[1]) / metresPerTile
    const z = (p.getZ(i) + position[2]) / metresPerTile
    if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z, y)
    else if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x, z)
    else uv.setXY(i, x, y)
  }
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...position)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function buildRoom(scene) {
  const plaster = {
    normalMap: texture('beige_wall_001_nor_gl_1k.jpg'),
    roughnessMap: texture('beige_wall_001_rough_1k.jpg'),
  }
  const cream = new THREE.MeshStandardMaterial({ color: 0xe9e6e0, ...plaster })
  const green = new THREE.MeshStandardMaterial({ color: 0x3d5348, ...plaster })
  const white = new THREE.MeshStandardMaterial({ color: 0xf0ece4, roughness: 0.6 })
  const ceiling = new THREE.MeshStandardMaterial({ color: 0xf3efe7, roughness: 0.95 })
  const metal = new THREE.MeshStandardMaterial({ color: 0x22211f, roughness: 0.45, metalness: 0.6 })
  const brass = new THREE.MeshStandardMaterial({ color: 0xb58a4c, roughness: 0.3, metalness: 1 })
  const parquet = new THREE.MeshStandardMaterial({
    map: texture('herringbone_parquet_diff_2k.jpg', { color: true }),
    normalMap: texture('herringbone_parquet_nor_gl_2k.jpg'),
    roughnessMap: texture('herringbone_parquet_rough_2k.jpg'),
    color: 0xc6cbd3, // slightly cool tint, calms the orange of the oak
    roughness: 1.35, // multiplies the roughness map: satin instead of wet
  })

  // Floor, ceiling, back wall, front wall, right wall
  scene.add(
    box([W + 2 * WALL, WALL, D + 2 * WALL], [0, -WALL / 2, 0], parquet, 2),
    box([W + 2 * WALL, WALL, D + 2 * WALL], [0, H + WALL / 2, 0], ceiling),
    box([W + 2 * WALL, H, WALL], [0, H / 2, -(D + WALL) / 2], green, 1.5),
    box([W + 2 * WALL, H, WALL], [0, H / 2, (D + WALL) / 2], cream, 1.5),
    box([WALL, H, D], [(W + WALL) / 2, H / 2, 0], cream, 1.5),
  )
  addWindowWall(scene, cream, white, metal)

  // Skirting boards and cornice: [height of centre, height, thickness]
  for (const [y, h, t] of [[0.06, 0.12, 0.02], [H - 0.04, 0.08, 0.05]]) {
    scene.add(
      box([W, h, t], [0, y, -D / 2 + t / 2], white),
      box([W, h, t], [0, y, D / 2 - t / 2], white),
      box([t, h, D], [W / 2 - t / 2, y, 0], white),
      box([t, h, D], [-W / 2 + t / 2, y, 0], white),
    )
  }

  addDoor(scene, white, brass)
  addCurtains(scene, brass)
  addRugs(scene)
  return { garden: addGarden(scene) }
}

/** Left wall, assembled from pieces so that real daylight enters the openings. */
function addWindowWall(scene, wall, sill, frame) {
  const x = -(W + WALL) / 2
  let from = -D / 2
  for (const { z, width, bottom, top } of WINDOWS) {
    const start = z - width / 2
    const middle = (bottom + top) / 2
    scene.add(
      box([WALL, H, start - from], [x, H / 2, (from + start) / 2], wall, 1.5),
      box([WALL, bottom, width], [x, bottom / 2, z], wall, 1.5),
      box([WALL, H - top, width], [x, (H + top) / 2, z], wall, 1.5),
      box([WALL + 0.12, 0.035, width + 0.1], [x + 0.06, bottom, z], sill),
    )
    // Frame: four posts, and bottom, transom and top rails
    for (const dz of [-width / 2 + 0.025, -width / 6, width / 6, width / 2 - 0.025]) {
      scene.add(box([0.07, top - bottom, 0.05], [x, middle, z + dz], frame))
    }
    for (const y of [bottom + 0.04, top - 0.55, top - 0.025]) {
      scene.add(box([0.065, 0.05, width], [x, y, z], frame))
    }
    from = start + width
  }
  scene.add(box([WALL, H, D / 2 - from], [x, H / 2, (from + D / 2) / 2], wall, 1.5))
}

function addDoor(scene, paint, brass) {
  const z = D / 2
  const x = 2.6
  scene.add(
    box([0.1, 2.2, 0.06], [x - 0.5, 1.1, z - 0.03], paint),
    box([0.1, 2.2, 0.06], [x + 0.5, 1.1, z - 0.03], paint),
    box([0.9, 0.1, 0.06], [x, 2.15, z - 0.03], paint),
    box([0.9, 2.1, 0.03], [x, 1.05, z - 0.015], paint),
  )
  for (const [y, h] of [[0.6, 0.75], [1.52, 0.85]]) {
    const panel = new THREE.Mesh(new RoundedBoxGeometry(0.62, h, 0.03, 3, 0.012), paint)
    panel.position.set(x, y, z - 0.032)
    panel.castShadow = panel.receiveShadow = true
    scene.add(panel)
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 24, 16), brass)
  knob.position.set(x + 0.38, 1.05, z - 0.08)
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.06, 24), brass)
  stem.rotation.x = Math.PI / 2
  stem.position.set(x + 0.38, 1.05, z - 0.05)
  scene.add(knob, stem)
}

function addCurtains(scene, brass) {
  const normalMap = texture('rough_linen_nor_gl_1k.jpg')
  normalMap.repeat.set(2, 6)
  const linen = new THREE.MeshStandardMaterial({
    color: 0xe9dfcd, normalMap, roughness: 1, side: THREE.DoubleSide,
  })
  const x = -W / 2 + 0.14
  const railY = 2.84
  const height = railY - 0.02

  for (const { z, width } of WINDOWS) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, width + 1, 16), brass)
    rail.rotation.x = Math.PI / 2
    rail.position.set(x, railY, z)
    rail.castShadow = true
    scene.add(rail)

    for (const side of [-1, 1]) {
      const geometry = new THREE.PlaneGeometry(0.55, height, 120, 24)
      const p = geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const along = p.getX(i)
        const down = 0.5 - p.getY(i) / height // 0 at the rail, 1 at the floor
        const fold = Math.sin(along * 68 + side) + 0.35 * Math.sin(along * 31 + down * 1.5)
        p.setZ(i, fold * (0.028 + 0.024 * down))
        p.setX(i, along * (0.92 + 0.12 * down))
      }
      geometry.computeVertexNormals()
      const curtain = new THREE.Mesh(geometry, linen)
      curtain.rotation.y = Math.PI / 2
      curtain.position.set(x, height / 2 + 0.01, z + side * (width / 2 + 0.16))
      curtain.castShadow = curtain.receiveShadow = true
      scene.add(curtain)
    }
  }
}

function addRugs(scene) {
  const weave = texture('poly_wool_herringbone_nor_gl_1k.jpg')

  const rug = ({ width, depth, x, z, pattern }) => {
    const height = 0.014
    const geometry = new RoundedBoxGeometry(width, height, depth, 3, height / 2.2)
    const { position, uv } = geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, position.getX(i) / width + 0.5, 0.5 - position.getZ(i) / depth)
    }
    const normalMap = weave.clone()
    normalMap.repeat.set(width * 1.6, depth * 1.6)
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      map: rugPattern(width, depth, pattern),
      normalMap,
      normalScale: new THREE.Vector2(2, 2),
      roughness: 1,
    }))
    mesh.position.set(x, height / 2, z)
    mesh.receiveShadow = true
    scene.add(mesh)
  }

  rug({
    width: 3.9, depth: 2.9, x: 0.4, z: -0.5,
    pattern: { ground: '#d8cfbd', line: '#5b6a60', style: 'lattice' },
  })
  rug({
    width: 2.3, depth: 3.1, x: -3.3, z: 1.9,
    pattern: { ground: '#9c6450', line: '#dccdb4', style: 'stripes' },
  })
}

/** Draws a hand-woven looking rug pattern on a canvas. */
function rugPattern(width, depth, { ground, line, style }) {
  const scale = 360 // pixels per metre
  const canvas = document.createElement('canvas')
  canvas.width = width * scale
  canvas.height = depth * scale
  const { width: w, height: h } = canvas
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = ground
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = line

  // A line with a slightly uneven edge, like knotted wool
  const yarn = (x1, y1, x2, y2, thickness) => {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 14)
    ctx.lineWidth = thickness
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      ctx.lineTo(x1 + (x2 - x1) * t + (Math.random() - 0.5) * 4, y1 + (y2 - y1) * t + (Math.random() - 0.5) * 4)
    }
    ctx.stroke()
  }

  if (style === 'lattice') {
    const cell = w / 7
    for (let x = -h; x < w + h; x += cell) {
      yarn(x, 0, x + h * 0.62, h, 9)
      yarn(x, 0, x - h * 0.62, h, 9)
    }
  } else {
    for (const y of [0.1, 0.13, 0.3, 0.5, 0.7, 0.87, 0.9]) yarn(0, y * h, w, y * h, 11)
    for (const y of [0.2, 0.4, 0.6, 0.8]) {
      const tooth = w / 18
      for (let x = 0; x < w; x += tooth) {
        yarn(x, y * h + 22, x + tooth / 2, y * h - 22, 8)
        yarn(x + tooth / 2, y * h - 22, x + tooth, y * h + 22, 8)
      }
    }
  }

  // Fine colour variation from thread to thread
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = `rgb(${Math.random() < 0.5 ? '0 0 0' : '255 255 255'} / ${Math.random() * 7}%)`
    ctx.fillRect(0, y, w, 3)
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 16
  return map
}

/** Part of a garden panorama on the inside of a sphere, seen through the windows. */
function addGarden(scene) {
  const map = textures.load('./textures/garden_view.jpg')
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const geometry = new THREE.SphereGeometry(
    16, 48, 24, -Math.PI / 2, Math.PI, Math.PI / 4, Math.PI / 2,
  )
  const { uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)) // seen from inside: un-mirror
  const garden = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ map, side: THREE.BackSide }),
  )
  garden.position.set(-W / 2, 1.5, 0)
  scene.add(garden)
  return garden
}
