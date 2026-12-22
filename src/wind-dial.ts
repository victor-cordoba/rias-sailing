import {rad,signed,wrap} from './sim.ts'

// Simulation uses meteorological FROM. Display and sliders use flow TO.
export const reciprocal=(degrees:number)=>wrap(degrees+180)
export const flowLabel=(from:number)=>String(wrap(Math.round(reciprocal(from)))).padStart(3,'0')+'°'

// Three's camera matrix stores right, up and back as its first columns.
// Resolve the wind flow in the view's horizontal frame. Pitch must never
// swap ahead and astern. Screen bank matters at the helm when the boat heels.
export function windDial(from:number,m:ArrayLike<number>){
  const yaw=Math.atan2(-m[8],m[10])/rad
  const bank=Math.atan2(m[1],m[5])/rad
  return signed(reciprocal(from)-yaw+bank)
}
