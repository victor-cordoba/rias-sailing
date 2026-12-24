import {catRightingArm,heelLift} from './displacement.ts'
import {catFrame,keelAt,patin} from './cat-lines.ts'
import {fleet} from './fleet.ts'
import type {State} from './sim.ts'
import {tack} from './cat-rig.ts'

export const catStop=58
export const wires=['auto','deck','one','both'] as const
export type Trapeze=typeof wires[number]
const unit=(u:number)=>Math.min(1,Math.max(0,u))
const rad=Math.PI/180
const keel=catFrame(-1).bottom,half=patin+keelAt*catFrame(-1).w
// Separation of the windward keel from mean water, excluding the rudder
// and local chop. The tip of the asymmetric keel is outboard of the centre.
export function catClearance(angle:number){
  const a=Math.abs(angle)*rad
  return Math.max(0,heelLift('cat16',angle)+half*Math.sin(a)+keel*Math.cos(a))
}

// Two 75 kg sailors. Forward crew goes out first, then the helm. At a
// tack both come back over the trampoline before clipping in again.
export function extension(s:State,helm:boolean){
  return unit(s.wire-(helm?1:0))*unit((Math.abs(s.crewSide)-.72)/.23)
    *unit(1-Math.max(0,s.crewSide*s.boom)/14)
}
// Where each of the two is across the trampoline, from -1 to 1, and how low
// each is keeping under the boom. The weight above changes side with the
// wind. The bodies follow at the pace of somebody scrambling on a net.
export type CatCrew={helm:number,mate:number,helmLow:number,mateLow:number,lull:number,from:number}
export const station=(helm:boolean)=>helm?1.123:.243
/** Metres across from the hips of one sailor to the line of the boom. */
export function boomShadow(band:number,helm:boolean,boom:number){
  const a=boom*rad
  return Math.abs(band*.831*Math.cos(a)-(station(helm)-tack[2])*Math.sin(a))
}
export function crossTrampoline(c:CatCrew|undefined,crewSide:number,settle:number,boom:number,dt:number):CatCrew{
  // Only after a while with the sails empty do they sit one on each hull.
  const lull=settle<1?0:c?c.lull+dt:9
  const idle=unit((lull-.5)/.6),spare=(1-Math.abs(crewSide))*idle*idle*(3-2*idle)*.96
  // Through a tack they keep their seats until the sail comes over, and then go across in one move instead of waiting in the middle.
  // The boom coming over to their own side is the cue to go.
  const kept=c?.from??0
  const from=Math.abs(crewSide)>=.35?Math.sign(crewSide):boom*kept>4?-kept:kept
  const held=Math.abs(crewSide)>=.35?crewSide:from*.9*(1-idle)
  const follow=(x:number|undefined,goal:number,pace:number)=>
    x===undefined?goal:x+Math.max(-pace,Math.min(pace,(goal-x)*5))*dt
  const helm=follow(c?.helm,held+spare,1.15),mate=follow(c?.mate,held-spare,1.45)
  // Down quickly as the spar comes near, up again without hurry.
  const duck=(low:number|undefined,band:number,steering:boolean)=>{
    const want=unit((.92-boomShadow(band,steering,boom))/.27)
    return low===undefined?want:low+Math.max(-2.2*dt,Math.min(5*dt,want-low))
  }
  return {helm,mate,helmLow:duck(c?.helmLow,helm,true),mateLow:duck(c?.mateLow,mate,false),lull,from}
}
export function spill(angle:number){
  return 1/(1+(Math.abs(angle)/19)**4)
}

// Fixed-step roll in SI units. Hydrostatic arm comes from the two drawn
// hulls. Effective sail force, centre of effort, inertia, roll damping
// and high-angle spill are estimates for play, not measured polars.
export function rollCat(s:State,lateral:number,apparent:number,dt:number){
  const pressure=56*apparent*apparent*lateral
  const side=Math.sign(pressure)
  const load=Math.abs(pressure)
  const demand=s.trapeze==='auto'?2*unit((load-2680)/1660):
    s.trapeze==='deck'?0:s.trapeze==='one'?1:2
  const crossing=side!==Math.sign(s.crewSide)
  // Stow the hooks in a lull or when crossing. Do not switch both bodies
  // instantly from rail to rail simply because the wind vane flipped.
  const target=load<140?0:crossing&&s.wire>.1?s.crewSide:side*(demand?1:unit(load/1100))
  const move=dt*1.65
  s.crewSide+=Math.max(-move,Math.min(move,target-s.crewSide))
  // With the sails empty they sit one on each hull, not on all fours.
  s.settle=unit(s.settle+(load<140?dt:-dt)*1.1)
  s.crew=crossTrampoline(s.crew,s.crewSide,s.settle,s.boom,dt)
  const reach=!crossing&&Math.abs(s.crewSide)>.85&&load>140?demand:0
  s.wire+=Math.max(-dt*4.5,Math.min(dt*1.6,reach-s.wire))
  const out=.5*(extension(s,true)+extension(s,false))
  const phi=s.heel*rad
  const x=s.crewSide*(.70+1.02*out),y=1.07+.095*out
  const weight=9.81*(150*x*Math.cos(phi)+(145*.86+150*y)*Math.sin(phi))
  const buoyancy=295*9.81*catRightingArm(s.heel)
  const torque=weight-buoyancy-pressure*spill(s.heel)
  const inertia=470+150*x*x
  s.rollRate+=(torque-3750*s.rollRate)*dt/inertia
  const limit=fleet.cat16.maxHeel
  s.heel+=s.rollRate*dt/rad
  if(Math.abs(s.heel)>limit){
    s.heel=Math.sign(s.heel)*limit
    s.rollRate=0
  }
}
