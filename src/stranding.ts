import {sandy,underKeel} from './samil-bank.ts'
import type {BoatId} from './fleet.ts'
import type {State} from './sim.ts'

// What a hull does once she is on the bottom. A keel stops dead at the foot
// while eleven metres of rig want to go on: she dips the bow, ploughs a
// little, slews round and ends leaning on the keel. A beach boat just slides
// up the sand. Rounded game figures, not a damage model.
export type Aground={
  /** Seconds since the touch, and since she floated again. */
  time:number,freed?:number,
  closing:number,sand:boolean,
  /** Way still on her along the heading, and slew in degrees a second. */
  slide:number,slew:number,
  /** Pose over the still water: radians, and metres the bottom holds her up. */
  pitch:number,roll:number,rise:number,vp:number,vr:number,
  lean:number
}
type Nature={keep:number,brake:number,slew:number,dip:number,most:number,beat:number,lean:number}
const nature:Record<BoatId,Nature>={
  j80:{keep:.5,brake:2.6,slew:4.4,dip:.066,most:.19,beat:1.05,lean:11},
  oceanis:{keep:.55,brake:2.1,slew:3,dip:.055,most:.16,beat:1.35,lean:8},
  ilca:{keep:.75,brake:1.5,slew:3,dip:.02,most:.06,beat:.7,lean:5},
  cat16:{keep:.85,brake:1.4,slew:1.5,dip:.014,most:.05,beat:.65,lean:0}
}
export const lightweight=(id:BoatId)=>id==='ilca'||id==='cat16'
const radians=Math.PI/180

/** `ahead` and `abeam`: way on her when she touched. `soft`: her foils met the bottom, not dry land. */
export function strand(s:State,hit:{closing:number,x:number,z:number,soft:boolean},ahead:number,abeam:number){
  const own=nature[s.boat],{closing}=hit,sand=sandy(hit.x,hit.z)
  const blow=Math.min(own.most,own.dip*closing)*(sand?1:1.2),beat=2*Math.PI/own.beat
  const side=Math.sign(s.heel||abeam)||1
  const way=hit.soft&&closing>.05?ahead*own.keep*(sand?1:.3):0
  s.aground={time:0,closing,sand,slide:way,slew:hit.soft?side*own.slew*Math.min(4,closing):0,
    pitch:0,roll:0,rise:0,vp:-Math.sign(ahead||1)*blow*beat*1.3,vr:side*blow*beat*.55,lean:side*own.lean}
}

export function settle(s:State,dt:number,level:number){
  const a=s.aground
  if(!a||dt<=0)return
  const own=nature[s.boat],beat=2*Math.PI/own.beat
  a.time+=dt
  if(a.freed!==undefined){
    a.freed+=dt
    if(a.freed>1.6)s.aground=undefined
    return
  }
  if(a.slide||a.slew){
    const h=s.heading*radians
    s.x+=Math.sin(h)*a.slide*dt
    s.z-=Math.cos(h)*a.slide*dt
    s.heading=(s.heading+a.slew*dt+360)%360
    a.slide=Math.sign(a.slide)*Math.max(0,Math.abs(a.slide)-own.brake*(a.sand?1:3)*dt)
    a.slew=Math.abs(a.slew)<.05?0:a.slew*Math.exp(-dt/.55)
  }
  const gap=underKeel(s,level),over=Math.max(0,-gap)
  // As the tide leaves her, a keel boat lies further over.
  const rest=a.lean*(1+Math.min(1.4,over*2.5))*radians
  a.rise+=(Math.min(1.3,over)-a.rise)*(1-Math.exp(-dt/.3))
  const nose=lightweight(s.boat)&&a.sand?.022:0
  a.vp+=(beat*beat*(nose-a.pitch)-2*.2*beat*a.vp)*dt
  a.vr+=(beat*beat*.3*(rest-a.roll)-2*.3*beat*a.vr)*dt
  a.pitch+=a.vp*dt
  a.roll+=a.vr*dt
}
/** Share of the pose that the bottom decides: all of it, fading as she floats. */
export function hold(a?:Aground){
  if(!a)return 0
  const on=1-Math.exp(-a.time/.16)
  if(a.freed===undefined)return on
  const f=Math.max(0,1-a.freed/1.6)
  return on*f*f*(3-2*f)
}
/** Shake of the camera, metres, in the first second of a hard touch. */
export function jolt(a?:Aground){
  if(!a||a.time>1.1||a.closing<.5)return 0
  return Math.min(.16,.045*a.closing)*Math.exp(-a.time/.24)*Math.sin(38*a.time)
}
