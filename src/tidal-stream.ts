import {knot,rad,signed,wrap} from './sim.ts'

// Tidal stream for a boat at anchor: in with the flood and out with the ebb,
// along the channel that the land leaves, harder where it narrows and almost
// nothing inside a harbour. Illustrative figures, without measurements of the
// rías behind them. Only the anchorage feels it: under way the game still has
// no stream, and neither do Creus and Ibiza, where the tide hardly moves.
type Land=(x:number,z:number)=>number
export type Turn='off'|'flood'|'ebb'
/** Where the water goes to, as a bearing, and metres per second. */
export type Stream={to:number,speed:number}
/** Towards the head of the rías, which all open to the south-west. */
export const upstream=55
const reach=1600,pace=80,turns=24
const open=(land:Land,x:number,z:number,bearing:number)=>{
  const u=Math.sin(bearing*rad),v=-Math.cos(bearing*rad)
  for(let d=pace;d<reach;d+=pace)if(land(x+u*d,z+v*d)>0)return d-pace
  return reach
}
/** Full flood at this spot. */
export function floodAt(land:Land,x:number,z:number):Stream{
  const clear=Array.from({length:turns},(_,i)=>open(land,x,z,i*360/turns))
  let best=-1,to=upstream,run=0,width=reach
  for(let i=0;i<turns;i++){
    const bearing=i*360/turns,off=Math.abs(signed(bearing-upstream))
    if(off>=90)continue
    // Water has to come from one side and leave by the other.
    const ahead=clear[i],back=clear[(i+turns/2)%turns],through=Math.min(ahead,back)
    const score=through*(1+.35*Math.cos(off*rad))
    if(score<=best)continue
    best=score;to=bearing;run=through
    width=clear[(i+turns/4)%turns]+clear[(i+3*turns/4)%turns]
  }
  const passing=Math.min(1,run/900)
  return {to,speed:knot*passing**2*Math.min(1.2,.55*Math.max(1,1400/Math.max(300,width)))}
}
/** Share of the flood, 1 to -1, some hours after the chosen moment of the tide. */
export const phase=(turn:Turn,hours=0)=>turn==='off'?0:(turn==='flood'?1:-1)*Math.cos(2*Math.PI*hours/12.42)
/** Stream now, from the flood of this spot. */
export function streamNow(flood:Stream,turn:Turn,hours=0):Stream{
  const k=phase(turn,hours)
  return {to:k<0?wrap(flood.to+180):flood.to,speed:flood.speed*Math.abs(k)}
}
/** The stream sets in little by little. Without one on either side, nothing. */
export function easeStream(now:Stream|undefined,next:Stream|undefined,dt:number):Stream|undefined{
  const vector=(s:Stream|undefined)=>s?[s.speed*Math.sin(s.to*rad),s.speed*Math.cos(s.to*rad)]:[0,0]
  const a=vector(now),b=vector(next),k=1-Math.exp(-dt/10)
  const x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,speed=Math.hypot(x,y)
  return speed<.004&&!next?.speed?undefined:{to:wrap(Math.atan2(x,y)/rad),speed}
}
export const readTurn=(value:unknown):Turn|undefined=>value==='off'||value==='flood'||value==='ebb'?value:undefined
