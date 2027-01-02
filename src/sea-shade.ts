import * as T from 'three/webgpu'
import type {Flow} from './shader-node.ts'
import {Fn,If,float,mix,positionWorld,smoothstep,uniform,vec3} from 'three/tsl'
import type {sailLight} from './sail-light.ts'

export type Panel=ReturnType<typeof sailLight>

// Shade of the player's hull and sails on the water, and the pale image of
// the cloth. Solved at every pixel against the same planes as the deck.
export function seaShade(){
  const place=uniform(new T.Vector3()),course=uniform(new T.Vector2(0,-1)),sun=uniform(new T.Vector3(0,1,0))
  const half=uniform(new T.Vector2(1,1)),hull=uniform(0),gap=uniform(0),lift=uniform(new T.Vector2())
  const direct=uniform(0),mirror=uniform(0)
  const sails=[0,1].map(()=>({on:uniform(0),a:uniform(new T.Vector3()),n:uniform(new T.Vector3()),
    left:uniform(new T.Vector3()),right:uniform(new T.Vector3())}))
  // Barycentric test of a ray from the water against a triangle of cloth.
  function cover(ray:Flow):Flow{
    return sails.map<Flow>(s=>{
      const den=s.n.dot(ray),p=positionWorld.sub(s.a)
      const t=s.n.dot(p).negate().div(den.abs().max(.001)).mul(den.sign())
      const q=p.add(ray.mul(t))
      const u=q.dot(s.left),v=q.dot(s.right)
      const edge=u.min(v).min(u.add(v).oneMinus())
      return edge.mul(9).add(.5).clamp(0,1).mul(t.oneMinus().add(99).mul(.04).clamp(0,1))
        .mul(t.greaterThan(0).select(float(1),float(0))).mul(ray.y.greaterThan(0).select(float(1),float(0))).mul(s.on)
    }).reduce((a,b)=>a.max(b))
  }
  function apply(water:Flow,mirrored:Flow,fresnel:Flow,cinematic:boolean,cloth=true){
    return Fn(()=>{
      // Resolve shared terms before the branch: a value first written inside
      // it would stay undefined for the rest of the sea.
      const rgb=vec3(water).toVar(),look=vec3(mirrored).toVar(),share=float(fresnel).toVar()
      const q=positionWorld.xz.sub(place.xz),d2=q.dot(q)
      If(d2.lessThan(8100),()=>{
        if(cloth)rgb.mulAssign(cover(vec3(sun)).mul(direct).mul(.37).oneMinus())
        if(cloth&&!cinematic){
          // Each facet mirrors its own point of the sail, so the image breaks
          // up with the ripples instead of lying on the water like a decal.
          rgb.assign(mix(rgb,vec3(.672,.694,.617),cover(look).mul(share).mul(mirror).mul(.68)))
        }
        const ahead=q.x.mul(course.x).add(q.y.mul(course.y)),side=q.y.mul(course.x).sub(q.x.mul(course.y))
        const beam=gap.greaterThan(0).select(side.abs().sub(gap),side)
        const e=ahead.div(half.x),f=beam.div(half.y)
        const r=e.mul(e).add(f.mul(f)).oneMinus().max(0)
        const clear=gap.greaterThan(0).select(lift.x.add(side.sign().mul(lift.y)).max(0).mul(5).add(1),float(1))
        rgb.mulAssign(r.mul(hull).div(clear).oneMinus())
      })
      return rgb
    })()
  }
  // Ray from the seabed to the refracted point at the surface. The
  // shadow uses the same hull dimensions and heading as its waterline.
  function fromBelow(at:Flow,depth:Flow){
    const delta=at.sub(place.xz)
    const along=delta.dot(course)
    const side=delta.y.mul(course.x).sub(delta.x.mul(course.y))
    const beam=gap.greaterThan(0).select(side.abs().sub(gap),side)
    const l=along.div(half.x),w=beam.div(half.y)
    const r=l.mul(l).add(w.mul(w))
    const blur=depth.mul(.085).add(.13).min(.94)
    const shade=smoothstep(blur.oneMinus(),blur.add(1),r).oneMinus()
    const clear=gap.greaterThan(0).select(lift.x.add(side.sign().mul(lift.y)).max(0).mul(5).add(1),float(1))
    return shade.mul(hull).mul(mirror).mul(direct).div(clear).mul(depth.mul(-.055).exp())
  }
  function panel(i:number,p?:Panel){
    const s=sails[i]
    s.on.value=p?1:0
    if(!p)return
    s.a.value.set(p.origin.x,p.origin.y,p.origin.z)
    s.n.value.set(p.n.x,p.n.y,p.n.z)
    s.left.value.set(p.left.x,p.left.y,p.left.z).multiplyScalar(p.inv)
    s.right.value.set(p.right.x,p.right.y,p.right.z).multiplyScalar(p.inv)
  }
  function update(x:number,z:number,dx:number,dz:number,light:T.Vector3,contrast:number,cloth:boolean,
    shape:{length:number,beam:number,twin:boolean,roll:number,rise:number}){
    place.value.set(x,0,z)
    course.value.set(dx,dz)
    sun.value.copy(light)
    direct.value=contrast
    mirror.value=cloth?1:0
    half.value.set(shape.length,shape.beam)
    hull.value=shape.twin?.62:.75
    gap.value=shape.twin?Math.cos(shape.roll):0
    lift.value.set(shape.rise,Math.sin(shape.roll))
  }
  return {apply,panel,update,fromBelow}
}
