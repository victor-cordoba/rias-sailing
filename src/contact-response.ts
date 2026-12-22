import {fleet} from './fleet.ts'
import {rad,type State} from './sim.ts'
import {contact,findContact,type Touch,type Sounding,type Obstacle} from './navigation.ts'

type Pose=Pick<State,'x'|'z'|'heading'>
export type Strike={
  normalX:number,normalZ:number,closing:number,arm:number,
  reason:Touch['reason'],traffic:boolean,loss:number
}

// The gradient is used only on a dry hit. The boundary of the elevation
// coverage acts like a soft barrier and never awards collision damage.
function surfaceNormal(t:Touch,land:Sounding,dx:number,dz:number){
  const {x,z,object}=t
  function height(u:number,v:number){
    const h=land(u,v)
    return Number.isFinite(h)?h:10
  }
  let a=object?x-object.x:height(x-.6,z)-height(x+.6,z)
  let b=object?z-object.z:height(x,z-.6)-height(x,z+.6)
  if(Math.hypot(a,b)<1e-7){
    a=-dx
    b=-dz
    if(Math.hypot(a,b)<1e-7)b=1
  }
  const length=Math.hypot(a,b)
  return {normalX:a/length,normalZ:b/length}
}

// Contact point velocity includes the sweep of the bow or stern and the
// motion of the other vessel. Normal impulse per unit mass, with a small
// rebound on hard surfaces. Keep the component along the dock when grazing.
// All losses are gameplay approximations, without a depth or repair model.
export function resolveContact(s:State,previous:Pose,land:Sounding,objects:Obstacle[],allowDamage=true):Strike|undefined{
  const t=findContact(s,land,objects)
  if(!t)return
  const {reason,arm,object}=t
  const grounded=reason==='Encallado',boundary=reason==='Límite de la zona'
  const traffic=object?.vx!==undefined
  const h=previous.heading*rad,sin=Math.sin(h),cos=Math.cos(h)
  const surge=s.speed*Math.cos(s.leeway*rad),sway=s.sway+s.speed*Math.sin(s.leeway*rad)
  const vx=object?.vx??0,vz=object?.vz??0
  const forward=surge-vx*sin+vz*cos,lateral=sway-vx*cos-vz*sin
  const sweep=lateral+arm*s.yaw*rad
  const {normalX:nx,normalZ:nz}=surfaceNormal(t,land,forward*sin+sweep*cos,-forward*cos+sweep*sin)
  const along=nx*sin-nz*cos,across=nx*cos+nz*sin
  const closing=Math.max(0,-forward*along-sweep*across)
  const {length,beam,maxTurn,radius}=fleet[s.boat]
  const inertia=(length*length+beam*beam)/12
  const lever=arm*across
  const restitution=grounded||boundary?0:traffic ? .06 : .16
  const impulse=(1+restitution)*closing/(1+lever*lever/inertia)
  const tangent=forward*across-lateral*along
  const friction=Math.min(Math.abs(tangent),impulse*(grounded ? .63 : .14))*Math.sign(tangent)
  s.speed=surge+along*impulse-across*friction
  s.sway=sway+across*impulse+along*friction
  s.leeway=0
  s.yaw=Math.max(-maxTurn,Math.min(maxTurn,s.yaw+lever*impulse/inertia/rad))
  // Constrain transfer from a scripted ferry. It cannot exchange momentum
  // with the player, so it must not catapult a dinghy across the channel.
  if(traffic){
    s.speed=Math.max(-2.2,Math.min(5.4,s.speed))
    s.sway=Math.max(-2.1,Math.min(2.1,s.sway))
  }
  const loss=boundary||!allowDamage?0:Math.min(100-s.damage,Math.round(Math.max(0,closing-.3)**2*(grounded?5:3.4)))
  s.damage+=loss
  if(!boundary&&closing>.3){
    const kick=Math.min(.105,closing*.028)
    s.pitchHit=along*kick
    s.rollHit=across*kick
  }

  // Project the attempted step along the contact plane. Leave a very
  // small gap to avoid re-triggering at rest. At a corner, fall back to
  // the previously validated pose rather than tunnelling through a wall.
  const dx=s.x-previous.x,dz=s.z-previous.z
  const remove=Math.min(0,dx*nx+dz*nz)
  s.heading=previous.heading
  const gap=object?Math.max(0,object.radius+radius-Math.hypot(
    previous.x+arm*sin-object.x,previous.z-arm*cos-object.z)):0
  s.x=previous.x+dx+nx*(gap+.018-remove)
  s.z=previous.z+dz+nz*(gap+.018-remove)
  if(contact(s,land,objects)){
    s.x=previous.x
    s.z=previous.z
  }
  return {reason,arm,normalX:nx,normalZ:nz,closing,traffic,loss}
}

// A short simulated crew push, available only after a recent contact.
// It changes momentum, never coordinates or the chosen wind.
export function pushOff(s:State,hit:Strike){
  const h=s.heading*rad
  const along=hit.normalX*Math.sin(h)-hit.normalZ*Math.cos(h)
  const across=hit.normalX*Math.cos(h)+hit.normalZ*Math.sin(h)
  const ahead=s.speed*Math.cos(s.leeway*rad),side=s.sway+s.speed*Math.sin(s.leeway*rad)
  const force=s.boat==='ilca'?1.04:s.boat==='oceanis' ? .54 : .8
  const push=Math.max(0,force-ahead*along-side*across)
  s.speed=ahead+push*along
  s.sway=side+push*across
  s.leeway=0
  s.yaw+=Math.sign(hit.arm)*push*across*4
}
