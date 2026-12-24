import {fleet,type BoatId} from './fleet.ts'
import {outline,type WaterShape} from './hull-contact.ts'
import {j80Boom,j80Rig} from './j80-shrouds.ts'
import {cruiserBoom} from './cruiser-shrouds.ts'
import {tack as catTack,mastHead as catHead} from './cat-rig.ts'
import {catStop} from './trapeze.ts'
import {rad,type State} from './sim.ts'
import type {Obstacle,Sounding} from './navigation.ts'
import type {Strike} from './contact-response.ts'

// Spars in the boat frame, in metres above the waterline: mast station
// (negative is forward), masthead, gooseneck, foot and luff of the mainsail.
// Game estimates taken from the drawn rigs, not class measurements.
export const spars:Record<BoatId,{step:number,head:number,boom:number,foot:number,luff:number}>={
  j80:{step:j80Rig.tack[2],head:10,boom:j80Rig.tack[1],foot:3.48,luff:8.15},
  oceanis:{step:-1.1,head:13.9,boom:2.62,foot:4.25,luff:11.2},
  ilca:{step:-1.22,head:6,boom:.9,foot:2.68,luff:5.1},
  cat16:{step:catTack[2],head:catHead,boom:catTack[1],foot:2.74,luff:7.307}
}

export type RigPart='boom'|'sail'|'mast'
export type RigPoint={part:RigPart,x:number,z:number,y:number,arm:number,offset:number}
export type RigTouch=RigPoint&{object?:Obstacle,normalX:number,normalZ:number,depth:number}

// Heights that the port data does not carry. A quay stands 2.8 m over the
// datum, a racing mark is a low buoy and a lone pile or pylon is tall.
const quayTop=2.8,buoyTop=1.2,tall=60
export function topOf(o:Obstacle){
  return o.top??(o.hull?quayTop:o.radius<1?buoyTop:tall)
}

const shown=(s:State,boom=s.boom)=>s.boat==='j80'?j80Boom(boom):s.boat==='cat16'?Math.max(-catStop,Math.min(catStop,boom)):s.boat==='oceanis'?cruiserBoom(boom):boom

/** Points of the rig over the water: boom, leech and mast, with heel. */
export function rigPoints(s:State,boom=s.boom):RigPoint[]{
  const r=spars[s.boat],b=shown(s,boom)*rad,heel=s.heel*rad
  const h=s.heading*rad,sin=Math.sin(h),cos=Math.cos(h),ch=Math.cos(heel),sh=Math.sin(heel)
  const points:RigPoint[]=[]
  function add(part:RigPart,along:number,y:number){
    // Aft and to starboard of the mast, then heeled about the keel line.
    const aft=r.step+along*Math.cos(b),side=along*Math.sin(b)
    const offset=side*ch+y*sh,arm=-aft
    points.push({part,x:s.x+arm*sin+offset*cos,z:s.z-arm*cos+offset*sin,y:y*ch-side*sh,arm,offset})
  }
  add('boom',r.foot,r.boom)
  add('boom',r.foot*.55,r.boom)
  // The leech only while the mainsail is set.
  if(s.rig.main>.5)add('sail',r.foot*.62,r.boom+r.luff*.4)
  add('mast',0,r.head)
  add('mast',0,r.head*.6)
  return points
}

const contours=new WeakMap<WaterShape,Float64Array>()
function contour(hull:WaterShape){
  let c=contours.get(hull)
  if(!c)contours.set(hull,c=outline(hull))
  return c
}
// Nearest edge of a contour: its outward normal and the way out.
function within(c:Float64Array,x:number,z:number){
  let inside=false,best=Infinity,nx=0,nz=0
  for(let i=0,j=c.length-2;i<c.length;j=i,i+=2){
    const ax=c[j],az=c[j+1],bx=c[i],bz=c[i+1]
    if(az>z!==bz>z&&x<ax+(z-az)*(bx-ax)/(bz-az))inside=!inside
    const ex=bx-ax,ez=bz-az,len=ex*ex+ez*ez
    if(len<1e-12)continue
    const t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/len))
    const px=x-ax-t*ex,pz=z-az-t*ez,d=Math.hypot(px,pz)
    if(d<best){
      best=d
      const l=Math.sqrt(len)
      nx=ez/l
      nz=-ex/l
    }
  }
  if(!inside)return
  // The winding of a contour depends on its maker. Point away from its middle.
  let mx=0,mz=0
  for(let i=0;i<c.length;i+=2){mx+=c[i];mz+=c[i+1]}
  mx/=c.length/2
  mz/=c.length/2
  if(nx*(x-mx)+nz*(z-mz)<0){nx=-nx;nz=-nz}
  return {normalX:nx,normalZ:nz,depth:best}
}

function meets(p:RigPoint,o:Obstacle,level:number){
  // Fenders, pontoons and vessels under way are left to the hull.
  if(o.soft||o.vx!==undefined||o.vz!==undefined)return
  // A span is only solid above its clearance. Everything else, below its top.
  if(o.clear!==undefined?p.y<=o.clear-level:p.y>=topOf(o)-level)return
  if(o.hull){
    const reach=o.hull.reach??o.radius
    if(Math.abs(p.x-o.hull.x)>reach+1||Math.abs(p.z-o.hull.z)>reach+1)return
    return within(contour(o.hull),p.x,p.z)
  }
  const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)
  if(d>o.radius)return
  return d<1e-9?{normalX:0,normalZ:1,depth:o.radius}:{normalX:dx/d,normalZ:dz/d,depth:o.radius-d}
}

