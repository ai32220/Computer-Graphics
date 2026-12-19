import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import './style.css'
import { loadingManager } from './models.js'
import { ROOM, buildRoom } from './room.js'
import { addFurniture } from './furniture.js'
import { addChairs } from './chairs.js'
import { addLighting } from './lighting.js'

// ---------------------------------------------------------------- Renderer

const canvas = document.querySelector('#scene')
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1c221e)

// ----------------------------------------------------- Camera and controls

const VIEWS = {
  room: { position: [3.1, 1.65, 3.65], target: [-0.35, 0.95, -1.1] },
  table: { position: [1.9, 1.5, 1.5], target: [0.35, 0.75, -0.5] },
  lounge: { position: [-0.9, 1.45, 0.4], target: [-3.2, 0.75, -2.6] },
  study: { position: [1.9, 1.5, 2.5], target: [4.4, 1.05, 0.6] },
  above: { position: [1.6, 2.95, 2.6], target: [0.2, 0.5, -0.7] },
}

const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60)
camera.position.set(...VIEWS.room.position)

const controls = new OrbitControls(camera, canvas)
controls.target.set(...VIEWS.room.target)
controls.enableDamping = true
controls.dampingFactor = 0.07
controls.rotateSpeed = 0.6
controls.minDistance = 0.8
controls.maxDistance = 7
controls.minPolarAngle = 0.15 * Math.PI
controls.maxPolarAngle = 0.53 * Math.PI

// The camera and its target may move freely, but never through a wall.
const bounds = (margin, bottom) => new THREE.Box3(
  new THREE.Vector3(-ROOM.width / 2 + margin, bottom, -ROOM.depth / 2 + margin),
  new THREE.Vector3(ROOM.width / 2 - margin, ROOM.height - 0.12, ROOM.depth / 2 - margin),
)
const cameraBounds = bounds(0.3, 0.25)
const targetBounds = bounds(0.6, 0.2)

let flight = null // the running camera move, if any

function flyTo(name) {
  const view = VIEWS[name]
  flight = {
    from: camera.position.clone(),
    to: new THREE.Vector3(...view.position),
    fromTarget: controls.target.clone(),
    toTarget: new THREE.Vector3(...view.target),
    progress: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0,
  }
  controls.enabled = false
}

function updateCamera(delta) {
  if (flight) {
    flight.progress = Math.min(flight.progress + delta / 1.6, 1)
    const t = THREE.MathUtils.smootherstep(flight.progress, 0, 1)
    camera.position.lerpVectors(flight.from, flight.to, t)
    controls.target.lerpVectors(flight.fromTarget, flight.toTarget, t)
    if (flight.progress === 1) {
      flight = null
      controls.enabled = true
    }
  }
  controls.target.clamp(targetBounds.min, targetBounds.max)
  controls.update(delta)
  camera.position.clamp(cameraBounds.min, cameraBounds.max)
  camera.lookAt(controls.target)
}

// --------------------------------------------------------- Post-processing

const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
)
const ambientOcclusion = new GTAOPass(scene, camera, 1, 1)
ambientOcclusion.updateGtaoMaterial({ radius: 0.28, distanceExponent: 1.5, thickness: 0.15, scale: 1 })
composer.addPass(new RenderPass(scene, camera))
composer.addPass(ambientOcclusion)
composer.addPass(new OutputPass())

let maxPixelRatio = 1.5

function resize() {
  const { innerWidth: width, innerHeight: height } = window
  camera.aspect = width / height
  // Narrow screens get a wider lens so the table stays in the picture.
  camera.fov = camera.aspect < 1 ? 68 : 50
  camera.updateProjectionMatrix()
  const ratio = Math.min(devicePixelRatio, maxPixelRatio)
  renderer.setPixelRatio(ratio)
  renderer.setSize(width, height, false)
  composer.setPixelRatio(ratio)
  composer.setSize(width, height)
  // Contact shadows are soft, so half the resolution is enough for them.
  ambientOcclusion.setSize(Math.round(width * ratio / 2), Math.round(height * ratio / 2))
}
window.addEventListener('resize', resize)
resize()

// Slower graphics cards: lower the resolution step by step until it runs smoothly.
let frames = 0
let elapsed = 0

function adaptQuality(delta) {
  frames++
  elapsed += delta
  if (elapsed < 1.5) return
  const fps = frames / elapsed
  const ratio = renderer.getPixelRatio()
  if (fps < 30 && ratio > 0.8) {
    maxPixelRatio = Math.max(ratio - 0.15, 0.8)
    resize()
  }
  frames = elapsed = 0
}

// --------------------------------------------------------------- Interface

function buttonGroup(selector, onSelect) {
  const buttons = [...document.querySelectorAll(`${selector} button`)]
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', other === button)
      onSelect(button.dataset)
    })
  }
}

const loaderBar = document.querySelector('#loader-bar')
loadingManager.onProgress = (_url, loaded, total) => {
  loaderBar.style.width = `${(loaded / total) * 100}%`
}

// ------------------------------------------------------------------- Start

async function start() {
  const { garden } = buildRoom(scene)
  const [setMood] = await Promise.all([
    addLighting(scene, renderer, garden),
    addFurniture(scene),
    addChairs(scene),
  ])
  setMood('day')

  // Nothing in the room moves, so the shadow maps are only redrawn on demand.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  buttonGroup('#views', ({ view }) => flyTo(view))
  buttonGroup('#moods', ({ mood }) => {
    setMood(mood)
    renderer.shadowMap.needsUpdate = true
  })

  const timer = new THREE.Timer()
  renderer.setAnimationLoop((time) => {
    timer.update(time)
    const delta = timer.getDelta()
    updateCamera(Math.min(delta, 0.05))
    if (delta < 0.5) adaptQuality(delta) // ignore pauses while the tab is hidden
    composer.render()
  })
  document.querySelector('#loader').classList.add('done')
}

start().catch((error) => {
  console.error(error)
  document.querySelector('#loader-text').textContent =
    'The room could not be loaded. Start the project with "npm run dev" and reload the page.'
})
