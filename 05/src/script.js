import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { uv, sin, time, mul, add, remap, hash, rand, vec3, mx_noise_float, mx_noise_vec3, positionWorld, positionLocal, rotate} from 'three/tsl'

/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.threejs')

// Scene
const scene = new THREE.Scene()

// Loaders
const textureLoader = new THREE.TextureLoader()

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 100)
camera.position.x = 5
camera.position.y = 4.5
camera.position.z = 2.5
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 1, 0)
controls.enableDamping = true

/**
 * Renderer
 */
const renderer = new THREE.WebGPURenderer({
    canvas: canvas,
    antialias: true
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setClearColor(0x111111)

/**
 * Floor
 */
{
    const textureColor = textureLoader.load('./floor-color.jpg')
    textureColor.colorSpace = THREE.SRGBColorSpace

    const geometry = new THREE.PlaneGeometry(10, 10, 10, 10)

    const material = new THREE.MeshStandardNodeMaterial({ map: textureColor, transparent: true })

    const fade = uv().sub(0.5).length().smoothstep(0.5, 0.2)
    material.opacityNode = fade

    //* Playing with Time  */
    //material.colorNode = time.sin().mul(0.5).add(0.5)
    //material.colorNode = time.sin().remap(-1, 1, 0, 1)
    
    //** Playing with psuedo random number generators */
    //const pattern = hash(uv().x.mul(100))
    //material.colorNode = vec3(pattern)

    // const pattern = rand(uv())
    // material.colorNode = vec3(pattern)

    const pattern = rand(uv().mul(100).floor())
    material.colorNode = vec3(pattern)

    const mesh = new THREE.Mesh(geometry, material)
    mesh.rotation.x = - Math.PI * 0.5
    mesh.receiveShadow = true
    scene.add(mesh)
}

/**
 * Torus Knot
 */
{
    const geometry = new THREE.TorusKnotGeometry(0.5, 0.24, 128, 32)

    const material = new THREE.MeshStandardNodeMaterial()

    /** Procedural Nodes */
    //const noise = mx_noise_float(uv().mul(vec3(50, 10)))
    //material.colorNode = vec3(noise)

    // const noise = mx_noise_float(positionWorld.mul(4))
    // material.colorNode = vec3(noise)

    const noise = mx_noise_vec3(positionWorld.mul(10))
    material.colorNode = noise 

    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.position.y = 1

    scene.add(mesh)

    /** Procedural Nodes  */
    // Y rotation
    // const angle = time
    // const newXZ = rotate(positionLocal.xz, angle)
    // material.positionNode = vec3(newXZ.x, positionLocal.y, newXZ.y)
 
    // Sine rotation with time 
    const angle = time.add(positionLocal.y).sin()
    const newXZ = rotate(positionLocal.xz, angle)
    material.positionNode = vec3(newXZ.x, positionLocal.y, newXZ.y)
}

/**
 * Lights
 */
const directionalLight = new THREE.DirectionalLight(0xffffff, 4.5)
directionalLight.castShadow = true
directionalLight.position.set(2, 0.75, -1).normalize().multiplyScalar(10)
directionalLight.shadow.camera.top = 10
directionalLight.shadow.camera.right = 10
directionalLight.shadow.camera.bottom = -10
directionalLight.shadow.camera.left = -10
directionalLight.shadow.camera.near = 0.01
directionalLight.shadow.camera.far = 20
directionalLight.shadow.radius = 3
directionalLight.shadow.normalBias = 0.1
scene.add(directionalLight)

const ambientLight = new THREE.AmbientLight(0x859dff, 1)
scene.add(ambientLight)

/**
 * Animate
 */
const tick = () =>
{
    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)
}

renderer.setAnimationLoop(tick)
