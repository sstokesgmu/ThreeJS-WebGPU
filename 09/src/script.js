import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Inspector } from 'three/addons/inspector/Inspector.js'
import { uv, Fn, mix, color, vec2, vec3, struct, float, time, mul, fract, atan, 
  add, sub, checker, distance, abs, floor, parallaxUV, hash, int, cos, mx_noise_float, mx_worley_noise_float, PI, TWO_PI} from 'three/tsl'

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
* Uv coordinates on a plane  
*/

const uvPattern = Fn(()=> {
  return uv() 
})


/**
 * Radial Gradiant 
 */

const radialGradiant = Fn(()=>{
  const polarUv = uv().sub(0.5) //Subtracting 0.5 shifts coordinates (0,0) from the left corner to the center of the plane
  const angle = atan(polarUv.x, polarUv.y) // Turn the coordinates into angles
  return vec3(angle.add(PI).div(TWO_PI))
})

// Colorful gradiant by cell  
const colorGradiant = Fn(() => {
  const gridUv = uv().mul(10).floor()
  return vec3(gridUv.div(10), 0)
})

// "pseudo Randomness" since reloading will provide the same output 
const pseudoRandom = Fn(({subdivisions = int(10)}) => {
  const gridUv = uv().mul(subdivisions).floor()
  const random = hash(gridUv.x.mul(subdivisions).add(gridUv.y))
  return vec3(random)
})

// Perlin Noise 
const perlinNoise = Fn(() => {
  //We could add a paramter called frequency to give the user the ability to change the frequency
  const perlinNoise = mx_noise_float(uv().mul(5))
  return vec3(perlinNoise.mul(6).add(time).fract().step(0.8))
})
export const palette = /*@__PURE__*/ Fn( ( [ t, a, b, c, d ] ) => {

	return a.add( b.mul( cos( mul( 6.283185, c.mul( t ).add( d ) ) ) ) );

}, { t: 'float', a: 'vec3', b: 'vec3', c: 'vec3', d: 'vec3', return: 'vec3' } );


//Pattern 10: LillyPads on Water()
const waterCaustics = Fn(({_causticInput = float(6)}) => {
  const depthUv = parallaxUV(uv(), 0.5).xy
  const causticInput = vec3(depthUv.mul(_causticInput), time.mul(0.3))
  const causticsNoise = mx_worley_noise_float(causticInput).pow(6) //? Why does pow 6 invert the 
  const depthColor = mix(color(0x1b3956), color(0x11eeff), causticsNoise)
  return vec3(depthColor)
})

const Foam = struct({effect: 'vec3', color: 'vec3'})
const foamEffect = Fn(() => {
  const foamInput = vec3(uv().mul(5), time.mul(0.1))
  const foamNoise = mx_noise_float(foamInput)
  const foamMask = foamNoise.abs().step(0.05).oneMinus()
  const foaamColor = color(0xe5f7ff)
  return Foam (vec3(foamMask), foaamColor)
})

const LilyPads = struct({mask: 'vec3', color: 'vec3'})
const lilyPads = Fn(() => {
  const lilyPadInput = uv().mul(4).add(6)
  const lilyPadNoise = mx_worley_noise_float(lilyPadInput)
  const lilyPadMask = lilyPadNoise.step(0.4).oneMinus()
  const lilyPadColor = mix(color(0xd7e689), color(0x329a89), lilyPadNoise.div(.4))
  return LilyPads(lilyPadMask,lilyPadColor.mul(lilyPadMask))
})

//Worley Noise 
const  worleyNoise = Fn(() => {
  const worleyUv = uv().mul(10)
  const worleyNoise = mx_worley_noise_float(vec3(worleyUv, time)).pow(2)
  return palette(
    worleyNoise, 
    vec3(0.5, 0.3, 0.4),
    vec3(0.9, 0.5, 0.4),
    vec3(1.0, 1.0, 1.0),
    vec3(0.0, 0.1, 0.2)
  )
})

/**
 * Camera
 */
// Base camera
const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 100)
camera.position.set(1.25, 2, 4)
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

/**
 * Floor
 */
{

    const textureColor = textureLoader.load('./floor-color.jpg')
    textureColor.colorSpace = THREE.SRGBColorSpace

    const geometry = new THREE.PlaneGeometry(10, 10)

    const material = new THREE.MeshBasicNodeMaterial({ map: textureColor, transparent: true })
    material.opacityNode = uv().sub(0.5).length().smoothstep(0.5, 0.2)

    const mesh = new THREE.Mesh(geometry, material)
    mesh.rotation.x = - Math.PI * 0.5
    mesh.receiveShadow = true
    scene.add(mesh)
}

/**
 * Patterns
 */
{
  // Geometry
  const geometry = new THREE.PlaneGeometry(2, 2, 1, 1)

  // Material
  const material = new THREE.MeshBasicNodeMaterial()

  /** Uv uvPatterns */
  //const result = uvPattern()
  //material.colorNode = vec3(result.x, result.y, 1)

  //const gradiant = uvPattern()
  //material.colorNode = vec3(gradiant.x.mul(10).fract())

  // Checker pattern 
  /**const checker = uvPattern()
  const x = checker.x.mul(10).fract().step(0.5)
  const y = checker.y.mul(10).fract().step(0.5)
  material.colorNode = vec3(add(x, y)).sub(1).abs()
  */

  // Easier way to write Checker Pattern 
  //material.colorNode = vec3(checker(uv().mul(10)))

  // Pattern 5
  // Using distance node 
  //material.colorNode = vec3(uv().distance(vec2(0.5)))

  // Using the length node, and subtraction which shifts the space 
  //material.colorNode = vec3(uv().sub(0.5).length())

  // Removing the subtraction  
  // material.colorNode = vec3(uv().distance(0.5))

  //Radial Gradiant 
  // material.colorNode = radialGradiant()
  
  //Psuedo Random 
  //material.colorNode = pseudoRandom({subdivisions:int(15)})

  //Perlin Noise
  //material.colorNode = perlinNoise()

  //Worley Noise 
  //material.colorNode = worleyNoise()

  //LillyPads on Water 
  //material.colorNode = waterCaustics()
  //material.colorNode = foamEffect()
  //material.colorNode = lilyPads()
  const foam = foamEffect().toVar()
  const lilypads = lilyPads().toVar() 
  let final = mix(waterCaustics(), foam.get('color'), foam.get('effect'))
  final = mix(final, lilypads.get('color'), lilypads.get('mask'))
  material.colorNode = final
  // Mesh
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.y = 1
  scene.add(mesh)
}
/**
 * Animate
 */
const timer = new THREE.Timer()

const tick = () =>
{
    timer.update()

    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)
}

renderer.setAnimationLoop(tick)
