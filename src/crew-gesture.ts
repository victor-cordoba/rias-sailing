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
export function rudePose(frames:Frame[],shafts:(V|undefined)[],w:Rude,eased=false):{frames:Frame[],shafts:(V|undefined)[],hand:0|1,palm:{to:V,up:V,weight:number,grip:V,elbow:V}|undefined,fist:Fist}{
  const end=rudeTime(w.hold),t=w.t
  const k=w.hand??(shafts[0]&&!shafts[1]?1:!shafts[0]&&shafts[1]?-1:(w.bearing??-90)<0?-1:1),i=k<0?0:1,f=k<0?2:8
  const bearing=(w.bearing??90*k)*rad
  // Arm up, finger out with a snap, two more jabs, and down again.
  const rise=smooth(0,.5,t)*(1-smooth(end-.55,end,t))
  const out=smooth(.36,.52,t)*(1-smooth(end-.6,end-.43,t))
  const shove=jab(t,.46)+(end>2.1?.7*jab(t,1.1):0)+(end>2.6?.6*jab(t,1.65):0)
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
  // The arm points at them, as far round as that shoulder allows: across
  // the chest a little, out to the side but not behind it. The elbow stays
  // below the shoulder, forearm upright, the back of the hand to the other boat.
  const shoulder=frames[f].p
  const reach=facing+Math.max(k>0?-1.25:-.55,Math.min(k>0?.55:1.25,wrap(-bearing-facing)))
  const to=level([-Math.sin(reach),0,-Math.cos(reach)])
  const side=cross(up,to)
  const elbow=plus(plus(plus(shoulder,to,.22+.03*shove),up,-.08+.035*shove),side,-.04*k)
  const fist=plus(plus(elbow,up,.29+.035*shove),to,.07+.025*shove)
  const was=frames[f+2],bent=frames[f+1]
  // Elbow and hand swing round the shoulder from where they were: straight
  // lines would drag the hand through the chest and fold the arm on itself.
  // The hand comes in on the way, as an arm bends to lift: `dip` metres.
  const arc=(a:V,b:V,t:number,dip=0):V=>{
    const u=minus(a,shoulder),v=minus(b,shoulder),m=Math.hypot(...u),n=Math.hypot(...v)
    const angle=Math.acos(Math.max(-1,Math.min(1,dot(u,v)/(m*n)))),s=Math.sin(angle)
    const way=s<1e-3?mix(u,v,t):plus(scale(u,Math.sin((1-t)*angle)/s/m),v,Math.sin(t*angle)/s/n)
    return plus(shoulder,unit(way),m+(n-m)*t-dip*Math.sin(Math.PI*t))
  }
  const joint=arc(bent.p,elbow,rise),grip=arc(was.p,fist,rise,.1)
  next[f]={...frames[f],y:minus(joint,shoulder)}
  next[f+1]={...bent,p:joint,y:minus(grip,joint)}
  next[f+2]={...was,p:grip}
  // Fingers: first the fist closes hard, then the middle one comes out.
  const start:PoseName=eased&&i===0?'suelta':'puño',shut=smooth(.05,.3,t)*(1-smooth(end-.3,end-.05,t))
  // As the arm goes up the palm turns to look back at him, the back of the
  // hand at the other boat, fingers to the sky.
  // The palm looks back along the arm when the other boat is further round
  // than a forearm turns: nobody shows the back of the hand over a shoulder.
  const off=Math.atan2(dot(cross(to,them),up),dot(to,them)),most=Math.max(-1.2,Math.min(1.2,off))
  const shown=plus(scale(to,Math.cos(most)),cross(up,to),Math.sin(most))
  return {frames:next,shafts,hand:i,palm:rise>0?{to:scale(shown,-1),up,weight:rise,grip:was.p,elbow:bent.p}:undefined,fist:out>0?{side:i,from:'cerrada',to:'peineta',blend:[out,out,out,out,out]}:
    {side:i,from:start,to:'cerrada',blend:[shut,shut,shut,shut,shut]}}
}
