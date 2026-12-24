import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { Inspector } from 'three/addons/inspector/Inspector.js'
import { uv, time, uniform, attribute, uniformArray, positionWorld,  fract, sub, vec2  } from 'three/tsl'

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
 * Textures
 */
const uvChecker = textureLoader.load('./uvChecker.png')
uvChecker.colorSpace = THREE.SRGBColorSpace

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
renderer.inspector = new Inspector()
const gui = renderer.inspector.createParameters(' Torus Knot ')

/**
 * Floor
 */
{
    const geometry = new THREE.PlaneGeometry(10, 10, 10, 10)
    const count = geometry.attributes.position.count
    const randomArray = new Float32Array(count)

    for(let i = 0; i < count; i++)
      randomArray[i] = Math.random()
  
    const randomBuffer = new THREE.BufferAttribute(randomArray, 1)
    geometry.setAttribute('random', randomBuffer)

    const random = attribute("random")
    
    const material = new THREE.MeshStandardNodeMaterial({ map: uvChecker, transparent: true })
    const fade = uv().sub(0.5).length().smoothstep(0.5, 0.2)
    material.opacityNode = fade
    material.colorNode = random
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
    const frequencies = uniform(new THREE.Vector2(2, 0.25))

    //const _color = uniform(new THREE.Color('crimson'))
    
    const colors = uniformArray([
      new THREE.Color(0x0b5d79),
      new THREE.Color(0x5ed6c2),
      new THREE.Color(0xfeedaa),
      new THREE.Color(0xfc8f74),
      new THREE.Color(0xcf2c65)
    ])
    
    //const pattern = positionWorld.y 
      //      .mul(frequencies.x) .sub(time.mul(frequencies.y)) 
        //    .fract()  
    const pattern = positionWorld.y 
      .mul(frequencies.x)
      .sub(time.mul(frequencies.y))
      .fract()
      .mul(5)
      .floor()
      .toInt()

    gui.add(frequencies.value, 'x', 0, 10, 0.01).name("positionFrequency")
    gui.add(frequencies.value, 'y', 0, 10, 0.01).name("timeFrequency")
    //gui.addColor(_color, 'value').name('color')
    //material.colorNode = _color.mul(pattern)

    material.colorNode = colors.element(pattern)


    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.position.y = 1
    scene.add(mesh)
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
