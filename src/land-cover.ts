import * as T from 'three/webgpu'
import {PhotoLoader} from './photo-pack.ts'
import {galicia} from './world.ts'
import {farSlopes} from './rias-horizonte-monte.ts'
import {cameraViewMatrix,float,materialColor,max,mix,normalLocal,normalView,positionLocal,positionViewDirection,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'

// The orthophoto stops at a few metres per pixel. Close to the shore the
// crowns of the scrub and the joints of the granite come from two seamless
// tiles (scripts/costa/suelo.py): slope in red and green, shade in blue.
// Their mipmaps average to a flat, neutral tone, so the photo takes over
// with distance and no pattern repeats on the skyline.
// The geometry is also built without a page, to check contacts and counts.
export function landImage(name:string){
  return typeof document==='undefined'?new T.Texture():new T.TextureLoader().load('./geodata/'+name+'.webp')
}
/** An opaque photograph, or the relief of one (`colour` false). The tiles that
 *  keep three unrelated readings in their channels go through `landImage`. */
export function landPhoto(name:string,colour=true){
  return typeof document==='undefined'?new T.Texture():new PhotoLoader({colour}).load('./geodata/'+name+'.webp')
}

const tiles=new Map<string,T.Texture>()
export function landTile(name:'monte'|'roca'){
  let map=tiles.get(name)
  if(!map){
    map=landImage(name)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    tiles.set(name,map)
  }
  return map
}

type Scalar=ReturnType<typeof float>
export function landCover(photo:typeof materialColor.rgb,wall?:Scalar){
  const p=positionLocal,n=normalLocal
  const light=photo.dot(vec3(.25,.6,.15))
  // Dark, never bluish pixels are scrub and wood; roofs, roads and sand stay.
  const green=smoothstep(.19,.34,light).oneMinus()
    .mul(smoothstep(-.012,.012,photo.g.sub(max(photo.r.mul(.93),photo.b))))
  const slope=smoothstep(.10,.30,n.y.oneMinus())
  const crowns=texture(landTile('monte'),p.xz.div(83))
  const groves=texture(landTile('monte'),vec2(p.x.mul(.8).add(p.z.mul(.6)),p.z.mul(.8).sub(p.x.mul(.6))).div(391))
  // Hills above the towns read as heath and gorse, not as pale lawn.
  // South of the ría the wooded slopes start right behind the houses.
  const south=smoothstep(9500,10500,p.z).mul(smoothstep(-8600,-7600,p.x).oneMinus())
  const hill=smoothstep(mix(45,14,south),mix(110,48,south),p.y).mul(green.oneMinus()).mul(.88)
  // Heath also covers their slopes; only the steepest faces stay bare.
  const gentle=slope.mul(hill.mul(smoothstep(.28,.42,n.y.oneMinus()).oneMinus()).oneMinus())
  const steep=wall?gentle.max(wall):gentle
  // Two upright projections. Blend the samples, never the coordinates:
  // fifteen kilometres from the origin that would draw fine stripes.
  const side=smoothstep(.35,.65,n.x.abs().div(n.x.abs().add(n.z.abs()).add(.001)))
  const roca=landTile('roca')
  const face=(across:Scalar,size:number,lean:number)=>texture(roca,vec2(across.add(p.y.mul(lean)),p.y.mul(1.18)).div(size)).rgb
  const rock=mix(face(p.x,31,.21),face(p.z,31,.21),side)
  const crag=mix(face(p.x,137,-.37),face(p.z,137,-.37),side)
  const wood=green.mul(steep.mul(.75).oneMinus())
  const canopy=crowns.b.mul(1.55).add(.18).mul(groves.b.mul(.9).add(.52))
  const stone=rock.b.mul(1.3).add(.38).mul(crag.b.mul(1.5).add(.28))
  // Seen from above, a cliff is only a few smeared pixels wide. Keep their
  // tone and take the grey of weathered granite from there on.
  const tone=light.mul(.55).add(.13)
  const moor=mix(vec3(1.02,.86,.50),vec3(.70,.78,.42),smoothstep(.35,.65,groves.b)).mul(light.mul(.40).add(.075)).mul(crowns.b.mul(.8).add(.62))
  const field=mix(photo,moor,hill)
  const bare=mix(field,vec3(1.03,.98,.90).mul(tone),steep.mul(green.mul(.55).oneMinus()).mul(.85))
  const tint=mix(vec3(1),vec3(1.0,.98,.72),wood)
  const ground=bare.mul(tint).mul(mix(1,canopy,wood)).mul(mix(1,stone,steep))
  const colour=galicia?farSlopes(ground,photo,wood,hill,steep):ground
  // Tilt the shading normal by both reliefs in world axes.
  const leaf=crowns.rg.mul(2).sub(1).mul(.95).add(groves.rg.mul(2).sub(1).mul(.6)).mul(wood)
  const split=rock.rg.mul(2).sub(1).mul(1.1).add(crag.rg.mul(2).sub(1).mul(1.2)).mul(steep)
  const push=vec3(leaf.x.add(split.x.mul(side.oneMinus())),split.y.negate(),leaf.y.add(split.x.mul(side)))
  // Never let it turn away from the eye: that leaves a white rim at sunset.
  const bent=normalView.add(cameraViewMatrix.mul(vec4(push,0)).xyz).normalize()
  const normal=bent.add(positionViewDirection.mul(bent.dot(positionViewDirection).oneMinus().sub(.85).max(0))).normalize()
  return {colour,normal,push}
}
