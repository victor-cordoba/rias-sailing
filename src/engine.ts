import type {BoatId} from './fleet.ts'

// Motor auxiliar de los dos veleros con quilla. Las cifras son aproximadas:
// interior con hélice dextrógira en el Oceanis y fueraborda en el J/80.
export type Engine={
  /** Morse lever, -1 full astern to 1 full ahead. */
  lever:number
  /** Shaft power actually turning, same sign convention. */
  power:number
}
export const idle=():Engine=>({lever:0,power:0})
const knot=.514444
const units={
  oceanis:{top:6.9,astern:.55,walk:3.4,wash:7,gain:7},
  j80:{top:5.4,astern:.5,walk:.5,wash:3.5,gain:5}
} as const
export const motored=(boat:BoatId):boat is keyof typeof units=>boat==='oceanis'||boat==='j80'
/** The lever has a notch in the middle, wide enough for a thumb. */
export const detent=(x:number)=>Math.abs(x)<.12?0:Math.sign(x)*(Math.min(1,Math.abs(x))-.12)/.88

export function turnShaft(e:Engine,dt:number){
  // The gearbox passes through neutral: no jump from ahead to astern.
  const goal=e.lever*e.power<0?0:e.lever
  e.power+=(goal-e.power)*(1-Math.exp(-dt/.45))
  if(Math.abs(e.power)<.01&&(!goal||e.lever*e.power<0))e.power=0
  if(!e.power&&e.lever)e.power=.011*Math.sign(e.lever)
}
/** Speed that the propeller alone would hold in flat water, m/s, signed. */
export const propeller=(boat:keyof typeof units,power:number)=>
  units[boat].top*knot*Math.sign(power)*Math.abs(power)**.62*(power<0?units[boat].astern:1)
export const engineGain=(boat:keyof typeof units)=>units[boat].gain
/** Sail and screw together. Neither adds much once the other is faster. */
export function together(sail:number,screw:number){
  return screw<=0?sail+screw:sail<=0?sail+screw:Math.cbrt(sail**3+screw**3)
}
/** Turning rate in deg/s from the screw. Astern the stern walks to port. */
export function screwTurn(boat:keyof typeof units,power:number,speed:number,tiller:number){
  const u=units[boat],still=Math.max(0,1-Math.abs(speed)/2.2)
  const walk=power<0?u.walk*-power*still:-.18*u.walk*power*still
  // Ahead, the wash strikes the rudder and steers a boat with no way on.
  return walk-(power>0?tiller*u.wash*Math.sqrt(power)*still:0)
}
/** Wind on a hull without drive: sideways drift in m/s and the bow falling off. */
export function windDrift(boat:keyof typeof units,wind:number,angle:number,speed:number){
  const beam=Math.sin(angle*Math.PI/180),still=1/(1+(speed/.9)**2)
  return {
    across:-beam*wind*knot*(boat==='j80'?.03:.036)*(.2+.8*still),
    turn:-beam*Math.min(1.8,wind/12)*1.5*still
  }
}
export function leverWords(e:Engine|undefined){
  if(!e||!e.lever)return 'Punto muerto'
  return (e.lever>0?'Avante ':'Atrás ')+Math.round(Math.abs(e.lever)*100)+' %'
}
