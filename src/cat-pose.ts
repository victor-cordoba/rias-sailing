import type {State} from './sim.ts'
import {crewFrames} from './skipper.ts'
import {extension,boomShadow,station} from './trapeze.ts'
import {meshY,fabric} from './cat-lines.ts'
import {steerHand} from './steer-hand.ts'
import {gaze} from './crew-gaze.ts'
import {bar,strapX,type Point as V} from './cat-rig.ts'

const {turn,at,link,hinge,mix,plus}=crewFrames
const {sin,abs}=Math
const unit=(x:number)=>Math.min(1,Math.max(0,x))

// Helm aft with bent knees, forward crew flatter and further out. Place
// both feet first, then articulate the joints to reach the rail and lines.
// A tack unstows the feet at different times. All distances are local metres.
export function catPose(s:State,helm:number,steering:boolean){
  // Idle, the helm keeps to starboard and the crew balances to port. Under
  // way each crosses in their own time, behind the weight that the hull feels.
  const own=s.crew&&(steering?s.crew.helm:s.crew.mate)
  const band=own??s.crewSide+(1-abs(s.crewSide))*(s.settle*s.settle*(3-2*s.settle))*(steering?.96:-.96)
  // Nobody hangs from the wire before reaching the rail.
  const out=extension(s,steering)*unit((abs(band)-.8)/.15)
  const motion=sin(s.time*2.12+(steering?0:1.86))
  const centre=1-abs(band)
  // A gybe can sweep the spar over a sailor *before* the wind
  // has settled. Crouch early, according to its cross-track clearance.
  const duck=unit(((steering?.814:.759)-boomShadow(band,steering,s.boom))/.315)
  // Off the hull they kneel and shuffle across. Only with the boom
  // overhead do they go down on all fours, and they come up behind it.
  // The crew crosses just behind the mast, where the gooseneck is always
  // overhead: there is no way past it but under it.
  const neck=steering?0:unit((.6-abs(band))/.25)
  const low=Math.max(duck*duck*(3-2*duck),neck*neck*(3-2*neck),s.crew?(steering?s.crew.helmLow:s.crew.mateLow):0)
  const crawl=Math.max(unit(1.62*centre**1.24),low)
  const side=band+centre*(steering?.28:-.22)
  const high=steering?.34:.218
  const z=station(steering)+(steering?.166:.096)*crawl+.037*out*motion
  const rise=.107+(out*high+.035*sin(Math.PI*out))*(1-crawl)+(.3-.072*low)*crawl**2.53
  const seat:V=[side*(.831-.102*crawl**2+out*(steering?.936:1.055)),meshY+rise,z]
  const yaw=side*(.958+.43*out)
  // Pushing the bar away takes the shoulders inboard with the arm, and
  // pulling it in sits the helm up. Nobody else moves with the rudders.
  const base=bar(helm),straight=bar(0)
  const push=steering?-side*base[0]*(1-crawl):0
  const still=.11+.8*crawl+.785*low-.17*(crawl*low)**9-out*(1-crawl)*(steering?.89:1.135)+.015*motion
  const pitch=still+.52*push
  const lean=.07*band+.014*motion
  const body=turn(seat,yaw+.3*side*push,pitch,lean),idle=turn(seat,yaw,still,lean)
  const flat=turn(seat,yaw),direction=turn([0,0,0],yaw)
  // Flex at the base of the neck while hiking. Keep the chin clear
  // of the buoyancy aid and the eyes looking forward along the hull.
  const tilt=out*(steering?.65:1)
  // Each of the two looks at one thing at a time, and not at the same one.
  const look=gaze(s.time,steering?0:1)
  const head=turn(at(body,0,.547+.024*tilt,-.054*tilt),side*(.46+.09*out)+(1-crawl)*side*.5*look.yaw,
    .05+.12*crawl+.236*low-.142*out+.028*motion+(1-crawl)*.5*look.pitch,lean+.0075*s.heel)
  const frames=[body,head]
  const hook=at(body,0,.115,-.2)
  let grip:V=[0,0,0],sheet:V=[0,0,0]
  // One knee and the opposite hand stay planted while the others move on.
  const gait=(k:number)=>2*Math.PI*seat[0]/.36+(k>0?0:Math.PI)
  const slip=(k:number)=>-.36/(2*Math.PI)*sin(gait(k))*crawl
  for(const k of [-1,1]){
    const hip=at(body,k*.102,0,0)
    const spread=steering?.201:.245
    // Kneeling, the knee rests on the net ahead of the hip and the shin
    // lies behind it, toes down. Feet and hands share the trampoline
    // arch, sag and lacing clearance.
    const ahead=Math.sqrt(Math.max(.01,.442**2-(hip[1]-fabric(hip[0],hip[2])-.085)**2))
    const rest:V=plus(plus(hip,flat.z,-ahead),flat.x,k*.05)
    rest[0]+=slip(k)
    rest[1]=fabric(rest[0],rest[2])+.085+.02*(1-Math.cos(gait(k)))
    const toes:V=plus(plus(rest,flat.z,.42),flat.x,k*.03)
    toes[1]=fabric(toes[0],toes[2])+.1
    const start=mix([side*.26+k*.135,0,z-.311-.119*k*side],toes,crawl)
    if(crawl<1)start[1]=mix([0,fabric(start[0],start[2])+.092,0],toes,crawl)[1]
    // Boots are nearly in line with the rail while hanging from the wire.
    const rail:V=[side*strapX,meshY+.111,z-spread*k*side]
    const foot=mix(start,rail,Math.sqrt(out)*(1-crawl))
    const middle=mix(hip,foot,.5)
    const bend=mix([-.23*side+.29*k,1,-.36+.16*k],[rest[0]-middle[0],rest[1]-middle[1],rest[2]-middle[2]],crawl)
    const knee=hinge(hip,foot,bend,.442,.43)
    knee[1]=Math.max(knee[1],fabric(knee[0],knee[2])+.075)
    const shoulder=at(body,k*.194,.47,0)
    const aft=side?k*side<0:k<0
    const reach=steering?.032*motion:(.022+.049*out)*motion
    // The helm carries the extension aft. The crew gathers the free
    // part of the sheet close to the vest, with the working arm forward.
    // Sitting, both fists stay above the drawn-up knees.
    const lift=(steering?.1:.28)*(1-out)
    const working=steering&&aft?steerHand(at(idle,k*.284,.164+reach,-.375),base,straight,shoulder,at(body,0,.25,0)):
      !steering&&aft?at(body,k*.056,.237+.45*lift,-.258):
        at(body,k*(steering?.088:.181-.06*(1-out)),(steering?.216:.101)+lift+reach,-.402-(steering?.08:.026)*out)
    // Kneeling, the forward hand finds the net. Flat, both of them do.
    const brace=at(flat,k*(aft?.31:.23),0,(aft?-.66:-.86)+.3*(1-low))
    brace[0]+=slip(-k)
    brace[1]=fabric(brace[0],brace[2])+(aft?.194:.115)
    const target=mix(working,brace,aft?low:Math.max(low,.8*crawl))
    target[1]=Math.max(target[1],fabric(target[0],target[2])+.109)
    const reachTo=Math.hypot(target[0]-shoulder[0],target[1]-shoulder[1],target[2]-shoulder[2])
    const hand=mix(shoulder,target,unit(.636/reachTo))
    if(aft)grip=hand
    else sheet=hand
    const arm=mix([k*(aft?.45:.73),-.99+.13*out,steering?.48:.36],at(direction,k,.16,.24),aft?low:crawl)
    const elbow=hinge(shoulder,hand,arm,.316,.327)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,yaw),link(hip,knee),
      link(knee,foot),turn(foot,yaw*(.85-.042*out)+k*(.115+.093*out+2.793*crawl),.26*crawl))
  }
  const tail=plus(seat,[0,-.074,.212])
  frames.push(link(base,grip),link(tail,seat),turn(tail,yaw),turn([-.62,meshY+.015,1.273]))
  // The hand on the bar closes round it, however the bar points.
  const shafts:(V|undefined)[]=[undefined,undefined]
  if(steering&&low<.5)shafts[side>0?0:1]=frames[14].y
  return {frames,hook,grip,sheet,out,base,head,shafts}
}
