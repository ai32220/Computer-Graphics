import * as THREE from 'three'
import { loadModel, place } from './models.js'
import { ROOM } from './room.js'

const { PI } = Math
const BACK = -ROOM.depth / 2
const RIGHT = ROOM.width / 2

/** The dining table. The chairs, tableware and pendants all follow it. */
export const TABLE = {
  position: new THREE.Vector3(0.4, 0, -0.5),
  scale: [1.75, 0.95, 1.4], // 1.13 x 0.80 x 0.71 m model -> 1.98 x 0.76 x 0.99 m
  top: 0.76,
}

export async function addFurniture(scene) {
  await Promise.all([
    addDiningTable(scene),
    addSideboard(scene),
    addShelves(scene),
    addReadingCorner(scene),
    addChessCorner(scene),
    addStudy(scene),
    addWallDecor(scene),
  ])
}

async function addDiningTable(scene) {
  const group = new THREE.Group()
  group.position.copy(TABLE.position)
  scene.add(group)

  const y = TABLE.top
  const tea = (part, position, rotationY = 0) =>
    place(group, 'tea_set_01', { part, position, rotationY })

  await Promise.all([
    place(group, 'wooden_table_02', { position: [0, 0, 0], scale: TABLE.scale }),

    // Centrepiece
    place(group, 'wooden_bowl_01', { position: [0.08, y, 0.02], rotationY: 0.5, scale: 1.1 }),
    place(group, 'food_apple_01', { position: [0.04, y + 0.045, 0.05], scale: 0.85 }),
    place(group, 'food_apple_01', { position: [0.12, y + 0.045, 0.06], rotationY: 2, scale: 0.8 }),
    place(group, 'food_apple_01', { position: [0.09, y + 0.05, -0.04], rotationY: 4, scale: 0.85 }),
    place(group, 'ceramic_vase_01', { position: [-0.22, y, -0.1], scale: 0.85 }),
    place(group, 'brass_vase_03', { position: [-0.33, y, 0.03] }),

    // Tea service
    tea('tea_set_01_teapot_01', [0.44, y, -0.05], 2.4),
    tea('tea_set_01_teapot_01_lid', [0.44, y, -0.05], 2.4),
    tea('tea_set_01_saucer_circular_03', [-0.45, y, 0.33]),
    tea('tea_set_01_cup_small_01', [-0.45, y + 0.008, 0.33], 0.8),
    tea('tea_set_01_saucer_circular_04', [0.46, y, 0.34]),
    tea('tea_set_01_cup_small_02', [0.46, y + 0.008, 0.34], -0.6),
    tea('tea_set_01_saucer_circular_03', [-0.46, y, -0.34]),
    tea('tea_set_01_cup_small_01', [-0.46, y + 0.008, -0.34], 3.6),
    tea('tea_set_01_saucer_circular_04', [0.44, y, -0.34]),
    tea('tea_set_01_cup_small_02', [0.44, y + 0.008, -0.34], 2.5),
  ])
}

async function addSideboard(scene) {
  const x = TABLE.position.x
  const z = BACK + 0.29
  const y = 0.68
  await Promise.all([
    place(scene, 'modern_wooden_cabinet', { position: [x, 0, z] }),
    place(scene, 'ceramic_vase_04', { position: [x - 1.0, y, z - 0.02], rotationY: 0.6, scale: 1.1 }),
    place(scene, 'ceramic_vase_02', { position: [x - 0.76, y, z + 0.06], scale: 0.75 }),
    place(scene, 'brass_vase_01', { position: [x + 1.02, y, z - 0.02], scale: 0.8 }),
    place(scene, 'potted_plant_04', { position: [x + 0.74, y, z + 0.04], scale: 1.15 }),
    place(scene, 'carved_wooden_elephant', { position: [x - 0.3, y, z + 0.06], rotationY: 0.4, scale: 1.4 }),
    place(scene, 'standing_picture_frame_01', { position: [x + 0.42, y, z], rotationY: -PI / 2 + 0.3 }),
  ])
}

/** A row of `count` volumes from the encyclopedia, starting at its left end. */
async function bookRow(parent, position, first, count, rotationY = 0) {
  const set = await loadModel('book_encyclopedia_set_01')
  const row = new THREE.Group()
  const books = set.children.slice(first, first + count)
  const start = books[0].position.x
  for (const book of books) {
    book.position.x -= start
    row.add(book)
  }
  row.position.set(...position)
  row.rotation.y = rotationY
  parent.add(row)
}

