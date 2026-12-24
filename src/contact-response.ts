import {fleet,type BoatId} from './fleet.ts'
import {rad,signed,type State} from './sim.ts'
import {keelDraft,sandy,seaward,underKeel,waterOver} from './samil-bank.ts'
import {lightweight,strand} from './stranding.ts'
import {contact,findContact,solidContact,type Touch,type Sounding,type Obstacle} from './navigation.ts'

type Pose=Pick<State,'x'|'z'|'heading'>
export type Strike={
  normalX:number,normalZ:number,closing:number,arm:number,
  reason:Touch['reason'],traffic:boolean,loss:number
  /** Aground. `keel`: her foils met the bottom, not the hull dry land. */
  bank?:Bank
  /** The rig struck, not the hull. `held`: it could not give way and she stopped. */
  rig?:'boom'|'sail'|'mast',held?:boolean
}
type Bank={offset:number,keel:boolean,sand:boolean,towing:boolean,blocked:boolean,
  /** Metres hauled, speed of the haul and seconds since it began. */
  hauled:number,pace:number,time:number,aim?:number,
  /** Hand on which she goes round a fixed obstacle. */
  side?:1|-1}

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
    s.kicked=0
    s.aground=undefined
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
  if(s.capsize)return
  if(s.grounded){
    // Still ploughing: dry land and anything solid stop her there.
    if((s.x!==previous.x||s.z!==previous.z||s.heading!==previous.heading)&&solidContact(s,land,objects)){
      s.x=previous.x
      s.z=previous.z
      s.heading=previous.heading
      if(s.aground)s.aground.slide=s.aground.slew=0
    }
    return
  }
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
  const sand=grounded&&sandy(t.x,t.z)
  const hardness=sand?1.2:grounded?5:3.4
  const bearable=object?.soft?.75:.3
  // A beach boat is made to land on the sand.
  const severity=boundary||closing<=bearable||sand&&lightweight(s.boat)?0:Math.max(1,Math.round((closing-bearable)**2*hardness))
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
    // Retain the last navigable pose and the normal for the haul off.
    s.grounded=true
    strand(s,{closing,x:t.x,z:t.z,soft:!!t.bank},surge,sway)
    s.risk=s.rollRate=0
    s.speed=s.sway=s.leeway=s.yaw=s.aback=s.jibBack=s.pitchHit=s.rollHit=0
  }
  const strike:Strike={reason,arm,normalX:nx,normalZ:nz,closing,traffic,loss}
  if(grounded)strike.bank={offset:level-keelDraft(s.boat,s.board),keel:!!t.bank,sand,towing:false,blocked:false,hauled:0,pace:0,time:0}
  return strike
}

function floatOff(s:State){
  s.grounded=false
  if(s.aground)s.aground.freed=0
}

// A short simulated crew push, available while grounded or after a recent impact.
// It changes momentum, never coordinates or the chosen wind.
export function pushOff(s:State,hit:Strike){
  floatOff(s)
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

// Water she needs under her before letting go, and how she is worked off:
// two people wade and push a beach boat, a yacht goes astern leaning over.
const spare=.35,hauls={
  cat16:{top:1.9,gain:1.6,turn:46},ilca:{top:1.8,gain:1.6,turn:52},
  j80:{top:1.7,gain:.8,turn:30},oceanis:{top:1.5,gain:.6,turn:24}
}
/** Course to leave on: out to sea, but never so close that the sails shake. */
export function wayOut(p:{x:number,z:number},out:{x:number,z:number},wind?:{from:number,wind:number}){
  const sea=Math.atan2(out.x,-out.z)/rad
  if(!wind?.wind)return sea
  const off=signed(sea-wind.from),close=62
  if(Math.abs(off)>=close)return sea
  const depth=(a:number)=>{
    let least=20
    for(const d of [25,50,90])least=Math.min(least,waterOver(p.x+d*Math.sin(a*rad),p.z-d*Math.cos(a*rad),0))
    return least
  }
  // The nearer tack, unless the other one has clearly more water.
  const near=wind.from+(off<0?-close:close),far=wind.from-(off<0?-close:close)
  return depth(far)>depth(near)+1?far:near
}

// Gets her off from any shore. The tide or the daggerboard may free the keel.
// Otherwise haul her down the slope into deep water and point her out to sea,
// so that the sails do not drive her straight back. Never teleport past a ship.
export function refloat(s:State,hit:Strike|undefined,land:Sounding,objects:Obstacle[],level:number,dt:number,wind?:{from:number,wind:number}){
  if(!hit?.bank||!s.grounded)return false
  const bank=hit.bank
  const clear=underKeel(s,level)
  if(!bank.towing&&bank.keel&&level-keelDraft(s.boat,s.board)>bank.offset+.01&&clear>.018){
    if(solidContact(s,land,objects)){
      bank.blocked=true
      return false
    }
    floatOff(s)
    return true
  }
  if(!bank.towing||dt<=0)return false
  const t=Math.min(dt,1/30),{top,gain,turn}=hauls[s.boat]
  const out=seaward(s.x,s.z)??seaward(s.x,s.z,24)??{x:hit.normalX,z:hit.normalZ}
  bank.time+=t
  bank.pace=Math.min(top,bank.pace+gain*t)
  if(bank.aim===undefined||bank.hauled<1)bank.aim=wayOut(s,out,wind)
  const enough=clear>spare&&bank.hauled>(bank.keel?1:4)
  if(enough)bank.pace=Math.max(.5,bank.pace-2*gain*t)
  const left=signed(bank.aim-s.heading)
  if(enough&&(Math.abs(left)<14||bank.time>25)){
    if(!solidContact(s,land,objects)){
      const h=s.heading*rad
      floatOff(s)
      s.speed=bank.pace*(out.x*Math.sin(h)-out.z*Math.cos(h))
      s.sway=bank.pace*(out.x*Math.cos(h)+out.z*Math.sin(h))
      s.leeway=s.yaw=0
      return true
    }
  }
  // Swing the bow only once the foot is off the ground.
  const swing=clear>.05||!bank.keel&&bank.hauled>1.5?Math.max(-turn*t,Math.min(turn*t,left*2.4*t)):0
  const d=bank.pace*t,afloat=(o:Obstacle)=>o.vx!==undefined||o.vz!==undefined
  let traffic=false
  const side=bank.side??1
  for(const veer of [0,40,70,95,125,-40,-70,-95,-125].map(v=>v*side))for(const spin of swing?[swing,0]:[0]){
    const a=veer*rad,x=s.x+d*(out.x*Math.cos(a)-out.z*Math.sin(a)),z=s.z+d*(out.x*Math.sin(a)+out.z*Math.cos(a))
    const next=solidContact({...s,x,z,heading:s.heading+spin},land,objects)
    if(next){
      traffic||=!!next.object&&afloat(next.object)
      continue
    }
    // Go round a rock or a pile, but wait for a boat to pass.
    if(veer&&traffic)break
    if(veer)bank.side=veer>0?1:-1
    s.x=x
    s.z=z
    s.heading=(s.heading+spin+360)%360
    bank.hauled+=d
    return false
  }
  bank.towing=false
  bank.blocked=true
  bank.pace=0
  bank.aim=undefined
  return false
}
