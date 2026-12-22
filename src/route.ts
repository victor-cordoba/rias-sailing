import {rad} from './sim.ts'

type Position={x:number,z:number}
type Motion=Position&{speed:number,heading:number,leeway?:number,sway?:number}

// Straight-line estimate at the current closing speed. No routing, hazards,
// forecasts or tacking allowance. Values in SI units except the heading.
export function minutesTo(boat:Motion,goal:Position){
  const u=goal.x-boat.x,v=goal.z-boat.z
  const range=Math.hypot(u,v)
  if(range<5)return 0
  const heading=(boat.heading+(boat.leeway??0))*rad
  const side=(boat.sway??0)*(Math.cos(boat.heading*rad)*u+Math.sin(boat.heading*rad)*v)
  const closing=(boat.speed*(Math.sin(heading)*u-Math.cos(heading)*v)+side)/range
  if(closing<=.15)return null
  return Math.ceil(range/closing/60)
}

// Four metres between fixes. At sea, retain the first fix and the latest
// manoeuvres when a long voyage fills the buffer. Keep the full 13 M
// San Simón–Rodas run at the original spacing.
export function logFix(track:Position[],s:Position){
  const tail=track.at(-1)
  if(tail&&Math.hypot(tail.x-s.x,tail.z-s.z)<4)return
  if(track.length>=8192){
    for(let i=1;i<2048;i++)track[i]=track[2*i]
    track.splice(2048,2048)
  }
  track.push({x:s.x,z:s.z})
}