async function addShelves(scene) {
  const unit = new THREE.Group()
  unit.position.set(3.5, 0, BACK + 0.37)
  unit.scale.setScalar(0.96)
  scene.add(unit)

  // Heights of the shelf boards, measured in the model
  const low = 0.66, middle = 1.09, left = 1.32, high = 1.75
  await Promise.all([
    place(unit, 'steel_frame_shelves_03', { position: [0, 0, 0] }),
    bookRow(unit, [0.1, high, 0], 0, 13),
    place(unit, 'horse_statue_01', { position: [0.95, high, 0.02], rotationY: 0.4, scale: 1.4 }),
    bookRow(unit, [0.62, middle, 0], 5, 15),
    place(unit, 'ceramic_vase_02', { position: [0.28, middle, 0.02] }),
    place(unit, 'wicker_basket_02', { position: [0.4, low, 0.02], rotationY: 0.5, scale: 1.25 }),
    bookRow(unit, [0.93, low, 0], 13, 7),
    place(unit, 'marble_bust_01', { position: [-0.72, left, 0], rotationY: 0.25, scale: 1.15 }),
    bookRow(unit, [-0.4, left, 0], 0, 9),
    place(unit, 'potted_plant_02', { position: [-0.5, low, 0.05], rotationY: 1, scale: 0.68 }),
  ])
}

async function addReadingCorner(scene) {
  await Promise.all([
    place(scene, 'mid_century_lounge_chair', { position: [-3.2, 0, -2.35], rotationY: 0.85 }),
    place(scene, 'side_table_01', { position: [-2.2, 0, -3.3], rotationY: 0.1 }),
    place(scene, 'industrial_pipe_lamp', { position: [-2.28, 0.55, -3.36], rotationY: 0.2, scale: 1.25 }),
    bookRow(scene, [-2.36, 0.05, -3.28], 2, 12, 0.1),
    place(scene, 'potted_plant_01', { position: [-4.35, 0, -3.35], scale: 1.4 }),
  ])
}

async function addChessCorner(scene) {
  await Promise.all([
    place(scene, 'modern_coffee_table_01', { position: [-3.3, 0, 1.9], rotationY: PI / 2 }),
    place(scene, 'chess_set', { position: [-3.3, 0.39, 1.9], rotationY: 0.12, scale: 0.85 }),
    place(scene, 'modern_arm_chair_01', { position: [-3.4, 0, 0.75], rotationY: 0.12, scale: 0.95 }),
    place(scene, 'modern_arm_chair_01', { position: [-3.2, 0, 3.05], rotationY: PI + 0.14, scale: 0.95 }),
    place(scene, 'potted_plant_02', { position: [-4.4, 0, 3.4], rotationY: 2.2, scale: 1.3 }),
  ])
}

async function addStudy(scene) {
  const x = RIGHT - 0.45
  const z = 1.1
  await Promise.all([
    place(scene, 'wooden_table_02', { position: [x, 0, z], rotationY: PI / 2, scale: [1.2, 0.95, 1] }),
    place(scene, 'classic_laptop', { position: [x - 0.04, 0.76, z], rotationY: -PI / 2 + 0.1, scale: 0.62 }),
    place(scene, 'desk_lamp_arm_01', { position: [x + 0.15, 0.83, z - 0.5], rotationY: -0.5, scale: 0.8 }),
    place(scene, 'potted_plant_04', { position: [x + 0.12, 0.76, z + 0.5] }),
    place(scene, 'dining_chair_02', { position: [x - 0.85, 0, z + 0.05], rotationY: PI / 2 + 0.35 }),
    place(scene, 'potted_plant_02', { position: [RIGHT - 0.6, 0, -1.6], rotationY: 4, scale: 1.4 }),
  ])
}

async function addWallDecor(scene) {
  const x = TABLE.position.x
  const onBack = BACK + 0.005
  const onRight = RIGHT - 0.005
  const [clock] = await Promise.all([
    place(scene, 'wall_clock', { position: [onRight, 2.05, 1.1], rotationY: -PI / 2, scale: 1.25 }),
    place(scene, 'fancy_picture_frame_01', { position: [x, 1.78, onBack], scale: 1.75 }),
    place(scene, 'fancy_picture_frame_02', { position: [x - 1.02, 1.72, onBack], scale: 0.95 }),
    place(scene, 'hanging_picture_frame_02', { position: [x + 1.04, 1.82, onBack], scale: 1.1 }),
    place(scene, 'hanging_picture_frame_03', { position: [onRight - 0.045, 1.75, -0.5], rotationY: -PI / 2, scale: 1.5 }),
    place(scene, 'ornate_mirror_01', { position: [-2.2, 1.75, onBack], scale: 1.45 }),
    place(scene, 'hanging_picture_frame_02', { position: [-1.2, 1.7, -BACK - 0.005], rotationY: PI, scale: 1.6 }),
  ])
  runClock(clock)
}

/** Makes the wall clock show the real time. */
function runClock(clock) {
  // Second value: clockwise angle from 12 at which the hand was modelled
  const hands = [
    ['wall_clock_hours_hand', 305, (now) => (now.getHours() % 12) * 30 + now.getMinutes() / 2],
    ['wall_clock_minute_hand', 60, (now) => now.getMinutes() * 6],
    ['wall_clock_second_hand', 171, (now) => now.getSeconds() * 6],
  ].map(([name, modelled, angle]) => ({ hand: clock.getObjectByName(name), modelled, angle }))

  const tick = () => {
    const now = new Date()
    for (const { hand, modelled, angle } of hands) {
      hand.rotation.z = THREE.MathUtils.degToRad(modelled - angle(now))
    }
  }
  tick()
  setInterval(tick, 1000)
}
