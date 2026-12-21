import {rad} from './sim.ts'

type Position={x:number,z:number}
type Motion=Position&{speed:number,heading:number}

// Straight-line estimate at the current closing speed. No routing, hazards,
// forecasts or tacking allowance. Values in SI units except the heading.
export function minutesTo(boat:Motion,goal:Position){
  const u=goal.x-boat.x,v=goal.z-boat.z
  const range=Math.hypot(u,v)
  if(range<5)return 0
  const heading=boat.heading*rad
  const closing=boat.speed*(Math.sin(heading)*u-Math.cos(heading)*v)/range
  if(closing<=.15)return null
  return Math.ceil(range/closing/60)
}
