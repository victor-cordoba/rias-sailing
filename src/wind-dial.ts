import {rad,signed,wrap} from './sim.ts'

// Simulation uses meteorological FROM. Labels and inputs also use FROM. Only arrows show flow TO.
export const reciprocal=(degrees:number)=>wrap(degrees+180)
export const bearingLabel=(degrees:number)=>String(wrap(Math.round(degrees))).padStart(3,'0')+'°'
export const flowLabel=(from:number)=>bearingLabel(reciprocal(from))
export const viewBearing=(m:ArrayLike<number>)=>wrap(Math.atan2(-m[8],m[10])/rad)

// Three's camera matrix stores right, up and back as its first columns.
// Resolve the wind flow in the view's horizontal frame. Pitch must never
// swap ahead and astern. Screen bank matters at the helm when the boat heels.
export function windDial(from:number,m:ArrayLike<number>){
  const yaw=viewBearing(m)
  const bank=Math.atan2(m[1],m[5])/rad
  return signed(reciprocal(from)-yaw+bank)
}

// Bearing of a mark in the picture: 0 straight ahead of the camera, 90 to its right.
export const markInView=(bearing:number,sight:number)=>signed(bearing-sight)
