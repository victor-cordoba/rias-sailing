import {rad,signed} from './sim.ts'

// Three's camera matrix stores right, up and back as its first columns.
// Resolve true wind FROM in the view's horizontal frame. Pitch must never
// swap ahead and astern. Screen bank matters at the helm when the boat heels.
export function windDial(from:number,m:ArrayLike<number>){
  const yaw=Math.atan2(-m[8],m[10])/rad
  const bank=Math.atan2(m[1],m[5])/rad
  return signed(from-yaw+bank)
}
