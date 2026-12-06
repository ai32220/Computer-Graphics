import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import GUI from 'three/examples/jsm/libs/lil-gui.module.min.js';

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xcccccc)

const camera = new THREE.PerspectiveCamera(75,
    innerWidth / innerHeight,
    0.5,
    100
);
camera.position.set(0, 3, 10)

const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true })
renderer.setSize(innerWidth, innerHeight)
document.body.appendChild(renderer.domElement)

scene.add(new THREE.AmbientLight(0xffffff, 0.5))
const directional = new THREE.DirectionalLight(0xffffff, 2.5)
directional.position.set(3, 5, 6)
scene.add(directional)

const control = new OrbitControls(camera, renderer.domElement)

scene.add(new THREE.GridHelper(40, 40))

const colors = [0xE8431C, 0x1E40FF, 0xF5C518, 0x3ecf8e]
for (let i = 0; i < 4; i++) {
    const cube = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.5, 1.5),
        new THREE.MeshStandardMaterial({ color: colors[i] })
    )
    cube.position.set(-3 + i * 2, 0.75, -i * 3)
    scene.add(cube)
}
const planeA = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.MeshStandardMaterial({ color: 0xff0000, side: THREE.DoubleSide })
)
const planeB = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.MeshStandardMaterial({ color: 0x0000ff, side: THREE.DoubleSide })
)
planeA.position.set(0, 3, -8)
planeB.position.set(0, 3, -8.001)
scene.add(planeA, planeB)

const depthMaterial = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
scene.overrideMaterial = depthMaterial

const settings = { near: camera.near, far: camera.far, depth: true }

function applyChanges() {
    camera.near = settings.near
    camera.far = settings.far
    camera.updateProjectionMatrix()
}

const gui = new GUI();
gui.add(settings, 'depth').name('Depth Mode').onChange(value => {
    scene.overrideMaterial = value ? depthMaterial : null
})
gui.add(settings, 'near', 0.001, 5, 0.001).onChange(applyChanges)
gui.add(settings, 'far', 20, 10000, 10).onChange(applyChanges)


function animate() {
    requestAnimationFrame(animate)
    control.update()
    renderer.render(scene, camera)
}
animate()


function onResize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(innerWidth, innerHeight)
}
window.addEventListener('resize', onResize)