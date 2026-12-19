import * as THREE from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { loadingManager, loadModel } from './models.js'
import { ROOM, WINDOWS } from './room.js'
import { TABLE } from './furniture.js'

const MOODS = {
  day: {
    exposure: 1, ambient: 0.6,
    sun: 9, sky: 2.4, skyColor: 0xdfeaff,
    pendants: 0.5, globes: 0.45, lamps: 0.5,
    garden: 1.5, gardenTint: 0xffffff,
  },
  evening: {
    exposure: 1.05, ambient: 0.13,
    sun: 0, sky: 0.25, skyColor: 0x93a9d0,
    pendants: 7, globes: 1.8, lamps: 3,
    garden: 0.3, gardenTint: 0x5f7fd0,
  },
}

const CORD = 0.4 // extra cord length, in model units
const PENDANT = { scale: 0.8, height: 1.17 + CORD }

/** Moves the ceiling cap up, which stretches the cord but not the glass globe. */
function lengthenCord(geometry) {
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > 0.9) position.setY(i, position.getY(i) + CORD)
  }
  geometry.computeBoundingSphere()
}

/** Adds all lights and returns setMood('day' | 'evening'). */
export async function addLighting(scene, renderer, garden) {
  // Reflections and soft ambient light, taken from a photographed interior
  const hdr = await new HDRLoader(loadingManager).loadAsync('./hdri/lythwood_room_1k.hdr')
  hdr.mapping = THREE.EquirectangularReflectionMapping
  scene.environment = hdr

  // Sunlight through the windows
  const sun = new THREE.DirectionalLight(0xffe2b8)
  sun.position.set(-9, 6.6, 3.4)
  sun.target.position.set(-0.6, 0, -0.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 9, bottom: -7, near: 1, far: 26 })
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.015
  sun.shadow.radius = 2.5
  scene.add(sun, sun.target)

  // Skylight: one glowing rectangle per window
  RectAreaLightUniformsLib.init()
  const skies = WINDOWS.map(({ z, width, bottom, top }) => {
    const sky = new THREE.RectAreaLight(0xffffff, 1, width, top - bottom)
    sky.position.set(-ROOM.width / 2 + 0.02, (bottom + top) / 2, z)
    sky.lookAt(0, sky.position.y, z)
    scene.add(sky)
    return sky
  })

  // Three pendants above the table
  const pendants = []
  const globes = new Set()
  for (const dx of [-0.68, 0, 0.68]) {
    const lamp = await loadModel('modern_ceiling_lamp_01')
    lamp.scale.setScalar(PENDANT.scale)
    lamp.position.set(
      TABLE.position.x + dx,
      ROOM.height - PENDANT.height * PENDANT.scale,
      TABLE.position.z,
    )
    lamp.traverse((object) => {
      if (!object.isMesh) return
      object.castShadow = false // the light sits inside the globe
      if (/glass|globe/.test(object.material.name)) globes.add(object.material)
      if (dx === -0.68) lengthenCord(object.geometry) // shared by all three lamps
    })
    scene.add(lamp)

    const light = new THREE.PointLight(0xffc98a, 1, 9, 2)
    light.position.set(lamp.position.x, lamp.position.y + 0.37 * PENDANT.scale, lamp.position.z)
    light.castShadow = true
    light.shadow.mapSize.set(1024, 1024)
    light.shadow.camera.near = 0.1
    light.shadow.bias = -0.002
    light.shadow.normalBias = 0.02
    light.shadow.radius = 4
    scene.add(light)
    pendants.push(light)
  }
  for (const material of globes) material.emissive.set(0xffd3a0)

  // Reading lamp on the side table, and the desk lamp in the study
  const lamps = [[-2.22, 0.92, -3.15], [4.45, 1.25, 0.75]].map((position) => {
    const light = new THREE.PointLight(0xffb468, 1, 5, 2)
    light.position.set(...position)
    scene.add(light)
    return light
  })

  return function setMood(name) {
    const mood = MOODS[name]
    renderer.toneMappingExposure = mood.exposure
    scene.environmentIntensity = mood.ambient
    sun.intensity = mood.sun
    for (const sky of skies) {
      sky.intensity = mood.sky
      sky.color.set(mood.skyColor)
    }
    for (const light of pendants) light.intensity = mood.pendants
    for (const light of lamps) light.intensity = mood.lamps
    for (const material of globes) material.emissiveIntensity = mood.globes
    garden.material.color.set(mood.gardenTint).multiplyScalar(mood.garden)
  }
}
