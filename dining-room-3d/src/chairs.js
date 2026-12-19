import { loadModel } from './models.js'
import { TABLE } from './furniture.js'

/**
 * CHAIR TRANSFORMATIONS
 *
 * All six chairs are copies of one downloaded model. As loaded, every copy
 * stands at the world origin, faces +Z and is 0.97 m tall. Each one is then
 * placed individually with its own three transformations:
 *
 *   position [x, y, z]  metres, measured from the centre of the table
 *   rotation [x, y, z]  radians; only Y is used, so the chair turns in place
 *   scale    [x, y, z]  1 = original size of the downloaded model
 *
 * The small differences in angle and distance are deliberate: they make the
 * room look lived in instead of copy-pasted.
 */
const DEG = Math.PI / 180

const CHAIRS = [
  // Far side of the table: the chairs already face the table (+Z)
  {
    name: 'back-left',
    position: [-0.46, 0, -0.68],
    rotation: [0, 3 * DEG, 0],
    scale: [1.04, 1.0, 1.0],
  },
  {
    name: 'back-right',
    position: [0.44, 0, -0.71],
    rotation: [0, -4 * DEG, 0],
    scale: [1.04, 1.0, 1.0],
  },

  // Near side: turned around to face the table (-Z)
  {
    name: 'front-left',
    position: [-0.45, 0, 0.7],
    rotation: [0, 177 * DEG, 0],
    scale: [1.04, 1.0, 1.0],
  },
  {
    // Pulled out and turned, as if somebody has just stood up
    name: 'front-right',
    position: [0.52, 0, 0.98],
    rotation: [0, 207 * DEG, 0],
    scale: [1.04, 1.0, 1.0],
  },

  // Heads of the table: a quarter turn, and slightly larger "host" chairs
  {
    name: 'head-left',
    position: [-1.24, 0, 0.02],
    rotation: [0, 92 * DEG, 0],
    scale: [1.12, 1.06, 1.06],
  },
  {
    name: 'head-right',
    position: [1.27, 0, -0.03],
    rotation: [0, -86 * DEG, 0],
    scale: [1.12, 1.06, 1.06],
  },
]

export async function addChairs(scene) {
  for (const config of CHAIRS) {
    const chair = await loadModel('dining_chair_02')
    chair.name = `chair-${config.name}`

    // 1. SCALE the chair
    chair.scale.set(...config.scale)

    // 2. ROTATE the chair towards the table
    chair.rotation.set(...config.rotation)

    // 3. POSITION the chair around the table
    chair.position.set(...config.position)
    chair.position.add(TABLE.position)

    scene.add(chair)
  }
}
