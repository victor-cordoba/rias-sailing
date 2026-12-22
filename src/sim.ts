import {fleet,type BoatId} from './fleet.ts'
import {windSea} from './wind-sea.ts'

// x east, z south, metres, seconds. Compass angles clockwise, wind FROM.
export const rad = Math.PI/180, knot = 1852/3600
export const wrap = (a:number) => (a%360+360)%360
export const signed = (a:number) => wrap(a+180)-180
export const start = (boat:BoatId='j80') => ({boat,board:1,leeway:0,x:0,z:0,heading:285,speed:2.25,yaw:0,heel:0,boom:-33,time:0,chop:1,chopFrom:15})
export type State = ReturnType<typeof start>
export type Input = {wind:number,from:number,tiller:number,sheet:number}
export const defaults = ():Input => ({wind:12,from:15,tiller:0,sheet:33})
export function apparent(s:State,c:Input){
  const angle = signed(c.from-s.heading)*rad
  const drift=s.leeway*rad
  const forward = c.wind*knot*Math.cos(angle)+s.speed*Math.cos(drift)
  const side = c.wind*knot*Math.sin(angle)+s.speed*Math.sin(drift)
  const speed=Math.hypot(forward,side)
  // At cancellation atan2 can report a spurious side from sin(±π).
  if(speed<1e-6)return {angle:0,speed:0}
  return {angle:Math.atan2(side,forward)/rad,speed}
}
const ease = (a:number,b:number,dt:number,tau:number)=>a+(b-a)*(1-Math.exp(-dt/tau))
// Envelope shared by the trim polar and the relative sheet load.
// With the boom freely following the wind there is no drive.
function sailContact(s:State,c:Input,awa:number){
  const incidence=Math.max(0,awa-c.sheet)
  const taut=Math.max(0,1-Math.abs(Math.abs(s.boom)-c.sheet)/6)
  return {incidence,taut}
}

export function step(s:State,c:Input,dt:number){
  const aw = apparent(s,c)
  const twa = Math.abs(signed(c.from-s.heading))
  const awa = Math.abs(aw.angle)
  // Toy polar and trim loss, to be replaced with calibrated foil forces.
  const drive = Math.min(1,Math.max(0,(twa-34)/19))
  const {incidence,taut}=sailContact(s,c,awa)
  const fill = taut*Math.min(1,incidence/6)
  const trim = fill*Math.exp(-(((c.sheet-awa*.48)/31)**2))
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
  const drag=1+raised*(.035-.38*lateral**2)
  const desired=Math.min(model.cap*knot,target*(1-.08*c.tiller**2)*drag)
  // Signed leeway in degrees, positive to starboard. Through-water
  // speed remains the magnitude, heading is still the bow direction.
  if(s.boat==='ilca'){
    const pressure=Math.min(1.25,(aw.speed/(14*knot))**2)
    s.leeway=ease(s.leeway,-lateral*pressure*(3+17*raised**2),dt,.65)
  }else s.leeway=0
  s.speed=ease(s.speed,desired,dt,desired<s.speed?model.coast:model.gain)
  s.yaw=ease(s.yaw,-c.tiller*Math.min(model.maxTurn,s.speed*model.turn),dt,model.yawTime)
  s.heading=wrap(s.heading+s.yaw*dt)
  s.heel=ease(s.heel,-lateral*Math.min(model.maxHeel,aw.speed**2*model.heel)*(1-.32*raised),dt,model.rollTime)
  const side = Math.abs(aw.angle)>178 ? Math.sign(s.boom) : -Math.sign(aw.angle)
  s.boom=ease(s.boom,side*Math.min(c.sheet,awa),dt,.5)
  const course=(s.heading+s.leeway)*rad
  s.x+=Math.sin(course)*s.speed*dt
  s.z-=Math.cos(course)*s.speed*dt
  s.chop=ease(s.chop,c.wind/12,dt,12)
  // Keep the previous orientation during calms. Follow the shortest arc,
  // independently of display rate or the boat's heading.
  if(c.wind>0){
    const delta=signed(c.from-s.chopFrom)
    s.chopFrom=Math.abs(delta)<.001?wrap(c.from):wrap(s.chopFrom+ease(0,delta,dt,16))
  }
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
