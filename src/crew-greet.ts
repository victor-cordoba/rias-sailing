import {at,dot,hinge,length,link,minus,mix,plus,smooth,turn,unit,type Frame,type V} from './crew-frames.ts'
import {idle,idleSeconds} from './crew-idle-data.ts'

// The crew on their feet, for the line-up on the pontoon. Metres from the
// spot between the heels, with the same axes as on board: right, up, aft.
// Every pose is a function of two clocks, so a pause or a test can hold it.
export type Build={hip:number,shoulder:V,arm:number,head:number,ankle:number,thigh:number,shin:number}
type Joints=Record<string,V>
const {sin,cos,exp}=Math
const scale=(v:V,k:number):V=>[v[0]*k,v[1]*k,v[2]*k]

export function build(joints:Joints,floor:number):Build{
  const span=(a:string,b:string)=>length(minus(joints[b],joints[a]))
  const thigh=span('th1.R','shin.R'),shin=span('shin.R','foot.R'),ankle=joints['foot.R'][1]-floor
  return {thigh,shin,ankle,hip:ankle+(thigh+shin)*.988,
    shoulder:minus(joints['ua1.R'],joints.pelvis),
    arm:span('ua1.R','fa1.R')+span('fa1.R','hand.R')+length(minus(joints['grip.R'],joints['hand.R'])),
    head:joints.head[1]-joints.pelvis[1]}
}

type Hand={at:V,shaft?:V,pole:V}
export type Pose={frames:Frame[],shafts:(V|undefined)[],open:number}
type Stance={
  hip?:V,yaw?:number,lean?:number,roll?:number,look?:V,
  hands:[Hand,Hand],feet?:[V,V],toes?:[number,number],open?:number
}

// The 14 frames of the rig: trunk, head, then arm, forearm, fist, thigh,
// shin and foot, port side first.
function figure(b:Build,s:Stance):Pose{
  const {hip=[0,0,0],yaw=0,lean=0,roll=0,look=[0,0,0],toes=[.16,-.16]}=s
  const body=turn([hip[0],b.hip+hip[1],hip[2]],yaw,lean,roll)
  const frames:Frame[]=[body,turn(at(body,0,.546,0),yaw+look[0],lean*.4+look[1],roll*.4+look[2])]
  for(const i of [0,1]){
    const k=i?1:-1,{at:hand,pole}=s.hands[i]
    const foot=s.feet?.[i]??[k*.125,0,k*.045]
    const ankle:V=[foot[0],b.ankle+foot[1],foot[2]]
    const shoulder=at(body,k*b.shoulder[0],b.shoulder[1],b.shoulder[2]),root=at(body,k*.115,0,0)
    const elbow=hinge(shoulder,hand,pole,b.arm*.44,b.arm*.56)
    const knee=hinge(root,ankle,[k*.03+sin(yaw)*-1,0,-1],b.thigh,b.shin)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,yaw),link(root,knee),
      link(knee,ankle),turn(ankle,toes[i]+yaw*.4))
  }
  return {frames,shafts:s.hands.map(h=>h.shaft),open:s.open??0}
}

// Rises between a and b, holds, and falls between c and d.
const hold=(t:number,a:number,b:number,c:number,d:number)=>smooth(a,b,t)*(1-smooth(c,d,t))
// Carries a hand round its shoulder instead of straight through it, or the
// arm would fold up and seem to vanish on the way.
function carry(root:V,a:Hand,b:Hand,t:number,front=0):Hand{
  const from=minus(a.at,root),to=minus(b.at,root),u=unit(from),v=unit(to)
  const angle=Math.acos(Math.max(-1,Math.min(1,dot(u,v)))),far=sin(angle)
  const arc=far<.02?mix(u,v,t):plus(scale(u,sin((1-t)*angle)/far),v,sin(t*angle)/far)
  const way=unit(plus(arc,[-.2,-.25,-1],front*sin(Math.PI*t)))
  return {at:plus(root,way,length(from)+(length(to)-length(from))*t),pole:mix(a.pole,b.pole,t),
    // Swung up through the front, the fist turns over with its thumb on top.
    shaft:unit(plus(mix(a.shaft!,b.shaft!,t),[0,1,0],front*sin(Math.PI*t)))}
}

