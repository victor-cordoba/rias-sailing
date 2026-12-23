import {at,hinge,length,link,minus,mix,plus,smooth,turn,unit,type Frame,type V} from './crew-frames.ts'

// The crew on their feet, for the line-up on the pontoon. Metres from the
// spot between the heels, with the same axes as on board: right, up, aft.
// Every pose is a function of two clocks, so a pause or a test can hold it.
export type Build={hip:number,shoulder:V,arm:number,head:number,ankle:number,thigh:number,shin:number}
type Joints=Record<string,V>
const {sin,cos,exp}=Math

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
    const knee=hinge(root,ankle,[k*.12+sin(yaw)*-1,0,-1],b.thigh,b.shin)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,yaw),link(root,knee),
      link(knee,ankle),turn(ankle,toes[i]+yaw*.4))
  }
  return {frames,shafts:s.hands.map(h=>h.shaft),open:s.open??0}
}

// Rises between a and b, holds, and falls between c and d.
const hold=(t:number,a:number,b:number,c:number,d:number)=>smooth(a,b,t)*(1-smooth(c,d,t))
const blend=(a:Hand,b:Hand,t:number):Hand=>({at:mix(a.at,b.at,t),pole:mix(a.pole,b.pole,t),
  shaft:unit(mix(a.shaft!,b.shaft!,t))})

// Breathing and the slow shift of weight that nobody can switch off.
function rest(b:Build,clock:number,seed:number){
  const breath=sin(clock*1.55+seed),drift=sin(clock*.47+seed*2),glance=sin(clock*.31+seed)
  const hip:V=[.022*drift,-.006-.003*breath,0]
  const top=b.hip+b.shoulder[1]
  const hand=(k:number):Hand=>({
    at:[k*(b.shoulder[0]+.085)+hip[0],top-b.arm*.965+.004*breath,-.075+.012*sin(clock*.8+k+seed)],
    pole:[k*.55,-.1,1],shaft:unit([k*-.22,.12,-1])})
  return {hip,breath,drift,yaw:.05*drift,lean:.035+.008*breath,roll:-.018*drift,
    look:[.10*glance,.02*breath,0] as V,hands:[hand(-1),hand(1)] as [Hand,Hand],top}
}

export type Role='nemo'|'gabi'|'infiesta'|'patoso'|'capitan'
export const greetTime:Record<Role,number>={nemo:3.1,gabi:3.3,infiesta:3.4,patoso:5.2,capitan:3.5}

