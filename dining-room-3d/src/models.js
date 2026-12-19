import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export const loadingManager = new THREE.LoadingManager()

const loader = new GLTFLoader(loadingManager)
const cache = new Map()

/** Loads public/models/<name>/<name>.gltf once and returns a fresh copy. */
export async function loadModel(name) {
  if (!cache.has(name)) {
    cache.set(name, loader.loadAsync(`./models/${name}/${name}.gltf`).then(prepare))
  }
  return (await cache.get(name)).clone()
}

function prepare(gltf) {
  gltf.scene.traverse((object) => {
    if (!object.isMesh) return
    const { material } = object
    const isGlass = material.transparent
    if (isGlass) makeClearGlass(material)
    object.castShadow = !isGlass // clear glass must not throw a solid shadow
    object.receiveShadow = true
    for (const map of [material.map, material.normalMap]) {
      if (map) map.anisotropy = 8
    }
  })
  return gltf.scene
}

/**
 * The glass textures are JPGs without transparency, so the panes would render
 * as solid black. Transmission is switched off because it makes three.js draw
 * the whole scene twice.
 */
function makeClearGlass(material) {
  material.map = null
  material.color.set(0xffffff)
  material.emissive.set(0x000000)
  material.opacity = 0.07
  material.transmission = 0
  material.depthWrite = false
}

/**
 * Loads a model and applies position, rotation and scale.
 * `rotationY` is in radians; `scale` is a number or [x, y, z].
 * `part` picks one named object out of a set (one teacup from a tea set).
 */
export async function place(parent, name, { position, rotationY = 0, scale = 1, part } = {}) {
  let object = await loadModel(name)
  if (part) {
    object = object.getObjectByName(part)
    if (!object) throw new Error(`"${name}" has no part called "${part}"`)
  }
  object.position.set(...position)
  object.rotation.set(0, rotationY, 0)
  if (Array.isArray(scale)) object.scale.set(...scale)
  else object.scale.setScalar(scale)
  parent.add(object)
  return object
}
