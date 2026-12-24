import {smooth} from './crew-frames.ts'

// Where a sailor looks. Nobody sweeps the head from side to side like a fan:
// the eyes rest on something for a couple of seconds and then jump to the
// next thing in a quarter of one. Yaw is positive towards the sail, to
// leeward, and pitch is positive downwards, both in radians from the bow.
const spots:[number,number][]=[
  [.04,.02],[.36,-.3],[.04,.02],[-.42,.0],[.3,-.24],[.1,-.02],[.5,.2],[-.2,.03]
]
const stay=2.6,jump=.34
// The same instant always gives the same glance, so a pause holds still.
function spot(i:number){
  const h=Math.sin(i*127.1+311.7)*43758.5453
  return spots[Math.floor((h-Math.floor(h))*spots.length)]
}
/** Glance at a time in seconds. `who` keeps two people from nodding together. */
export function gaze(time:number,who=0){
  const t=time/stay+who*.37,i=Math.floor(t),u=smooth(0,jump/stay,t-i)
  const a=spot(i-1+who*17),b=spot(i+who*17)
  return {yaw:a[0]+(b[0]-a[0])*u,pitch:a[1]+(b[1]-a[1])*u}
}
