import * as THREE from 'three/webgpu'
import { max, mx_worley_noise_float, vec4, vec3,convertToTexture,texture, mix,sqrt,TWO_PI, vec2, viewportUV,  nodeObject, mul, viewportCoordinate, viewportSize, mx_noise_float } from 'three/tsl'
import { voronoi } from './voronoi.js'

export class ShatterNode extends THREE.Node 
{
  static get type() {
    return 'ShatterNode'
  }

  constructor(
    textureNode, 
    subdivision, 
    seed, 
    progress, 
    thickness, 
    _color, 
    colorStrength,
    offsetStrength
  ){
    super('vec4') 

    this.textureNode = textureNode
    this.subdivision = subdivision
    this.seed = seed
    this.progress = progress
    this.thickness = thickness
    this._color = _color
    this.colorStrength = colorStrength
    this.offsetStrength = offsetStrength
  }
  
  setup(){
    //Voronoi 
    const viewportMaxSide = max(viewportSize.x, viewportSize.y)
    const voronoiUV = viewportCoordinate.div(viewportMaxSide)
    const voronoiColor = voronoi(voronoiUV, this.subdivision, this.seed)
    
    //Cracks
    const crackNoise = mx_noise_float(voronoiUV.mul(5)).remap(-1, 1, 0, 0.5)
    const cracks = voronoiColor.g.step(this.progress.mul(this.thickness))
    const crackColor = this._color.mul(this.colorStrength)

    //Offset UV
    const goldenRatio = sqrt(5).add(1).div(2)
    const goldenAngle = goldenRatio.mul(TWO_PI)
    const angle = voronoiColor.a.mul(goldenAngle)
    const offset = vec2(angle.cos(), angle.sin()).mul(this.progress)
    const offsetUV = viewportUV.add(offset.mul(this.offsetStrength))
    
    return mix(crackColor, texture(this.textureNode,offsetUV), cracks)
  }
}

export const shatter = (
  textureNode,
  subdivision,
  seed,
  progress,
  thickness,
  _color, 
  colorStrength,
  offsetStrength
) => new ShatterNode(
  convertToTexture(textureNode),
  nodeObject(subdivision),
  nodeObject(seed),
  nodeObject(progress),
  nodeObject(thickness),
  nodeObject(_color),
  nodeObject(colorStrength),
  nodeObject(offsetStrength)
)
