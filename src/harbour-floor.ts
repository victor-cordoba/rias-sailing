import {mix,positionLocal,smoothstep,texture,vec3} from 'three/tsl'
import type {Flow} from './shader-node.ts'
import {landTile} from './land-cover.ts'
import {within,type Beach} from './beach-people.ts'
import type {Grid} from './height-field.ts'
import type {WorldId} from './world.ts'
import {beaches as maresme} from './maresme-playas.ts'
import {beaches as barcelona} from './barcelona-playas.ts'
import {beaches as garraf} from './garraf-playas.ts'
import {beaches as daurada} from './daurada-playas.ts'
import {beaches as dauradasur} from './dauradasur-playas.ts'
import {beaches as delta} from './delta-playas.ts'

// The quays of the harbours from Blanes to the Sénia. Flown at noon, their
// concrete is as white as a beach in the photograph: here it goes back to
// grey, with its slabs, its stains and its asphalt. Slabs are scenery.
const sands:Partial<Record<WorldId,readonly Beach[]>>={maresme,barcelona,garraf,daurada,dauradasur,delta}

/** 255 where a sample of the 2 m relief is a quay or a street beside the
 *  water: flat, low and off every beach. Its edge down to the sea counts. */
export function pavedAt(g:Grid,id:WorldId){
  const {surface:y,width:w,rows:h,x0,z0,step}=g,flat=new Uint8Array(w*h)
  const sand=(sands[id]??[]).map(b=>{
    const xs=b.sand.map(p=>p[0]),zs=b.sand.map(p=>p[1])
    return {plan:b.sand,a:Math.min(...xs)-step,b:Math.min(...zs)-step,c:Math.max(...xs)+step,d:Math.max(...zs)+step}
  }).filter(b=>b.a<g.east&&b.c>x0&&b.b<g.south&&b.d>z0)
  const dune=(x:number,z:number)=>sand.some(b=>x>b.a&&x<b.c&&z>b.b&&z<b.d&&within(b.plan,x,z))
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
    const k=j*w+i,t=y[k]
    if(t<.7||t>5.5)continue
    if(Math.abs(y[k+1]-y[k-1])+Math.abs(y[k+w]-y[k-w])<.34&&!dune(x0+i*step,z0+j*step))flat[k]=1
  }
  // Three samples around: the slope that the relief leaves at the edge.
  const out=new Uint8Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(y[j*w+i]>6.5)continue
    let n=0
    for(let v=Math.max(0,j-3);v<=Math.min(h-1,j+3);v++)for(let u=Math.max(0,i-3);u<=Math.min(w-1,i+3);u++)n+=flat[v*w+u]
    if(n&&!dune(x0+i*step,z0+j*step))out[j*w+i]=Math.min(255,n*32)
  }
  return out
}

/** Concrete and asphalt over the photograph, which still says which is which. */
export function harbourFloor(photo:Flow,light:Flow,green:Flow,rise:Flow,sharp:Flow,paved:Flow):Flow{
  const q=positionLocal
  const broad=texture(landTile('roca'),q.xz.div(47)).b,close=texture(landTile('roca'),q.xz.div(3.7)).b
  const concrete=mix(vec3(.105,.105,.104),vec3(.285,.275,.252),smoothstep(.10,.62,light))
  // Slabs of five metres, turned as few quays are, so that no joint runs along an edge.
  const u=q.x.mul(.921).add(q.z.mul(.391)),v=q.z.mul(.921).sub(q.x.mul(.391))
  const joint=(a:Flow):Flow=>smoothstep(.478,.494,a.div(5).fract().sub(.5).abs())
  const seams=joint(u).max(joint(v)).mul(sharp).mul(.26).oneMinus()
  const worn=broad.mul(.55).add(.74).mul(mix(1,close.mul(.5).add(.76),sharp))
  // Wet and dark where the wall goes down to the water.
  const wall=smoothstep(.02,.16,rise)
  const edge=mix(1,smoothstep(.1,1.3,q.y).mul(.42).add(.42),wall)
  const floor=mix(photo,concrete,.86).mul(worn).mul(mix(seams,1,wall)).mul(edge)
  return mix(photo,floor,paved.mul(green.mul(.85).oneMinus()))
}
