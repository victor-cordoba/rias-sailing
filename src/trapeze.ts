import {catRightingArm,heelLift} from './displacement.ts'
import {catFrame,keelAt,patin} from './cat-lines.ts'
import {fleet} from './fleet.ts'
import type {State} from './sim.ts'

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