/** First part of the rig inside a quay, a pile, a span or a cliff. */
export function rigContact(s:State,land:Sounding,objects:readonly Obstacle[],level=0,boom=s.boom):RigTouch|undefined{
  for(const p of rigPoints(s,boom)){
    for(const o of objects){
      const hit=meets(p,o,level)
      if(hit)return {...p,object:o,...hit}
    }
    const h=land(p.x,p.z)
    if(!Number.isFinite(h)||h-level<=p.y)continue
    // Downhill, as for the hull.
    const height=(u:number,v:number)=>{
      const g=land(u,v)
      return Number.isFinite(g)?g:h
    }
    let a=height(p.x-.6,p.z)-height(p.x+.6,p.z),b=height(p.x,p.z-.6)-height(p.x,p.z+.6)
    if(Math.hypot(a,b)<1e-7){a=s.x-p.x;b=s.z-p.z}
    if(Math.hypot(a,b)<1e-7)b=1
    const l=Math.hypot(a,b)
    return {...p,normalX:a/l,normalZ:b/l,depth:.05}
  }
}

type Pose=Pick<State,'x'|'z'|'heading'>
type Ledger={loss:(t:{reason:'Colisión',x:number,z:number,arm:number,object?:Obstacle},now:number,closing:number,amount:number)=>number}

// The boom gives way: it is knocked inboard, the sail spills its wind and the
// spar drags her round towards the wall. A mast cannot give, so she stops
// as if the hull had struck. Game losses, not a model of the rigging.
export function resolveRig(s:State,previous:Pose,land:Sounding,objects:readonly Obstacle[],level=0,history?:Ledger):Strike|undefined{
  if(s.capsize||s.grounded)return
  const t=rigContact(s,land,objects,level)
  if(!t)return
  const h=s.heading*rad,sin=Math.sin(h),cos=Math.cos(h)
  const surge=s.speed*Math.cos(s.leeway*rad),sway=s.sway+s.speed*Math.sin(s.leeway*rad)
  const {length,beam,maxTurn}=fleet[s.boat],inertia=(length*length+beam*beam)/12
  let folded=false
  if(t.part!=='mast'){
    const side=Math.sign(s.boom)||1
    for(let a=Math.floor(Math.abs(s.boom));a>=0&&!folded;a--){
      const next=rigContact(s,land,objects,level,side*a)
      if(next&&next.part!=='mast')continue
      s.boom=side*a
      folded=true
    }
  }
  // Away from the wall. A boom end deep in a quay is pushed back inboard.
  let nx=t.normalX,nz=t.normalZ
  if(folded){
    const step=spars[s.boat].step,mx=s.x-step*sin,mz=s.z+step*cos
    const d=Math.hypot(mx-t.x,mz-t.z)
    if(d>1e-6){nx=(mx-t.x)/d;nz=(mz-t.z)/d}
  }
  const along=nx*sin-nz*cos,across=nx*cos+nz*sin
  const lever=t.arm*across-t.offset*along
  const closing=Math.max(0,-surge*along-sway*across-lever*s.yaw*rad)
  const touch={reason:'Colisión' as const,x:t.x,z:t.z,arm:t.arm,object:t.object}
  let severity:number
  if(folded){
    const impulse=.35*closing/(1+lever*lever/inertia)
    const ahead=surge*.994+along*impulse
    s.speed=ahead
    s.sway=sway+across*impulse
    s.leeway=0
    // The dragging spar slews her towards its own side.
    const drag=Math.sign(t.offset)*.06*Math.min(4,Math.abs(ahead))
    s.yaw=Math.max(-maxTurn,Math.min(maxTurn,s.yaw+lever*impulse/inertia/rad+drag))
    if(closing>.3)s.rollHit=Math.sign(t.offset)*Math.min(.07,closing*.02)
    severity=closing<=.8?0:Math.max(1,Math.round((closing-.8)**2*2))
  }else{
    const impulse=1.1*closing
    s.speed=surge+along*impulse
    s.sway=sway+across*impulse
    s.leeway=0
    s.yaw*=.5
    if(closing>.3){
      const kick=Math.min(.105,closing*.028)
      s.pitchHit=along*kick
      s.rollHit=across*kick
    }
    s.x=previous.x
    s.z=previous.z
    s.heading=previous.heading
    // Heel or the swing of the boom brought it in: ease her off the wall.
    const still=rigContact(s,land,objects,level)
    if(still){
      s.x+=still.normalX*(still.depth+.02)
      s.z+=still.normalZ*(still.depth+.02)
    }
    severity=closing<=.3?0:Math.max(1,Math.round((closing-.3)**2*4.5))
  }
  const loss=Math.min(100-s.damage,history?history.loss(touch,s.time,closing,severity):severity)
  s.damage+=loss
  return {reason:'Colisión',arm:t.arm,normalX:nx,normalZ:nz,closing,traffic:false,loss,rig:folded?t.part:t.part==='mast'?'mast':'boom',held:!folded}
}
