import * as T from 'three/webgpu'
import {cameraViewMatrix,float,mix,normalLocal,normalView,positionLocal,positionView,positionViewDirection,smoothstep,texture,vec2,vec3,vec4} from 'three/tsl'
import {landImage,landPhoto,landTile} from './land-cover.ts'
import {photoTile} from './martino-land.ts'

// Photographed rock for cliffs seen from a boat (scripts/costa/roca.py): the
// scan gives grain, cracks and relief at two sizes, each coast its own tone.
export type Rock='esquisto'|'caliza'|'granito'
const maps=new Map<string,T.Texture>()
function relief(stone:Rock){
  const name='roca-'+stone+'-relieve'
  let map=maps.get(name)
  if(!map){
    map=landImage(name)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=8
    maps.set(name,map)
  }
  return map
}
function colour(stone:Rock){
  if(stone==='granito')return photoTile('granito')
  const name='roca-'+stone
  let map=maps.get(name)
  if(!map){
    map=landPhoto(name)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=8
    maps.set(name,map)
  }
  return map
}

type Scalar=ReturnType<typeof float>
export type Look={
  /** Metres covered by the large and the small copy of the scan. */
  broad:number,fine:number,
  /** Dip of the strata on the walls, in metres of fall for each metre. */
  dip:number,
  /** Leaves out the colour of the large copy, for ground seen everywhere. */
  lean?:boolean}

/** `tint` averages one and multiplies the tone of the coast. `bend` tilts the
 *  normal by the same relief; both fade where a crack is under a pixel. */
export function rockFace(stone:Rock,{broad,fine,dip,lean=false}:Look){
  const p=positionLocal,n=normalLocal,away=positionView.length(),skin=colour(stone),bump=relief(stone)
  // Two upright projections and one from above. The samples are blended,
  // never the coordinates.
  const side=smoothstep(.35,.65,n.x.abs().div(n.x.abs().add(n.z.abs()).add(.001))),flat=smoothstep(.80,.96,n.y)
  const l=Math.hypot(1,dip),c=1/l,s=dip/l
  const wall=(map:T.Texture,u:Scalar,size:number)=>texture(map,vec2(u.mul(c).add(p.y.mul(s)),p.y.mul(c).sub(u.mul(s))).div(size))
  const floor=(map:T.Texture,size:number)=>texture(map,vec2(p.x.mul(.8).add(p.z.mul(.6)),p.z.mul(.8).sub(p.x.mul(.6))).div(size))
  const sample=(map:T.Texture,size:number)=>{
    const a=wall(map,p.x,size),b=wall(map,p.z,size),t=floor(map,size)
    return {all:mix(mix(a,b,side),t,flat),walls:mix(a,b,side),top:t}
  }
  const big=sample(bump,broad),small=sample(bump,fine)
  // From strata axes back to the level and the plumb, then to the world.
  const push=(q:ReturnType<typeof sample>)=>{
    const a=q.walls.rg.mul(2).sub(1),t=q.top.rg.mul(2).sub(1)
    const along=a.x.mul(c).sub(a.y.mul(s)),up=a.x.mul(s).add(a.y.mul(c))
    return mix(vec3(along.mul(side.oneMinus()),up,along.mul(side)),vec3(t.x.mul(.8).sub(t.y.mul(.6)),0,t.x.mul(.6).add(t.y.mul(.8))),flat)
  }
  const near=smoothstep(fine*150,fine*26,away),mid=smoothstep(broad*190,broad*42,away)
  const grain=sample(skin,fine).all.rgb.mul(4),slab=lean?vec3(1):sample(skin,broad).all.rgb.mul(4)
  // A third, very wide reading of the hollows keeps the walls from looking
  // tiled, and takes over where the other two have faded.
  const mass=mix(texture(bump,vec2(p.x.add(p.z.mul(.3)),p.y.mul(1.3)).div(broad*5.3)),texture(bump,vec2(p.z.sub(p.x.mul(.3)),p.y.mul(1.3)).div(broad*5.3)),side).b
  const high=p.y.mul(1.1)
  const patch=(size:number)=>mix(texture(landTile('roca'),vec2(p.x.add(p.z.mul(.4)),high.add(p.z.mul(.5))).div(size)),texture(landTile('roca'),vec2(p.z.add(p.x.mul(.4)),high.add(p.x.mul(.5))).div(size)),side).b
  const blotch=patch(broad*6.1)
  const hollow=(v:Scalar,depth:number)=>smoothstep(.04,.62,v).mul(depth).add(1-depth*.80)
  const tint=mix(vec3(1),slab,mid.mul(.85)).mul(mix(vec3(1),grain,near.mul(.8)))
    .mul(mix(1,hollow(big.all.b,.80),mid)).mul(mix(1,hollow(small.all.b,.55),near))
    .mul(mass.mul(.9).add(.55)).mul(blotch.mul(.7).add(.65))
  const bend=push(big).mul(mid).mul(1.35).add(push(small).mul(near).mul(.9))
  return {tint,bend,mass,blotch}
}

/** The view normal tilted by a push in world axes, never away from the eye. */
export function bentNormal(push:ReturnType<typeof rockFace>['bend']){
  const bent=normalView.add(cameraViewMatrix.mul(vec4(push,0)).xyz).normalize()
  return bent.add(positionViewDirection.mul(bent.dot(positionViewDirection).oneMinus().sub(.85).max(0))).normalize()
}
