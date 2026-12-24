import * as T from 'three/webgpu'
import {float,materialColor,mix,normalMap,normalWorldGeometry,positionWorld,smoothstep,texture,uv,vec3} from 'three/tsl'
import {mottle,photoTile} from './martino-land.ts'
import {distant,outcrops,rockSkin,rubble} from './martino-stone.ts'
import {outcrop} from './granite.ts'

// The scanned boulders of San Martiño on the night shores. Each piece takes
// the box of the old slab, so every place, tilt and clearance still holds.
export type Boulder={shape:T.BufferGeometry,foot:T.Vector3[]}
export type Rocks={large:Boulder[],small:Boulder[],material?:T.Material}

// Its outermost corners, enough to keep a leaning stone out of the lane.
function corners(shape:T.BufferGeometry){
  const p=shape.attributes.position as T.BufferAttribute,found=new Set<number>(),way=new T.Vector3(),v=new T.Vector3()
  for(let k=0;k<260;k++){
    const y=1-2*(k+.5)/260,r=Math.sqrt(1-y*y)
    way.set(r*Math.cos(k*2.39996),y,r*Math.sin(k*2.39996))
    let best=-Infinity,at=0
    for(let i=0;i<p.count;i++){
      const far=v.fromBufferAttribute(p,i).dot(way)
      if(far>best){best=far;at=i}
    }
    found.add(at)
  }
  return [...found].map(i=>new T.Vector3().fromBufferAttribute(p,i))
}

export function nightRocks(pieces?:T.BufferGeometry[]):Rocks{
  if(!pieces){
    const shape=outcrop(),only=[{shape,foot:corners(shape)}]
    return {large:only,small:only}
  }
  const slab=outcrop(),to=new T.Box3().setFromBufferAttribute(slab.attributes.position as T.BufferAttribute)
  slab.dispose()
  const fit=(source:T.BufferGeometry):Boulder=>{
    const shape=source.clone(),from=new T.Box3().setFromBufferAttribute(shape.attributes.position as T.BufferAttribute)
    const size=to.getSize(new T.Vector3()).divide(from.getSize(new T.Vector3()))
    shape.applyMatrix4(new T.Matrix4().makeTranslation(to.min.x,to.min.y,to.min.z)
      .scale(size).multiply(new T.Matrix4().makeTranslation(-from.min.x,-from.min.y,-from.min.z)))
    return {shape,foot:corners(shape)}
  }
  return {large:pieces.slice(outcrops,distant).map(fit),small:pieces.slice(rubble).map(fit),material:nightStone()}
}

// The photographed skin under the moon: pale dry shoulders, a black belt
// left by the tide and a foot polished by the wash.
function nightStone(){
  const m=new T.MeshStandardNodeMaterial(),{map,relief}=rockSkin()
  const p=positionWorld,skin=texture(map,uv()).rgb,bump=texture(relief,uv()),slope=bump.xy.mul(2).sub(1)
  m.normalNode=normalMap(vec3(slope,slope.dot(slope).oneMinus().max(.04).sqrt()).mul(.5).add(.5))
  const stain=mottle(p.xz.add(p.y.mul(.7))),h=p.y.add(stain.sub(.5).mul(.9))
  const dry=smoothstep(.15,1.35,h),lichen=smoothstep(.45,.9,normalWorldGeometry.y).mul(smoothstep(.5,.85,stain)).mul(dry)
  // Grain a metre across, so a stone of eight metres is not a blown-up pebble.
  const flat=normalWorldGeometry.y.abs(),close=mix(texture(photoTile('granito'),p.xy.add(p.zy).div(2.9)),texture(photoTile('granito'),p.xz.div(2.9)),smoothstep(.5,.8,flat)).rgb
  const grain=close.dot(vec3(.33)).mul(3.1).add(.32)
  m.colorNode=skin.mul(materialColor.rgb).mul(grain).mul(bump.b.mul(.8).add(.2)).mul(mix(vec3(.2,.25,.23),vec3(2.15,2.2,2.25),dry).add(lichen.mul(.7)))
  m.roughnessNode=mix(float(.3),float(.92),dry)
  m.name='Ría nocturna · roca escaneada'
  return m
}

// Hillsides from the same two photographs, by slope and by height. Each is
// divided by its own mean: the vertices keep the colour of the bank.
export function photoGround(){
  const p=positionWorld,n=normalWorldGeometry.abs()
  const rock=photoTile('granito'),heath=photoTile('matorral')
  const wall=mix(texture(rock,p.xy.div(7.3)),texture(rock,p.zy.div(7.3)),smoothstep(.35,.65,n.x.div(n.x.add(n.z).add(.001))))
  const stone=mix(wall,texture(rock,p.xz.div(7.3)),smoothstep(.55,.85,n.y)).rgb.dot(vec3(.33)).mul(vec3(4.1,4.25,4.4))
  const scrub=texture(heath,p.xz.div(11)).rgb.mul(texture(heath,p.zx.div(67)).g.mul(4).add(.45)).mul(vec3(5,5.8,8.6))
  const grown=smoothstep(.6,.84,n.y.add(mottle(p.xz).sub(.5).mul(.3))).mul(smoothstep(1.6,4.6,p.y))
  return mix(stone,scrub,grown)
}
