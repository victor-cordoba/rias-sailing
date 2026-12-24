import {fleet,type BoatId} from './fleet.ts'
import {rad,type State} from './sim.ts'
import {beachAt} from './beach-profile.ts'
import {keelDraft,underKeel} from './samil-bank.ts'
import {contact,findContact,solidContact,type Touch,type Sounding,type Obstacle} from './navigation.ts'

type Pose=Pick<State,'x'|'z'|'heading'>
export type Strike={
  normalX:number,normalZ:number,closing:number,arm:number,
  reason:Touch['reason'],traffic:boolean,loss:number
  bank?:{offset:number,towing:boolean,blocked:boolean}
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

// A notice can stay on screen for several seconds. A collision, however,
// lasts only while the same two surfaces are pressed against one another.
// Charge the peak of a continuous impact, not its length or render rate.
export function impactHistory(){
  const hits=new Map<object|string,{at:number,peak:number,unloaded:boolean}>()
  const damage=new Map<BoatId,number>()
  function loss(t:Touch,now:number,closing:number,amount:number){
    const target=t.object?.hull??t.object??t.reason
    const prior=hits.get(target)
    // Two clear ticks at 60 Hz or an actual reversal re-arm the surface.
    if(!prior||now-prior.at>2.5/60||now<prior.at||prior.unloaded&&closing>.3){
      hits.set(target,{at:now,peak:amount,unloaded:closing<-.1})
      return amount
    }
    prior.at=now
    if(closing<-.1)prior.unloaded=true
    const extra=Math.max(0,amount-prior.peak)
    prior.peak+=extra
    return extra
  }
  function select(s:State,id:BoatId){
    if(id===s.boat)return
    damage.set(s.boat,s.damage)
    s.boat=id
    s.damage=damage.get(id)??0
    s.fault=undefined
    s.strain=s.mending=0
    s.pitchHit=s.rollHit=s.sway=s.rollRate=s.wire=s.crewSide=0
    s.settle=1
    hits.clear()
  }
  function reset(){hits.clear();damage.clear()}
  return {loss,select,reset}
}
type History=ReturnType<typeof impactHistory>

// Contact point velocity includes the sweep of the bow or stern and the
// motion of the other vessel. Normal impulse per unit mass, with a small
// rebound on hard surfaces. Keep the component along the dock when grazing.
// All losses are gameplay approximations, without a depth or repair model.
export function resolveContact(s:State,previous:Pose,land:Sounding,objects:Obstacle[],history?:History,level=0):Strike|undefined{
  if(s.grounded||s.capsize)return
  const t=findContact(s,land,objects,level)
  if(!t)return
  const {reason,arm,object}=t
  const grounded=reason==='Encallado',boundary=reason==='Límite de la zona'
  const traffic=object?.vx!==undefined
  const h=(t.overlap?s.heading:previous.heading)*rad,sin=Math.sin(h),cos=Math.cos(h)
  const surge=s.speed*Math.cos(s.leeway*rad),sway=s.sway+s.speed*Math.sin(s.leeway*rad)
  const hull=object?.hull
  const vx=hull?.vx!==undefined?hull.vx-(hull.turn??0)*(t.z-hull.z):object?.vx??0
  const vz=hull?.vz!==undefined?hull.vz+(hull.turn??0)*(t.x-hull.x):object?.vz??0
  const forward=surge-vx*sin+vz*cos,lateral=sway-vx*cos-vz*sin
  const sweep=lateral+arm*s.yaw*rad
  const {normalX:nx,normalZ:nz}=t.overlap??t.bank??surfaceNormal(t,land,forward*sin+sweep*cos,-forward*cos+sweep*sin)
  const along=nx*sin-nz*cos,across=nx*cos+nz*sin
  const offset=t.overlap?.offset??t.offset??0
  const lever=arm*across-offset*along
  const approach=-forward*along-lateral*across-lever*s.yaw*rad
  // Lowering a board or changing the tide under a stationary keel is
  // not a new impact. Do not charge for starting inside a shoal.
  const settled=t.bank&&underKeel({...s,...previous},level)<=0
  const closing=settled?0:Math.max(0,approach)
  const {length,beam,maxTurn,radius}=fleet[s.boat]
  const inertia=(length*length+beam*beam)/12
  const restitution=grounded||boundary||object?.soft?0:traffic ? .06 : .16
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
  // At high water the hull can reach the dry boundary before the keel
  // meets the bank. Use the same soft contact there as on the wet sand.
  const sand=t.bank||grounded&&(beachAt(t.x,t.z)?.sand(t.x,t.z,land(t.x,t.z))??0)>.5
  const hardness=sand?1.8:grounded?5:3.4
  const bearable=object?.soft?.75:.3
  const severity=boundary||closing<=bearable?0:Math.max(1,Math.round((closing-bearable)**2*hardness))
  const loss=Math.min(100-s.damage,history?history.loss(t,s.time,approach,severity):severity)
  s.damage+=loss
  if(!boundary&&closing>.3){
    const kick=Math.min(.105,closing*.028)
    s.pitchHit=along*kick
    s.rollHit=across*kick
  }

  // Project the attempted step along the contact plane. Leave a very
  // small gap to avoid re-triggering at rest. At a corner, fall back to
  // the previously validated pose rather than tunnelling through a wall.
  if(t.overlap){
    const lift=t.overlap.depth+.002
    s.x+=nx*lift
    s.z+=nz*lift
  }else{
    const dx=s.x-previous.x,dz=s.z-previous.z
    const remove=Math.min(0,dx*nx+dz*nz)
    s.heading=previous.heading
    const gap=object?Math.max(0,object.radius+(t.radius??radius)-Math.hypot(
      previous.x+arm*sin+offset*cos-object.x,previous.z-arm*cos+offset*sin-object.z)):0
    s.x=previous.x+dx+nx*(gap+.018-remove)
    s.z=previous.z+dz+nz*(gap+.018-remove)
  }
  if(contact(s,land,objects,level)){
    s.heading=previous.heading
    s.x=previous.x
    s.z=previous.z
  }
  if(grounded){
    // Retain the last navigable pose and the normal for the crew push.
    s.grounded=true
    s.risk=s.rollRate=0
    s.speed=s.sway=s.leeway=s.yaw=s.aback=s.jibBack=s.pitchHit=s.rollHit=0
  }
  const strike:Strike={reason,arm,normalX:nx,normalZ:nz,closing,traffic,loss}
  if(t.bank)strike.bank={offset:level-keelDraft(s.boat,s.board),towing:false,blocked:false}
  return strike
}

// A short simulated crew push, available while grounded or after a recent impact.
// It changes momentum, never coordinates or the chosen wind.
export function pushOff(s:State,hit:Strike){
  s.grounded=false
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

// A crew push alone cannot get out if the player lowers the water
// several decimetres while stopped. Let the tide or daggerboard free
// the boat, or haul it gently down the beach. Never teleport past a ship.
export function refloat(s:State,hit:Strike|undefined,land:Sounding,objects:Obstacle[],level:number,dt:number){
  if(!hit?.bank||!s.grounded)return false
  const bank=hit.bank
  const lifted=level-keelDraft(s.boat,s.board)>bank.offset+.01
  const clear=underKeel(s,level)
  if(lifted&&clear>.018||bank.towing&&clear>.12){
    if(solidContact(s,land,objects)){
      bank.towing=false
      bank.blocked=true
      return false
    }
    if(bank.towing)pushOff(s,hit)
    else s.grounded=false
    return true
  }
  if(!bank.towing||dt<=0)return false
  // Haul perpendicular to the beach's sampling axis. Keep the same
  // alongshore coordinate so the hull cannot slide into a headland.
  const speed=s.boat==='ilca'?1.04:s.boat==='oceanis'?.58:.78
  const d=Math.min(dt,1/30)*speed,north=beachAt(s.x,s.z)?.northFacing
  const x=north?s.x:s.x-d,z=north?s.z-d:s.z
  if(solidContact({...s,x,z},land,objects)){
    bank.towing=false
    bank.blocked=true
  }else{
    s.x=x
    s.z=z
  }
  return false
}
