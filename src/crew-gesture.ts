import {cross,dot,minus,mix,plus,smooth,unit,type Frame,type V} from './crew-frames.ts'
import {fingersFor,type Blend,type PoseName} from './crew-fingers.ts'
import type {Role} from './crew-greet.ts'

// The middle finger, for the trailer. Nothing in the game asks for it: the
// recorder calls `peineta` every frame with the clock of the gesture, and
// without a wish the crew sails exactly as before.
//   t        seconds since the gesture began; it is over at `rudeTime(hold)`
//   hold     seconds the finger stays up, 1.5 by default
//   bearing  where the other boat is, in degrees from the bow, starboard positive
//   hand     -1 port, 1 starboard; by default the one with nothing to hold
//   heel     of the boat in degrees, as the simulation gives it: the forearm
//            stands upright on the sea and the eyes stay on the horizon
export type Rude={t:number,hold?:number,bearing?:number,hand?:-1|1,heel?:number}
const wishes=new Map<string,Rude>()
export function peineta(id:string,wish?:Rude){
  if(wish)wishes.set(id,wish)
  else wishes.delete(id)
}
export const rudeTime=(hold=1.5)=>1.05+hold
export function rudeFor(id:string){
  const wish=wishes.get(id)
  return wish&&wish.t>0&&wish.t<rudeTime(wish.hold)?wish:undefined
}

// The fingers come in a file of their own. A recorder asks before the take
// and waits until this says yes, so the first frame already has them.
export const rudeReady=(id:Role)=>!!fingersFor(id)

const rad=Math.PI/180
const scale=(v:V,k:number):V=>[v[0]*k,v[1]*k,v[2]*k]
// Turn about the mast, with the sign of `turn` in crew-frames.
const swing=(v:V,a:number):V=>[v[0]*Math.cos(a)+v[2]*Math.sin(a),v[1],v[2]*Math.cos(a)-v[0]*Math.sin(a)]
const wrap=(a:number)=>a-2*Math.PI*Math.round(a/(2*Math.PI))
// A jab that rings off, starting at `from`.
const jab=(t:number,from:number)=>t<from?0:Math.exp(-5.5*(t-from))*Math.sin(13*(t-from))

export type Fist={side:0|1,from:PoseName,to:PoseName,blend:Blend}
// The pose with one arm up and the head on the other boat, and what the
// fingers of that hand do. `eased` says the port hand lay open on the knee.
export function rudePose(frames:Frame[],shafts:(V|undefined)[],w:Rude,eased=false):{frames:Frame[],shafts:(V|undefined)[],hand:0|1,palm:V|undefined,fist:Fist}{
  const end=rudeTime(w.hold),t=w.t
  const k=w.hand??(shafts[0]&&!shafts[1]?1:!shafts[0]&&shafts[1]?-1:(w.bearing??-90)<0?-1:1),i=k<0?0:1,f=k<0?2:8
  const bearing=(w.bearing??90*k)*rad
  // Arm up, finger out with a snap, two more jabs, and down again.
  const rise=smooth(0,.42,t)*(1-smooth(end-.5,end,t))
  const out=smooth(.3,.46,t)*(1-smooth(end-.55,end-.38,t))
  const shove=jab(t,.4)+(end>2.1?.7*jab(t,1.05):0)+(end>2.6?.6*jab(t,1.6):0)
  const next=frames.map(q=>({...q}))
  // Up on the sea, seen from the heeled deck, and the other boat level with it.
  const heel=(w.heel??0)*rad,up:V=[-Math.sin(heel),Math.cos(heel),0]
  const level=(v:V)=>unit(plus(v,up,-dot(v,up)))
  const them=level([Math.sin(bearing),0,-Math.cos(bearing)])
  // The head goes to the other boat as far as a neck turns, chin up.
  const chest=frames[0],head=frames[1]
  const facing=Math.atan2(chest.z[0],chest.z[2])
  const look=smooth(0,.3,t)*(1-smooth(end-.45,end-.05,t))
  const want=facing+Math.max(-1.2,Math.min(1.2,wrap(-bearing-facing)))
  const gaze=unit(plus(level([-Math.sin(want),0,-Math.cos(want)]),up,.3+.06*shove))
  const z=unit(mix(head.z,scale(gaze,-1),look)),x=unit(cross(unit(mix(head.y,up,look)),z)),y=cross(z,x)
  // The neck carries the head a little towards the shoulder that turns.
  const yaw=wrap(want-Math.atan2(head.z[0],head.z[2]))*look
  next[1]={p:plus(head.p,minus(swing(minus(head.p,chest.p),.12*yaw),minus(head.p,chest.p))),x,y,z}
  // The arm points at them, as far round as that shoulder allows, forearm
  // upright and the back of the hand to the other boat.
  const shoulder=frames[f].p
  const reach=facing+Math.max(k>0?-2.5:-.55,Math.min(k>0?.55:2.5,wrap(-bearing-facing)))
  const to=level([-Math.sin(reach),0,-Math.cos(reach)])
  const side=cross(up,to)
  const elbow=plus(plus(plus(shoulder,to,.24+.03*shove),up,.07+.035*shove),side,-.04*k)
  const fist=plus(plus(elbow,up,.29+.035*shove),to,.07+.025*shove)
  const was=frames[f+2],bent=frames[f+1]
  const joint=mix(bent.p,elbow,rise),grip=mix(was.p,fist,rise)
  next[f]={...frames[f],y:minus(joint,shoulder)}
  next[f+1]={...bent,p:joint,y:minus(grip,joint)}
  next[f+2]={...was,p:grip}
  const axis=unit(cross(up,them)),old=shafts[i]??was.x
  const held=shafts.slice()
  held[i]=unit(mix(dot(old,axis)<0?scale(old,-1):old,axis,rise))
  // Fingers: first the fist closes hard, then the middle one comes out.
  const start:PoseName=eased&&i===0?'suelta':'puño',shut=smooth(.05,.3,t)*(1-smooth(end-.3,end-.05,t))
  // Once the arm is on its way the palm looks back at him and the back of
  // the hand at the other boat.
  return {frames:next,shafts:held,hand:i,palm:rise>.25?scale(them,-1):undefined,fist:out>0?{side:i,from:'cerrada',to:'peineta',blend:[out,out,out,out,out]}:
    {side:i,from:start,to:'cerrada',blend:[shut,shut,shut,shut,shut]}}
}
