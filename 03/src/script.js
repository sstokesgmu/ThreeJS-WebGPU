import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { uv, vec2, vec3, vec4, positionLocal, positionWorld, positionGeometry, normalLocal, modelNormalMatrix, normalWorld,
normalView, screenUV, screenCoordinate, viewportUV, modelPosition, modelDirection, modelScale,
userData, attribute, checker, materialColor} from 'three/tsl'
import { TransformControls } from 'three/addons/controls/TransformControls.js'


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

//*** Playing with changing the viewport *** 
//renderer.setViewport(100, 100, sizes.width/4, sizes.width/4)

/**
 * Floor
 */
{
    const textureColor = textureLoader.load('./floor-color.jpg')
    textureColor.colorSpace = THREE.SRGBColorSpace

    const geometry = new THREE.PlaneGeometry(10, 10, 10, 10)

    const material = new THREE.MeshStandardNodeMaterial({ map: textureColor })


    //*** Material References change the material of the floor ***
    const pattern = vec3(checker(uv().mul(4)))
    material.colorNode = materialColor.mul(pattern)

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
     
    //Color
    

    /**
     * Different ways to add color to a mesh
     */ 
    //material.colorNode = vec3(0.2) // vec3(0.2, 0.2, 0.2)
    //material.colorNode = vec3() // vec3(0,0,0)
    
    // const foo = vec2(0.5,1)
    //material.colorNode = vec3(foo.x, foo.y, 0)  

    //const foo = vec2(0.7, 0.5)
    //material.colorNode = (foo, 0.3)
    
    //const foo = vec2(new THREE.Vector2(1, 0.4))
    //material.colorNode = foo.xyx
    
    /**
     * References 
     */
  
    //*** Output References ***
    //material.outputNode = Vector24(1, 0, 0, .5)
  
    // *** Position References *** 
    //material.outputNode = vec4(positionLocal, 1) //position relative to the mesh
    //material.outputNode = vec4(positionWorld, 1) // absolute world position, applying model matrix
    //material.outputNode = vec4(positionGeometry, 1) // Similar output to positionLocal but displacement not be applied yet
    
    //*** UV references *** 
    //material.outputNode = vec4(uv(),1,1)

    // *** Normal references *** 
    //material.outputNode = vec4(normalLocal, 1) //Normals local to the mesh 
    //material.outputNode = vec4(modelNormalMatrix.mul(normalLocal), 1) // surface normal * matrix built from mesh's world transform 
    //material.outputNode = vec4(normalWorld, 1) //Same as the line above
    //material.outputNode = vec4(normalView, 1)  

    //*** Screen and viewport References *** 
    //material.outputNode = vec4(screenUV, 1, 1)
    //material.outputNode = vec4(screenCoordinate, 1, 1) // in pixels, not 0-1: values > 1 clamp to white
    //material.outputNode = vec4(screenCoordinate.div(10000), 1, 1)
    //material.outputNode = vec4(viewportUV, 1, 1)


    //*** Model and Camera references ***
    //material.outputNode = vec4(modelPosition, 1) position of the model (not vertex, whole mesh origin)
    //material.outputNode = vec4(modelDirection, 1)
    //material.outputNode = vec4(modelScale, 1)
      

    //*** Attribute *** 
    //Using attribute we can get the specific material attribute directly 
    //material.outputNode = vec4(attribute('position'),1)
    //material.outputNode = vec4(attribute('uv'), 1, .5)

    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.position.y = 1

    // *** userData *** 
    //mesh.userData.foo = new THREE.Color('violet')
    //modelPositionaterial.outputNode = vec4(userData('foo'),1)
    //setTimeout(() => {
     // mesh.userData.foo.set('red')
    //}, 2000)


    scene.add(mesh)


    /**
    * Transformation Controls
    */
    const transformControls = new TransformControls(camera, canvas)
    transformControls.attach(mesh)
    scene.add(transformControls.getHelper())

    transformControls.addEventListener('dragging-changed', (event) => {
      controls.enabled = !event.value
    })
    
    window.addEventListener('keydown', (event) => {
      if(event.key === 'g')
          transformControls.setMode('translate')
      else if(event.key === 'r')
          transformControls.setMode('rotate')
      else if(event.key === 's')
          transformControls.setMode('scale')
  })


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
