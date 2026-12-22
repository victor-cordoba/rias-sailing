import {advanceRescue,overpowered,tumble,type Capsize} from './capsize.ts'
import {rudderLift,underKeel} from './samil-bank.ts'
import {fleet,type BoatId} from './fleet.ts'
import {j80Boom} from './j80-shrouds.ts'
import {catStop,rollCat,spill,type Trapeze} from './trapeze.ts'
import {windSea} from './wind-sea.ts'
import {crossDinghy,type Hiker} from './hiking.ts'

// x east, z south, metres, seconds. Compass angles clockwise, wind FROM.
export const rad = Math.PI/180, knot = 1852/3600
export const wrap = (a:number) => (a%360+360)%360
export const signed = (a:number) => wrap(a+180)-180
export const start = (boat:BoatId='j80') => ({
  trapeze:'auto' as Trapeze,wire:0,crewSide:0,rollRate:0,hiker:undefined as Hiker|undefined,
  boat,grounded:false,risk:0,capsize:undefined as Capsize|undefined,board:1,leeway:0,x:0,z:0,heading:285,speed:2.25,yaw:0,heel:0,boom:-33,time:0,chop:1,chopFrom:15,rippleX:0,rippleZ:0,
  // Signed surge, transient sway, backed sail, and a damped response to contact.
  sway:0,aback:0,jibBack:0,damage:0,pitchHit:0,rollHit:0
})
export type State = ReturnType<typeof start>
export type Input = {wind:number,from:number,tiller:number,sheet:number}
export const defaults = ():Input => ({wind:12,from:15,tiller:0,sheet:33})
export function apparent(s:State,c:Input){
  const angle = signed(c.from-s.heading)*rad
  const drift=s.leeway*rad
  const forward = c.wind*knot*Math.cos(angle)+s.speed*Math.cos(drift)
  const side = c.wind*knot*Math.sin(angle)+s.speed*Math.sin(drift)+s.sway
  const speed=Math.hypot(forward,side)
  // At cancellation atan2 can report a spurious side from sin(±π).
  if(speed<1e-6)return {angle:0,speed:0}
  return {angle:Math.atan2(side,forward)/rad,speed}
}
const ease = (a:number,b:number,dt:number,tau:number)=>a+(b-a)*(1-Math.exp(-dt/tau))
// Envelope shared by the trim polar and the relative sheet load.
// With the boom freely following the wind there is no drive.
function sailContact(s:State,c:Input,awa:number,sheet=c.sheet){
  // The boom hits its stop before the leech does. Extra sheet allows
  // twist and spilling wind on a tight reach even with the spar blocked.
  const incidence=Math.max(0,awa-c.sheet)
  const taut=Math.max(0,1-Math.abs(Math.abs(s.boom)-sheet)/6)
  return {incidence,taut}
}

// Speed along the sailing track is signed. A stern-first drift reverses
// the rudder. A separate lateral velocity dissipates after a side impact.
export function waterSpeed(s:State){
  return s.sway===0?Math.abs(s.speed):Math.hypot(s.speed*Math.cos(s.leeway*rad),s.speed*Math.sin(s.leeway*rad)+s.sway)
}
export function inIrons(s:State,c:Input){
  return c.wind>0&&s.speed<.6&&Math.abs(signed(c.from-s.heading))<38
}

// One short crew action. The headsail is held aback, or the ILCA boom
// pushed out by hand. The sign is the desired direction of the bow.
export function backSail(s:State,c:Input,side?:number){
  if(!inIrons(s,c))return false
  const angle=signed(c.from-s.heading)
  const sign=side||(Math.abs(c.tiller)>.18?c.tiller:-angle) || s.yaw || 1
  s.aback=Math.sign(sign)*15
  return true
}

