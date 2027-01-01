import * as T from 'three/webgpu'
import {cameraPosition,mix,positionWorld,smoothstep,texture,vec2,vec3} from 'three/tsl'
import type {Flow} from './shader-node.ts'

// The eight-by-eight group of 4096 m tiles occupied by the Vigo survey.
export const extent={west:-17920,north:-14848,step:32,size:1024} as const
let mask:T.Texture|undefined
function coverMap(){
  if(!mask){
    mask=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load('./geodata/rias-ladera.webp')
    mask.flipY=false
    mask.colorSpace=T.NoColorSpace
    mask.wrapS=mask.wrapT=T.ClampToEdgeWrapping
  }
  return mask
}

// Keep the response at the edges of the Vigo flight continuous with
// its hinterland. Neither the northern sheets nor the other seas change.
function catchment(point:Flow){
  const east=smoothstep(-14300,-12300,point.x).mul(smoothstep(12000,14400,point.x).oneMinus())
  const south=smoothstep(-11700,-9700,point.y).mul(smoothstep(14300,16100,point.y).oneMinus())
  return east.mul(south)
}

// The trees take over from the aerial imagery as we approach the shore.
// Apply the same cool tint at their roots, once per vertex.
export function distantCrown(point:Flow){
  const distance=cameraPosition.xz.sub(point).length()
  return mix(vec3(1),vec3(.27,.31,.50),smoothstep(900,3600,distance).mul(catchment(point)))
}

// At several kilometres even large houses are subpixel. Keep their roof
// mass separate from woodland. Avoid tinting quays, sand and cliff faces.
export function farSlopes(colour:Flow,photo:Flow,wood:Flow,hill:Flow,steep:Flow){
  const {west,north,size,step}=extent
  const uv=positionWorld.xz.sub(vec2(west,north)).div(size*step)
  const chart=texture(coverMap(),uv).rgb.toVar()
  const distance=cameraPosition.sub(positionWorld).length()
  const away=smoothstep(830,3350,distance).mul(catchment(positionWorld.xz))
  // Gaps in the groups are common on the ridges behind Vigo. At that
  // distance use the orthophoto's hue, with less contrast, to fill them.
  const confidence=chart.b.mul(.14).add(.86)
  const dry=smoothstep(4,23,positionWorld.y)
  const roof=smoothstep(.034,.63,chart.r)
  const canopy=smoothstep(.02,.86,chart.g)
  const exposed=steep.oneMinus().mul(dry)
  const forest=wood.max(hill.mul(.68)).max(canopy).mul(roof.mul(.93).oneMinus())
  const foliage=mix(vec3(.42,.51,.76),vec3(.20,.32,.53),forest)
  const shade=mix(foliage,vec3(.13,.23,.36),canopy.mul(roof.oneMinus()))
  const urban=mix(colour,photo.mul(vec3(1,.968,.96)),roof)
  return mix(colour,urban.mul(mix(shade,vec3(.94,.96,1),roof)),away.mul(exposed).mul(confidence))
}