// Breathing, and the weight that goes from one leg to the other with the hips,
// the chest and the eyes each at their own time. Recorded with Ajian Motion,
// see scripts/tripulacion/caminar.py. Each one starts at another point of it.
const beats=idle.length/8
function sway(clock:number){
  const t=(clock/idleSeconds%1+1)%1*beats,i=Math.floor(t),f=t-i
  const w=[.5*f*(-1+f*(2-f)),.5*(2+f*f*(-5+3*f)),.5*f*(1+f*(4-3*f)),.5*f*f*(f-1)]
  return (k:number)=>.001*w.reduce((sum,w,j)=>sum+w*idle[(i+j-1+beats)%beats*8+k],0)
}
function rest(b:Build,clock:number,seed:number){
  const breath=sin(clock*1.55+seed),at=sway(clock+seed*1.9)
  const hip:V=[at(0),-.012-.003*breath+at(1),0]
  const top=b.hip+b.shoulder[1]
  const hand=(k:number):Hand=>({
    at:[k*(b.shoulder[0]+.085)+hip[0],top-b.arm*.965+.004*breath,-.075+.012*sin(clock*.8+k+seed)],
    pole:[k*.55,-.1,1],shaft:unit([k*-.22,.12,-1])})
  return {hip,breath,yaw:at(2),lean:.035+.008*breath+at(3),roll:at(4),
    look:[at(5)-at(2),.02*breath+at(6),at(7)] as V,hands:[hand(-1),hand(1)] as [Hand,Hand],top}
}

export type Role='nemo'|'gabi'|'infiesta'|'patoso'|'pirata'|'capitan'
export const greetTime:Record<Role,number>={nemo:3.1,gabi:3.3,infiesta:3.4,patoso:3.9,pirata:4,capitan:3.5}

