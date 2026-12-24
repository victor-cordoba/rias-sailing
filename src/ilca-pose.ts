import {plus,minus,cross,unit,length,mix,turn,smooth,at,link,hinge,type V,type Frame} from './crew-frames.ts'
import {steerHand} from './steer-hand.ts'
import {gaze} from './crew-gaze.ts'
import type {Hiker} from './hiking.ts'

type Watch={hike?:number,heel:number,boom:number,time:number,hiker?:Hiker}
const sin=Math.sin,cos=Math.cos,rad=Math.PI/180
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))
// The sailor works at the front of the footwell, with the forward knee
// close to the ratchet. Everything below is measured from the old seat.
// Ducking under the boom slides the hips aft again, clear of the sheet.
export const fore=.28

// Fingers wrap the grip along X. Let the palm face the inside of the
// forearm instead of locking the whole hand to the hull's heading.
function glove(p:V,elbow:V,axis:V):Frame{
  const x=unit(axis)
  const z=unit(cross(x,plus(minus(elbow,p),[0,-.13,.06])))
  return {p,x,y:cross(z,x),z}
}

export function dinghyPose(s:Watch,helm:number){
  const side=s.hiker?.side??Math.tanh(-s.boom*.227)
  const hold=s.hiker?.hold??side
  const shift=1-smooth(.13,.98,Math.abs(side))
  const exchange=1-smooth(.065,.74,Math.abs(hold))
  const across=smooth(.0,1.16,Math.abs(hold-side))
  const crossing=s.hiker?1-smooth(.20,.98,s.hiker.goal*side):shift
  const duck=Math.max((s.hiker?.brace??1)*(1-smooth(5,22,Math.abs(s.boom))),crossing,across*.89)
  // Reduce leverage to stay within reach of the end of the stick at
  // full rudder. The feet remain under the centreline strap.
  const reach=smooth(.08,.89,-helm*side)*(1-shift)
  const hike=(1-duck)*(s.hike??smooth(1,18,Math.abs(s.heel)))*(1-.92*reach)
  const ahead=fore*(1-.8*duck)
  const t=s.time,bob=.006*sin(t*2.7)*sin(t*.93)
  // Lower the hips as the thighs slide across the rounded deck edge.
  const seat:V=[side*(.529+.389*hike-.118*reach),.297-.016*shift-.12*smooth(.25,.89,hike),
    .936-ahead-.072*shift-.012*across-.064*hike]
  const yaw=side*(1.127+.236*hike-.23*across)
  const bow=.137+1.23*duck-1.036*hike+.19*reach+bob
  const body=turn(seat,yaw,bow,.18*s.heel*rad)
  // The eyes rest on the bow, the sail and the water to windward in turn.
  const look=gaze(t)
  const head=turn(at(body,0,.546,0),.436*yaw+(1-duck)*side*.62*look.yaw,
    .075+.321*duck-.064*hike+bob+(1-duck)*.7*look.pitch,.132*s.heel*rad)
  const frames:Frame[]=[body,head]
  // Pivot at (0,.096,-.96) in the local stock. The actual tube continues
  // 98 cm from the hinge. During a handover the hand can slide inboard.
  const a=helm*.76
  const base:V=[.96*sin(a),.338,2.15-.96*cos(a)],straight:V=[0,.338,1.19]
  const aft:V=at(body,-hold*.192,.474,0)
  const shoulder=at(body,hold*.192,.474,0)
  // Once settled, the extension comes up in front of the ribs so the elbow
  // can hang. Crossing, it stays aft, clear of the knees. All of this is
  // with the tiller amidships: the hand then goes where the tiller takes it.
  const settled=smooth(.93,.995,Math.abs(side))*(1-smooth(0,.35,across))
  const minimum=.731-.271*settled-(s.hiker?.45*Math.max(shift,across,.74*duck)*(1-settled):0)
  const reachLimit=.63-.162*exchange
  const centre=mix(mix([side*(.426+.341*hike),.573-.026*hike,1.278-ahead-.172*hike],
    [side*.322-.156*hold,.448,1.163-ahead],Math.max(shift,across)),
    at(body,-hold*.32,.28,-.31),settled)
  // Close to the tiller the hand slides down the tube, as it does afloat.
  const along=(from:V)=>{
    let hand=plus(from,unit(minus(centre,from)),clamp(length(minus(centre,from)),minimum,.922))
    for(let i=0;i<3;i++){
      const v=minus(hand,aft)
      if(length(v)<=reachLimit)break
      hand=plus(aft,unit(v),reachLimit)
      const aim=minus(hand,from)
      hand=plus(from,unit(aim),clamp(length(aim),minimum,.922))
    }
    return hand
  }
  const grip=mix(along(base),
    steerHand(along(straight),base,straight,aft,at(body,0,.25,0),reachLimit,.455),settled)
  // Half way between the two, keep it under the thigh that crosses.
  grip[1]-=.3*settled*(1-settled)*Math.max(0,helm*side)
  const direct:V=[(.353+.285*hike)*side,.58+.055*duck+.039*hike+.015*sin(t*1.79),.516-ahead-.104*shift-.032*duck]
  const vector=minus(direct,shoulder)
  const trim=plus(shoulder,unit(vector),clamp(length(vector),.242,.603))
  const shaft=unit(minus(grip,base))
  // Reach over the other glove as the incoming hand closes around
  // the tube. Both briefly hold it, on either side of the sheet.
  const pass=(k:number)=>{
    const steer=1-smooth(.065,.74,k*hold)
    const palm=plus(mix(trim,grip,steer),shaft,k*.057*exchange)
    palm[1]+=.057*sin(Math.PI*steer)
    return {palm,steer}
  }
  const port=pass(-1),starboard=pass(1)
  const gap=minus(port.palm,starboard.palm)
  const distance=length(gap)
  if(distance<.108){
    const free=hold>0?starboard:port
    free.palm=plus(free.palm,unit(gap),(hold>0?-1:1)*(.108-distance))
  }
  const sheet=mix(port.palm,starboard.palm,smooth(-.065,.065,hold))
  for(const k of [-1,1]){
    const hip=at(body,k*.102,0,0)
    const foot:V=[.121*side+.104*k*shift,.143+.087*shift*Math.max(0,-k*side),
      .82-ahead-.134*k*side+.061*k*shift+.012*shift]
    const knee=hinge(hip,foot,[.51*k*shift,1,-.26-.13*k*side-shift],.448,.421)
    const {palm:hand,steer}=k<0?port:starboard
    const top=at(body,k*.192,.474,0)
    const elbow=hinge(top,hand,[.28*k+.56*side,-.67+.20*shift,.68-.62*k*side],.31,.346)
    const axis=mix([.53*side,.71,-.06],shaft,steer)
    frames.push(link(top,elbow),link(elbow,hand),glove(hand,elbow,axis),link(hip,knee),
      link(knee,foot),turn(foot,1.457*side+.118*k,-.026))
  }
  frames.push(link(base,grip))
  const tail:V=[seat[0],.22,seat[2]+.24]
  frames.push(link(tail,seat),turn(tail,yaw*.36),turn([-.19,.052,1.16]))
  return {frames,base,grip,duck,sheet,side,hold,hike}
}
