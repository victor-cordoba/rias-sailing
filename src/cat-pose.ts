import type {State} from './sim.ts'
import {crewFrames} from './skipper.ts'
import {extension} from './trapeze.ts'
import {meshY,fabric} from './cat-lines.ts'
import {steerHand} from './steer-hand.ts'
import {gaze} from './crew-gaze.ts'
import {bar,strapX,tack,type Point as V} from './cat-rig.ts'

const {turn,at,link,hinge,mix,plus}=crewFrames
const {sin,abs}=Math
const unit=(x:number)=>Math.min(1,Math.max(0,x))

// Helm aft with bent knees, forward crew flatter and further out. Place
// both feet first, then articulate the joints to reach the rail and lines.
// A tack unstows the feet at different times. All distances are local metres.
export function catPose(s:State,helm:number,steering:boolean){
  const out=extension(s,steering)
  // Idle, the helm keeps to starboard and the crew balances to port.
  const band=s.crewSide+(1-abs(s.crewSide))*(s.settle*s.settle*(3-2*s.settle))*(steering?.96:-.96)
  const motion=sin(s.time*2.12+(steering?0:1.86))
  const centre=1-abs(band)
  // A gybe can sweep the spar over a sailor *before* the wind
  // has settled. Crouch early, according to its cross-track clearance.
  const angle=s.boom*Math.PI/180
  const shadow=abs(band*.831*Math.cos(angle)-((steering?1.123:.243)-tack[2])*sin(angle))
  const duck=unit(((steering?.814:.759)-shadow)/.315)
  const crawl=Math.max(unit(1.62*centre**1.24),duck*duck*(3-2*duck))
  const side=band+centre*(steering?.28:-.22)
  const high=steering?.34:.218
  const z=(steering?1.123:.243)+(steering?.166:.096)*crawl+.037*out*motion
  const rise=.107+(out*high+.035*sin(Math.PI*out))*(1-crawl)+.228*crawl**2.53
  const seat:V=[side*(.831-.102*crawl**2+out*(steering?.936:1.055)),meshY+rise,z]
  const yaw=side*(.958+.43*out)
  // Pushing the bar away takes the shoulders inboard with the arm, and
  // pulling it in sits the helm up. Nobody else moves with the rudders.
  const base=bar(helm),straight=bar(0)
  const push=steering?-side*base[0]*(1-crawl):0
  const still=.11+1.585*crawl-.17*crawl**9-out*(1-crawl)*(steering?.89:1.135)+.015*motion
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
    .05+.356*crawl-.142*out+.028*motion+(1-crawl)*.5*look.pitch,lean+.0075*s.heel)
  const frames=[body,head]
  const hook=at(body,0,.115,-.2)
  let grip:V=[0,0,0],sheet:V=[0,0,0]
  for(const k of [-1,1]){
    const hip=at(body,k*.102,0,0)
    const spread=steering?.201:.245
    // Bring the knees forward and slide the ankles aft under the spar.
    // Feet and hands share the trampoline arch, sag and lacing clearance.
    const start=mix([side*.26+k*.135,0,z-.311-.119*k*side],at(flat,k*.183,0,.008),crawl)
    start[1]=fabric(start[0],start[2])+.092+.072*crawl
    // Boots are nearly in line with the rail while hanging from the wire.
    const rail:V=[side*strapX,meshY+.111,z-spread*k*side]
    const foot=mix(start,rail,Math.sqrt(out)*(1-crawl))
    const bend=mix([-.23*side+.29*k,1,-.36+.16*k],at(direction,.62*k,-.458,-1),crawl)
    const knee=hinge(hip,foot,bend,.442,.43)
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
    const brace=at(flat,k*(aft?.31:.23),0,aft?-.66:-.86)
    brace[1]=fabric(brace[0],brace[2])+(aft?.194:.115)
    const target=mix(working,brace,crawl)
    target[1]=Math.max(target[1],fabric(target[0],target[2])+.109)
    const reachTo=Math.hypot(target[0]-shoulder[0],target[1]-shoulder[1],target[2]-shoulder[2])
    const hand=mix(shoulder,target,unit(.636/reachTo))
    if(aft)grip=hand
    else sheet=hand
    const arm=mix([k*(aft?.45:.73),-.99+.13*out,steering?.48:.36],at(direction,k,.16,.24),crawl)
    const elbow=hinge(shoulder,hand,arm,.316,.327)
    frames.push(link(shoulder,elbow),link(elbow,hand),turn(hand,yaw),link(hip,knee),
      link(knee,foot),turn(foot,yaw*(.85-.042*out)+k*(.115+.093*out+2.793*crawl),.26*crawl))
  }
  const tail=plus(seat,[0,-.074,.212])
  frames.push(link(base,grip),link(tail,seat),turn(tail,yaw),turn([-.62,meshY+.015,1.273]))
  // The hand on the bar closes round it, however the bar points.
  const shafts:(V|undefined)[]=[undefined,undefined]
  if(steering&&crawl<.5)shafts[side>0?0:1]=frames[14].y
  return {frames,hook,grip,sheet,out,base,head,shafts}
}