export function step(s:State,c:Input,dt:number,level=0){
  if(s.capsize){
    advanceRescue(s,dt)
    evolveSea(s,c,dt)
    return
  }
  if(s.grounded){
    // The keel is supported by shore. Time and the surrounding sea continue.
    evolveSea(s,c,dt)
    return
  }
  const aw = apparent(s,c)
  const twa = Math.abs(signed(c.from-s.heading))
  const awa = Math.abs(aw.angle)
  // Toy polar and trim loss, to be replaced with calibrated foil forces.
  const drive = Math.min(1,Math.max(0,(twa-34)/19))
  // The wind cannot drive a solid boom through the shrouds. Once the
  // leech rests on the rig the eased rope itself can still go slack.
  const sheet=s.boat==='j80'?j80Boom(c.sheet):s.boat==='cat16'?Math.min(catStop,c.sheet):c.sheet
  const {incidence,taut}=sailContact(s,c,awa,sheet)
  const fill = taut*Math.min(1,incidence/6)
  const trim = fill*Math.exp(-(((sheet-awa*.48)/31)**2))
  const model=fleet[s.boat]
  // Broad reach planing allowance for the dinghy in a fresh simulated breeze.
  const surf=s.boat==='ilca'?Math.min(.21,Math.max(0,(c.wind-13)*.023))*
    Math.max(0,1-((twa-116)/51)**2):0
  const target = knot*Math.min(model.cap,c.wind*((.36+.19*Math.sin(twa*rad))*model.power+surf))*drive*trim
  // Synthetic coast-down and acceleration time constants, in seconds.
  // Daggerboard travel, 1 down. Raised, less wetted drag on a run,
  // less lateral grip and a shorter heeling couple. Illustrative only.
  const raised=s.boat==='ilca'?1-Math.min(1,Math.max(0,s.board)):0
  const lateral=Math.sin(aw.angle*rad)*drive*trim
  const drag=s.boat==='cat16'?.71+.29*spill(s.heel):1+raised*(.035-.38*lateral**2)
  // Windage on hull and spars creates sternway only once way is lost.
  // The heavier cruiser takes longer to start moving. These coefficients
  // are game estimates, not measured tacking data or a manoeuvring polar.
  const bare=Math.max(0,Math.min(1,(.56-s.speed)/.42))
  const trapped=Math.max(0,Math.min(1,(39-twa)/11))
  const pressure=Math.min(1.6,c.wind/12)
  if(twa>=49||!c.wind)s.aback=0
  const backed=Math.sign(s.aback)*Math.min(1,Math.abs(s.aback)*2)
  s.aback=Math.sign(s.aback)*Math.max(0,Math.abs(s.aback)-dt)
  if(s.jibBack||backed)s.jibBack=ease(s.jibBack,backed,dt,.31)
  if(Math.abs(s.jibBack)<.001)s.jibBack=0
  const windage=bare*trapped*pressure*(s.boat==='ilca' ? .72 : .59)
  const desired=Math.min(model.cap*knot,target*(1-.08*c.tiller**2)*drag)*(1-s.damage*.0025)-windage
  // Signed leeway in degrees, positive to starboard. Through-water
  // speed remains the magnitude, heading is still the bow direction.
  if(s.boat==='ilca'){
    const pressure=Math.min(1.25,(aw.speed/(14*knot))**2)
    s.leeway=ease(s.leeway,-lateral*pressure*(3+17*raised**2),dt,.65)
  }else if(s.boat==='cat16'){
    s.leeway=ease(s.leeway,-lateral*Math.min(4.5,2.25*(aw.speed/(16*knot))**2),dt,.55)
  }else s.leeway=0
  const tau=desired<s.speed?model.coast:model.gain
  s.speed=ease(s.speed,desired,dt,windage>0?tau/(1+1.2*bare):tau)
  // Simulated shallow-water resistance rises gradually before the
  // first keel touch. Do not infer a depth from the offshore sea mask.
  const gap=underKeel(s,level)
  if(gap<.38){
    const shallow=1-Math.max(0,gap)/.38
    const factor=1/(1+.235*shallow**2*Math.hypot(s.speed,s.sway)*dt)
    s.speed*=factor
    s.sway*=factor
  }
  const steering=s.boat==='ilca'?Math.max(.09,Math.cos(rudderLift(s,level))**2):1
  const rudder=-c.tiller*steering*Math.max(-model.maxTurn,Math.min(model.maxTurn,s.speed*model.turn))*(1-s.damage*.002)
  const cant=-Math.sin(signed(c.from-s.heading)*rad)*bare*trapped*pressure
  const assisted=backed*pressure*(s.boat==='oceanis'?5.8:s.boat==='ilca'?10:7.2)
  s.yaw=ease(s.yaw,rudder+cant*model.turn*.53+assisted,dt,model.yawTime)
  s.heading=wrap(s.heading+s.yaw*dt)
  const equilibrium=-lateral*Math.min(model.maxHeel,aw.speed**2*model.heel)*(1-.32*raised)
  const risk=s.boat==='ilca'?overpowered(s,c,aw.angle,aw.speed/knot,dt):0
  const lean=Math.abs(risk)*49>Math.abs(equilibrium)?risk*49:equilibrium
  if(s.boat==='cat16')rollCat(s,lateral,aw.speed,dt)
  else s.heel=ease(s.heel,lean,dt,model.rollTime)
  if(Math.abs(risk)>=1){
    tumble(s)
    evolveSea(s,c,dt)
    return
  }
  const side = Math.abs(aw.angle)>178 ? Math.sign(s.boom) : -Math.sign(aw.angle)
  const angle=s.boat==='ilca'&&backed?-backed*33:side*Math.min(sheet,awa)
  const lastBoom=s.boom
  s.boom=ease(s.boat==='j80'?j80Boom(s.boom):s.boom,angle,dt,.5)
  if(s.boat==='ilca')s.hiker=crossDinghy(s.hiker,lastBoom,s.boom,dt)
  const course=(s.heading+s.leeway)*rad
  s.x+=Math.sin(course)*s.speed*dt
  s.z-=Math.cos(course)*s.speed*dt
  if(s.sway!==0){
    const h=s.heading*rad
    s.x+=Math.cos(h)*s.sway*dt
    s.z+=Math.sin(h)*s.sway*dt
    s.sway=Math.abs(s.sway)<.001?0:s.sway*Math.exp(-dt/.83)
  }
  if(s.pitchHit||s.rollHit){
    const decay=Math.exp(-dt/.32)
    s.pitchHit=Math.abs(s.pitchHit)<.0001?0:s.pitchHit*decay
    s.rollHit=Math.abs(s.rollHit)<.0001?0:s.rollHit*decay
  }
  evolveSea(s,c,dt)
}
function evolveSea(s:State,c:Input,dt:number){
  s.chop=ease(s.chop,c.wind/12,dt,12)
  // Keep the previous orientation during calms. Follow the shortest arc,
  // independently of display rate or the boat's heading.
  if(c.wind>0){
    const delta=signed(c.from-s.chopFrom)
    s.chopFrom=Math.abs(delta)<.001?wrap(c.from):wrap(s.chopFrom+ease(0,delta,dt,16))
  }
  // Transport the two optical layers at the fixed physics rate. Rotating
  // elapsed time by the latest wind angle would teleport the whole pattern.
  // This phase speed is illustrative and does not move the hull or current.
  const drift=dt*(.12+.34*Math.sqrt(Math.min(2.1,Math.max(0,s.chop))))
  const bearing=s.chopFrom*rad
  s.rippleX-=drift*Math.sin(bearing)
  s.rippleZ+=drift*Math.cos(bearing)
  s.time+=dt
}
// Relative sheet load, not a calibrated force. A slack line carries no load.
export function loadRatio(s:State,c:Input){
  const a=apparent(s,c)
  const {incidence,taut}=sailContact(s,c,Math.abs(a.angle))
  return Math.min(1,taut*Math.sin(incidence*rad)*(a.speed/(16*knot))**2)
}

// Standalone reference used by the school and sea tests.
export const wave=windSea(defaults().from)
