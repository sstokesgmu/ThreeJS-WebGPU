import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Inspector } from 'three/addons/inspector/Inspector.js'
import { SkyMesh } from 'three/addons/objects/SkyMesh.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js'
import {mrt,output, renderOutput, uniform,  normalWorld, pass, uv, texture, vec2, time,  mul, sin, color, convertToTexture } from 'three/tsl'
import { chromaticAberration } from 'three/examples/jsm/tsl/display/ChromaticAberrationNode.js'
import { pixelationPass } from 'three/examples/jsm/tsl/display/PixelationPassNode.js'
import { sobel } from 'three/examples/jsm/tsl/display/SobelOperatorNode.js'
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js'
import { shatter } from './ShatterNode.js'

/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.threejs')

// Scene
const scene = new THREE.Scene()

// Loaders
const textureLoader = new THREE.TextureLoader()
const gltfLoader = new GLTFLoader()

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
camera.position.x = 4 * 1.25
camera.position.y = 3
camera.position.z = 2 * 1.25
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

//Adding Tone mapping object and a tone mapping list
const toneMappingList = {
  None: THREE.NoToneMapping,
  Linear: THREE.LinearToneMapping,
  Reinhard: THREE.ReinhardToneMapping,
  Cineon: THREE.CineonToneMapping,
  ACESFilmic: THREE.ACESFilmicToneMapping,
  AgX: THREE.AgXToneMapping,
  Neutral: THREE.NeutralToneMapping
}

const toneMapping = {
  value: 'Cineon'
}


renderer.toneMapping = toneMappingList[toneMapping.value]
renderer.toneMappingExposure = 3
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setClearColor(0x111111)
renderer.inspector = new Inspector()

//Adding renderer GUI to handle tone mapping 
const rendererGUI = renderer.inspector.createParameters("Renderer")
rendererGUI.add(toneMapping, 'value', Object.keys(toneMappingList)).name('toneMapping')
          .onChange(value => renderer.toneMapping = toneMappingList[ value ])

rendererGUI.add(renderer, 'toneMappingExposure', 1, 10, 0.01) //? How come here we don't need to add an onchange callback function


/**
 * Post processing
 */
const postProcessingGUI = renderer.inspector.createParameters("Post-Processing")


const renderPipeline = new THREE.RenderPipeline(renderer)
//Scene pass 
//(Future note some imported passed handle the scenePass internallly so we can technically 
//comment this out)
const scenePass = pass(scene, camera)
scenePass.setMRT(mrt({
  output: output, 
  normal: normalWorld
}))
renderPipeline.outputNode = scenePass.getTextureNode('output')


//Bloom pass
//const bloomPass = bloom(renderPipeline.outputNode)
//bloomPass.threshold.value = 0.25
//bloomPass.strength.value = 1
//renderPipeline.outputNode = renderPipeline.outputNode.add(bloomPass)

//Post-processing debuging 
//const postProcessingGUI = renderer.inspector.createParameters("Post-Processing")
//const bloomGUI = postProcessingGUI.addFolder('bloom')
//console.log(bloomPass)
//bloomGUI.add(bloomPass.threshold, "value", 0, 2, 0.01).name('threshold')
//bloomGUI.add(bloomPass.strength, "value", 0, 2, 0.01).name('strength')

// Pixelation Pass 
// ?What is the math behind this
// Commenting this out 
//const pixelationPassOutput = pixelationPass(scene, camera, 20, 2, 10) //Does a little bit more will create a scene render which
//makes us lose the chromaticAberration
//renderPipeline.outputNode = pixelationPassOutput

// Chromatic aberration pass
// ?What is the math behind this
//const chromaticAbberationPass = chromaticAberration(renderPipeline.outputNode, 2, vec2(0.5), 1)
//renderPipeline.outputNode = chromaticAbberationPass

//Sobel Pass
//const sobelPassOutput = sobel(renderPipeline.outputNode)
//renderPipeline.outputNode = sobelPassOutput
//Now instead of add this to overwrite the Chromatic aberration
//renderPipeline.outputNode = renderPipeline.outputNode.add(sobelPassOutput)


//Lesson 11 Skip MRT Pass 
//First Custom Pass : Creating a Drunk effect 

//renderPipeline.outputNode = renderPipeline.outputNode.mul(color('aquamarine'))
//Drunk Effect Pass 
//const drunkTexture = convertToTexture(renderPipeline.outputNode)
//const waveUV = vec2(uv().x, 
  //uv().y.add(uv().x.
    //add(time.mul(0.2)).mul(7).sin().mul(0.1))
  
//)
//renderPipeline.outputNode = texture(drunkTexture, waveUV).mul(color('aquamarine'))

//Shatter Pass

const subdivision = uniform(3)
const seed = uniform(18, 'int')
const progress = uniform(0.5)
const thickness = uniform(0.02)
const _color = uniform(color(0xff824d))
const colorStrength = uniform(3)
const offsetStrength = uniform(0.06)
const shatterPass = shatter(
  renderPipeline.outputNode, 
  subdivision, 
  seed,
  progress,
  thickness,
  _color,
  colorStrength,
  offsetStrength
)
renderPipeline.outputNode = shatterPass

