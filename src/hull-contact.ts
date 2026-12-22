import {fleet,type BoatId} from './fleet.ts'
import {catFrame,patin} from './cat-lines.ts'
import {station} from './lines-plan.ts'
import {cruiserFrame,dinghyFrame} from './sections.ts'
import {rad,type State} from './sim.ts'

// Local Z increases aft. A hull is shared by all its chart markers.
// dx/dz point forward in the scene (east/south). Heel is in radians.
// Collision is on the horizontal projection, without spars or bow waves.
export type Sections=readonly (readonly [aft:number,width:number,edge:number])[]
export type WaterShape={
  x:number,z:number,dx:number,dz:number,sections:Sections,heel?:number,reach?:number,halfSpacing?:number,
  vx?:number,vz?:number,turn?:number
}
export type Overlap={
  normalX:number,normalZ:number,depth:number,
  x:number,z:number,arm:number,offset:number
}

function sample(id:BoatId):Sections{
  return Array.from({length:25},(_,i)=>{
    const z=fleet[id].length*(i/24-.5)
    if(id==='cat16'){
      const {w,edge}=catFrame(z)
      return [z,w,edge]
    }
    if(id==='ilca'){
      const {w,edge}=dinghyFrame(z)
      return [z,w,edge]
    }
    if(id==='oceanis'){
      const {beam,deck}=cruiserFrame(z)
      return [z,beam,deck]
    }
    const {beam,sheer}=station(z)
    return [z,beam,sheer]
  })
}

export const lines={cat16:sample('cat16'),j80:sample('j80'),oceanis:sample('oceanis'),ilca:sample('ilca')}

export function shapeOf(s:State):WaterShape{
  const h=s.heading*rad
  return {x:s.x,z:s.z,dx:Math.sin(h),dz:-Math.cos(h),heel:s.heel*rad,
    sections:lines[s.boat],turn:s.yaw*rad,halfSpacing:s.boat==='cat16'?patin:0}
}

// The rail moves out to leeward. On the high side use the larger of the
// rail's projection and the rounded shoulder below it. This approximates
// contact with a differently sized boat without assuming equal freeboard.
export function outline(h:WaterShape,offset=0){
  const {x,z,dx,dz,sections,heel=0}=h
  const c=Math.cos(heel),s=Math.sin(heel)
  const points=new Float64Array(sections.length*4)
  let lo=0,hi=points.length-2
  for(const [aft,w,y] of sections){
    const port=offset-Math.max(.9*w,-s*y+c*w)
    const star=offset+Math.max(.9*w,s*y+c*w)
    points[lo++]=x-dx*aft-dz*port
    points[lo++]=z-dz*aft+dx*port
    points[hi]=x-dx*aft-dz*star
    points[hi+1]=z-dz*aft+dx*star
    hi-=2
  }
  return points
}

// The tunnel between the bows is water. Avoid a single convex hull that
// would register a hit long before either bow touches.
export function outlines(h:WaterShape){
  if(!h.halfSpacing)return [outline(h)]
  const spacing=h.halfSpacing*Math.cos(h.heel??0)
  return [outline(h,-spacing),outline(h,spacing)]
}

export function overlap(a:WaterShape,b:WaterShape):Overlap|undefined{
  if(!a.halfSpacing&&!b.halfSpacing)return pair(a,outline(a),outline(b))
  let hit:Overlap|undefined,count=0
  const right=outlines(b)
  for(const u of outlines(a))for(const v of right){
    const next=pair(a,u,v)
    if(!next)continue
    if(!hit||next.depth>hit.depth+1e-6){hit=next;count=1;continue}
    if(Math.abs(hit.depth-next.depth)>1e-6||
      hit.normalX*next.normalX+hit.normalZ*next.normalZ<.9999)continue
    // A simultaneous impact across both transoms is one blow, centred
    // between the supports, without a false steering impulse.
    count++
    for(const k of ['x','z','arm','offset'] as const)hit[k]+=(next[k]-hit[k])/count
  }
  return hit
}

// Separating axes of both envelopes. Use the shallower translation in
// either direction so that contact still resolves at a broadside or a pin.
function pair(a:WaterShape,u:Float64Array,v:Float64Array):Overlap|undefined{
  let depth=Infinity,nx=0,nz=0,line=0
  for(const shape of [u,v]){
    for(let i=0,j=shape.length-2;i<shape.length;j=i,i+=2){
      const ex=shape[i]-shape[j],ez=shape[i+1]-shape[j+1]
      const len=Math.hypot(ex,ez)
      if(len<1e-9)continue
      const x=ez/len,z=-ex/len
      let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity
      for(let k=0;k<u.length;k+=2){
        const p=u[k]*x+u[k+1]*z
        if(p<amin)amin=p
        if(p>amax)amax=p
      }
      for(let k=0;k<v.length;k+=2){
        const p=v[k]*x+v[k+1]*z
        if(p<bmin)bmin=p
        if(p>bmax)bmax=p
      }
      if(amin>bmax+1e-8||bmin>amax+1e-8)return
      if(bmax-amin<depth){depth=bmax-amin;nx=x;nz=z;line=amin}
      if(amax-bmin<depth){depth=amax-bmin;nx=-x;nz=-z;line=-amax}
    }
  }
  if(!Number.isFinite(depth))return
  // Midpoint of the common support interval. Picking the first vertex
  // turns a symmetric bow impact into a spurious kick on the helm.
  let low=-Infinity,high=Infinity
  for(const p of [u,v]){
    const target=p===u?line:line+depth
    let from=Infinity,to=-Infinity
    for(let k=0;k<p.length;k+=2){
      if(Math.abs(p[k]*nx+p[k+1]*nz-target)>.001)continue
      const along=-nz*p[k]+nx*p[k+1]
      from=Math.min(from,along)
      to=Math.max(to,along)
    }
    low=Math.max(low,from)
    high=Math.min(high,to)
  }
  const mid=(low+high)*.5,x=nx*line-nz*mid,z=nz*line+nx*mid
  return {normalX:nx,normalZ:nz,depth:Math.max(0,depth),x,z,
    arm:(x-a.x)*a.dx+(z-a.z)*a.dz,offset:(z-a.z)*a.dx-(x-a.x)*a.dz}
}