export function greeting(id:Role,b:Build,t:number,clock:number):Pose{
  const seed={nemo:0,gabi:2,infiesta:4,patoso:5.5,pirata:6.3,capitan:7}[id],r=rest(b,clock,seed)
  const side=b.shoulder[0],top=r.top,eyes=b.hip+b.head+.08
  const [port,star]=r.hands
  const root=(k:number):V=>[k*side+r.hip[0],top,b.shoulder[2]]
  const lift=(a:Hand,c:Hand,t:number,front=0)=>carry(root(1),a,c,t,front),still=(c:Hand,t:number)=>carry(root(-1),port,c,t)
  // A wave from the elbow, which stays under the shoulder. The palm looks at
  // the player and the wrist follows the forearm.
  const wave=(low:number,out:number,angle:number):Hand=>{
    const upper=b.arm*.44,fore=b.arm*.56,elbow=plus(root(1),[upper*out,-upper*low,-upper*.28])
    return {at:plus(elbow,[fore*sin(angle),fore*cos(angle)*.985,-fore*.17]),
      pole:unit(plus(minus(elbow,root(1)),[.2,-.5,0])),shaft:unit([-cos(angle),sin(angle),-.08])}
  }
  if(id==='nemo'){
    // A crisp naval salute: heels together, chest out, a nod at the end.
    const up=hold(t,.15,.55,2.05,2.5),nod=hold(t,2.2,2.45,2.6,3)
    const brim:Hand={at:[.135+r.hip[0],eyes+.005,-.17],pole:[.6,-1.35,-.45],shaft:unit([.25,-.3,1])}
    const stiff:Hand={at:[-side-.05,top-b.arm*.985,.0],pole:[-.4,0,1],shaft:unit([.1,0,-1])}
    return figure(b,{...r,roll:r.roll*(1-up),yaw:r.yaw*(1-up),lean:r.lean-.05*up,look:[r.look[0]*(1-up),.02-.05*up+.26*nod,0],
      hands:[still(stiff,up),lift(star,brim,up,.9)],open:up,
      feet:[[-.125+.045*up,0,-.045*(1-up)],[.125-.045*up,0,.045*(1-up)]]})
  }
  if(id==='capitan'){
    // An old hand: two fingers to the peak, a nod, and a small flick away.
    const up=hold(t,.15,.65,2.5,3.2),flick=hold(t,1.35,1.6,1.95,2.6),nod=hold(t,.75,1,1.05,1.4)
    const peak:Hand={at:[.14+r.hip[0],eyes+.005,-.20],pole:[.6,-1.35,-.45],shaft:unit([.3,-.35,1])}
    const away:Hand={at:[side+.05,eyes-.07,-.36],pole:[.8,-1,-.1],shaft:unit([-.1,-.5,1])}
    return figure(b,{...r,yaw:r.yaw+.10*up,lean:r.lean-.05*up,look:[-.08*up,.10*nod-.07*flick,.07*up],
      hands:[port,lift(star,lift(peak,away,flick),up,.9)],open:up})
  }
  if(id==='pirata'){
    // A hand to the brim of the tricorn, then the flourish and bow of somebody
    // who has rehearsed it in front of a mirror.
    const up=hold(t,.15,.65,3,3.7),bow=hold(t,1.05,1.6,2.3,2.95)
    const brim:Hand={at:[.15+r.hip[0],eyes+.03,-.19],pole:[.6,-1.35,-.45],shaft:unit([.3,-.35,1])}
    const sweep:Hand={at:[side+.20,top-.34,-.30],pole:[.8,-1,-.1],shaft:unit([-.3,.25,-1])}
    return figure(b,{...r,yaw:r.yaw+.08*up,lean:r.lean+.20*bow,look:[-.06*up,.16*bow-.03*up,.05*up],
      hands:[port,lift(star,lift(brim,sweep,bow),up,.9)],open:up})
  }
  if(id==='infiesta'){
    // The wide wave of somebody hailing a boat from the end of the pontoon.
    const up=hold(t,.1,.7,2.5,3.2),swing=sin((t-.5)*8.2)*up
    return figure(b,{...r,hip:plus(r.hip,[-.02*up,0,0]),roll:r.roll+.03*up+.012*swing,look:[-.02*swing,-.04*up,.05*up],
      hands:[port,lift(star,wave(.42,.86,.10+.36*swing),up)],open:up})
  }
  if(id==='gabi'){
    // Points at the player, then the thumb goes up.
    const up=hold(t,.15,.55,2.6,3.15),pop=up*exp(-Math.max(0,t-.62)*5)*sin(Math.max(0,t-.62)*17)
    const thumb:Hand={at:[side-.07+r.hip[0],top-.13+.05*pop,-b.arm*.80-.03*pop],pole:[.8,-1,.25],shaft:unit([-.12,1,.16])}
    const belt:Hand={at:[-side-.055,b.hip+.075,-.055],pole:[-1,.05,.5],shaft:unit([.55,-.1,-1])}
    const nod=.10*hold(t,.7,.9,1,1.25)
    return figure(b,{...r,yaw:r.yaw+.15*up,lean:r.lean+.05*up,look:[-.13*up,nod-.03*up,.09*up],
      hands:[still(belt,up),lift(star,thumb,up)],open:up})
  }
  // Grumete Patoso: a shy little wave, a shrug and a smile with the head.
  const up=hold(t,.15,.7,2.1,2.7),swing=sin((t-.6)*9.5)*up,shy=hold(t,2.3,2.75,3.2,3.75)
  return figure(b,{...r,hip:plus(r.hip,[.02*shy,0,0]),roll:r.roll-.02*up,yaw:r.yaw-.05*shy,
    look:[.05*swing*.3-.10*shy,-.02*up+.14*shy,.07*up-.09*shy],
    hands:[port,lift(star,wave(.76,.52,.06+.27*swing),up)],open:up})
}