export function greeting(id:Role,b:Build,t:number,clock:number):Pose{
  const seed={nemo:0,gabi:2,infiesta:4,patoso:5.5,capitan:7}[id],r=rest(b,clock,seed)
  const side=b.shoulder[0],top=r.top,eyes=b.hip+b.head+.08
  const [port,star]=r.hands
  if(id==='nemo'){
    // A crisp naval salute: heels together, chest out, a nod at the end.
    const up=hold(t,.15,.55,2.05,2.5),nod=hold(t,2.2,2.45,2.6,3)
    const brim:Hand={at:[.105+r.hip[0],eyes+.055,-.15],pole:[1,-.32,.12],shaft:unit([.25,-.3,1])}
    const stiff:Hand={at:[-side-.05,top-b.arm*.985,.0],pole:[-.4,0,1],shaft:unit([.1,0,-1])}
    return figure(b,{...r,roll:r.roll*(1-up),yaw:r.yaw*(1-up),lean:r.lean-.05*up,look:[r.look[0]*(1-up),.02-.05*up+.26*nod,0],
      hands:[blend(port,stiff,up),blend(star,brim,up)],open:up,
      feet:[[-.125+.045*up,0,-.045*(1-up)],[.125-.045*up,0,.045*(1-up)]]})
  }
  if(id==='capitan'){
    // An old hand: fist on the hip, fingers to the peak, and a flick away.
    const up=hold(t,.15,.65,2.5,3.2),flick=hold(t,1.35,1.6,1.95,2.6),nod=hold(t,.75,1,1.05,1.4)
    const peak:Hand={at:[.12+r.hip[0],eyes+.045,-.19],pole:[1,-.42,.15],shaft:unit([.3,-.35,1])}
    const away:Hand={at:[side+.16,eyes+.10,-.36],pole:[1,-.7,.3],shaft:unit([-.35,-1,.35])}
    const belt:Hand={at:[-side-.075,b.hip+.10,-.03],pole:[-1,.05,.5],shaft:unit([.55,-.1,-1])}
    return figure(b,{...r,yaw:r.yaw+.10*up,lean:r.lean-.05*up,look:[-.08*up,.10*nod-.07*flick,.07*up],
      hands:[blend(port,belt,up),blend(star,blend(peak,away,flick),up)],open:up})
  }
  if(id==='infiesta'){
    // The big wave of somebody hailing a boat from the end of the pontoon.
    const up=hold(t,.1,.6,2.6,3.2),swing=sin((t-.5)*9.2)*up
    const hail:Hand={at:[side+.17+.17*swing+r.hip[0],top+b.arm*(.84-.05*Math.abs(swing)),-.13],pole:[1,-.2,.5],
      shaft:unit([-1,.34*swing,-.12])}
    return figure(b,{...r,hip:plus(r.hip,[-.035*up,0,0]),roll:r.roll+.055*up+.018*swing,look:[-.02*swing,-.07*up,.05*up],
      hands:[port,blend(star,hail,up)],open:up})
  }
  if(id==='gabi'){
    // Points at the player, then the thumb goes up.
    const up=hold(t,.15,.55,2.6,3.15),pop=up*exp(-Math.max(0,t-.62)*5)*sin(Math.max(0,t-.62)*17)
    const thumb:Hand={at:[side-.07+r.hip[0],top-.13+.05*pop,-b.arm*.80-.03*pop],pole:[.8,-1,.25],shaft:unit([-.12,1,.16])}
    const belt:Hand={at:[-side-.055,b.hip+.075,-.055],pole:[-1,.05,.5],shaft:unit([.55,-.1,-1])}
    const nod=.10*hold(t,.7,.9,1,1.25)
    return figure(b,{...r,yaw:r.yaw+.15*up,lean:r.lean+.05*up,look:[-.13*up,nod-.03*up,.09*up],
      hands:[blend(port,belt,up),blend(star,thumb,up)],open:up})
  }
  // Grumete Patoso waves so hard that he goes over his own feet. Arms go
  // round like mills, one foot comes off the planks and he saves it.
  const wave=hold(t,.1,.45,1.35,1.75),swing=sin((t-.4)*13)*wave
  const trip=hold(t,1.35,1.85,2.45,3.15),reel=trip*sin((t-1.35)*8.2),sheepish=hold(t,3.05,3.5,4.45,5)
  const mill=(k:number,phase:number):Hand=>{
    const a=(t-1.35)*10.5*k+phase
    return {at:[k*(side+b.arm*.55)+.12*reel,top+.10+b.arm*.42*sin(a),-.05+b.arm*.4*cos(a)],pole:[k,-.4,.4],
      shaft:unit([-k*.3,.4,-1])}
  }
  const hail:Hand={at:[side+.16+.21*swing,top+b.arm*.72,-.2],pole:[1,-.3,.4],shaft:unit([-1,.4*swing,-.1])}
  const nape:Hand={at:[.085,eyes+.035,.10],pole:[1,.15,-.25],shaft:unit([-.5,-1,.1])}
  const lost=[1.35,3.15].every((x,i)=>i?t<x:t>x)?trip:0
  const hands:[Hand,Hand]=[blend(port,mill(-1,.4),lost),
    blend(blend(blend(star,hail,wave),mill(1,1.9),lost),nape,sheepish)]
  return figure(b,{...r,hip:plus(r.hip,[-.10*trip-.03*reel,-.045*trip,-.05*trip*sin((t-1.35)*4)]),
    roll:r.roll+.05*swing*wave-.20*trip-.10*reel,lean:r.lean+.16*trip*sin((t-1.35)*6)+.06*sheepish,
    yaw:r.yaw+.10*reel,look:[-.10*trip-.22*sheepish,.10*trip+.17*sheepish,.12*reel+.08*sheepish],
    hands,open:Math.max(wave,lost,sheepish),
    feet:[[-.125-.05*trip,0,-.045],[.125+.20*trip,.23*trip,.045-.12*trip*sin((t-1.35)*7)]]})
}