//FXAA  Pass 
const fxaaPass = fxaa(renderPipeline.outputNode)
renderPipeline.outputNode = fxaaPass

//Shatter Pass Debug UI 
const shatterGui = postProcessingGUI.addFolder('Shatter')
shatterGui.add(subdivision, 'value', 1, 10, 1).name('subdivision')
shatterGui.add(seed, 'value', 0, 100, 1).name('seed')
shatterGui.add(progress, 'value', 0, 1, 0.001).name('progress')
shatterGui.add(thickness, 'value', 0, 0.05, 0.0001).name('thickness')
shatterGui.addColor(_color, 'value').name('color')
shatterGui.add(colorStrength, 'value', 1, 10, 0.01).name('colorStrength')
shatterGui.add(offsetStrength, 'value', 0, 0.2, 0.0001).name('offsetStrength')

//Adding another bloom pass
const bloomPass = bloom(renderPipeline.outputNode)
bloomPass.threshold.value = 0.25
bloomPass.strength = 1 
renderPipeline.outputNode = renderPipeline.outputNode.add(bloomPass)

/**
 * Floor
 */
{
    const texture = textureLoader.load('./floor-color.jpg')
    texture.colorSpace = THREE.SRGBColorSpace
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(10, 10),
        new THREE.MeshStandardNodeMaterial({ map: texture, transparent: true })
    )
    mesh.material.opacityNode = uv().sub(0.5).length().smoothstep(0.5, 0.2)
    mesh.rotation.x = - Math.PI * 0.5
    mesh.receiveShadow = true
    mesh.renderOrder = -1
    scene.add(mesh)
}

/**
 * Model
 */
const model = await gltfLoader.loadAsync('./anvil.glb')
model.scene.traverse(child =>
{
    if(child.isMesh)
    {
        child.castShadow = true
        child.receiveShadow = true
    }
})
scene.add(model.scene)

/**
 * Sky
 */
const sky = new SkyMesh()
sky.scale.setScalar(1000)
scene.add(sky)
const effectController = {
    turbidity: 5.5,
    rayleigh: 1.25,
    mieCoefficient: 0.02,
    mieDirectionalG: 0.35,
    elevation: 0.4,
    azimuth: 52,
    cloudCoverage: 0.4,
    cloudDensity: 0.4,
    cloudElevation: 0.5
}

const sun = new THREE.Vector3()

const skyChanged = () =>
{
    sky.turbidity.value = effectController.turbidity
    sky.rayleigh.value = effectController.rayleigh
    sky.mieCoefficient.value = effectController.mieCoefficient
    sky.mieDirectionalG.value = effectController.mieDirectionalG
    sky.cloudCoverage.value = effectController.cloudCoverage
    sky.cloudDensity.value = effectController.cloudDensity
    sky.cloudElevation.value = effectController.cloudElevation

    const phi = THREE.MathUtils.degToRad( 90 - effectController.elevation )
    const theta = THREE.MathUtils.degToRad( effectController.azimuth )

    sun.setFromSphericalCoords( 1, phi, theta )

    sky.sunPosition.value.copy( sun )
}

skyChanged()

// Debug
const skyGui = renderer.inspector.createParameters('Sky').close()

skyGui.add(effectController, 'turbidity', 0.0, 20.0, 0.1).onChange(skyChanged)
skyGui.add(effectController, 'rayleigh', 0.0, 4, 0.001).onChange(skyChanged)
skyGui.add(effectController, 'mieCoefficient', 0.0, 0.1, 0.001).onChange(skyChanged)
skyGui.add(effectController, 'mieDirectionalG', 0.0, 1, 0.001).onChange(skyChanged)
skyGui.add(effectController, 'elevation', -10, 90, 0.1).onChange(skyChanged)
skyGui.add(effectController, 'azimuth', - 180, 180, 0.1).onChange(skyChanged)

/**
 * Lights
 */
const directionalLight = new THREE.DirectionalLight(0xffaf85, 3)
directionalLight.castShadow = true
directionalLight.position.set(1, 1, 0.75)
directionalLight.shadow.radius = 5
directionalLight.shadow.normalBias = 0.1
scene.add(directionalLight)

const ambientLight = new THREE.AmbientLight(0x859dff, 1.25)
scene.add(ambientLight)

// Debug
const lightsGui = renderer.inspector.createParameters('Lights').close()

lightsGui.addColor(directionalLight, 'color').name('directionalColor')
lightsGui.add(directionalLight, 'intensity', 0, 5, 0.01).name('directionalIntensity')

lightsGui.addColor(ambientLight, 'color').name('ambientColor')
lightsGui.add(ambientLight, 'intensity', 0, 5, 0.01).name('ambientIntensity')

/**
 * Animate
 */
const tick = () =>
{
    // Update controls
    controls.update()

    // Render
    renderPipeline.render()
}

renderer.setAnimationLoop(tick)
