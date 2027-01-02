import {advanceRescue,catRisk,overpowered,tumble,type Capsize} from './capsize.ts'
import {boardKick,rudderLift,underKeel} from './samil-bank.ts'
import {settle,type Aground} from './stranding.ts'
import {fleet,type BoatId} from './fleet.ts'
import {j80Boom} from './j80-shrouds.ts'
import {catStop,rollCat,spill,type Trapeze,type CatCrew} from './trapeze.ts'
import {drawing,polarSpeed} from './polar.ts'
import {handleKite,kiteGain,stowed} from './kite-trim.ts'
import {jibWork,type Deck} from './deck-work.ts'
import {holdLines,type Berth} from './berth.ts'
import {rideAnchor,type Anchor} from './anchor.ts'
import {engineGain,motored,propeller,screwTurn,together,turnShaft,windDrift,type Engine} from './engine.ts'
import type {Fault} from './faults.ts'
import type {Overboard} from './overboard.ts'
import {area,excess,hoisted,reefs,workRig} from './reef.ts'
import {windSea} from './wind-sea.ts'
import {drive as motor,type Launch} from './launch.ts'
import {ballasted,changeWheel,crossCockpit,crossDinghy,heelDrag,hikeGoal,type Hiker,type Weight} from './hiking.ts'

// x east, z south, metres, seconds. Compass angles clockwise, wind FROM.
export const rad = Math.PI/180, knot = 1852/3600
export const wrap = (a:number) => (a%360+360)%360
export const signed = (a:number) => wrap(a+180)-180
export const start = (boat:BoatId='j80') => ({
  trapeze:'auto' as Trapeze,wire:0,crewSide:0,settle:1,crew:undefined as CatCrew|undefined,rollRate:0,hiker:undefined as Hiker|undefined,post:undefined as number|undefined,afoot:undefined as 1|-1|undefined,weight:'auto' as Weight,hike:0,kite:stowed(),rig:hoisted(),engine:undefined as Engine|undefined,berth:undefined as Berth|undefined,anchor:undefined as Anchor|undefined,overboard:undefined as Overboard|undefined,fault:undefined as Fault|undefined,bilge:0,strain:0,mending:0,deck:undefined as Deck|undefined,
  launch:undefined as Launch|undefined,boat,grounded:false,aground:undefined as Aground|undefined,risk:0,capsize:undefined as Capsize|undefined,board:1,
  // Part of the daggerboard's travel that the bottom is holding up.
  kicked:0,leeway:0,x:0,z:0,heading:285,speed:2.25,yaw:0,heel:0,boom:-33,time:0,chop:1,chopFrom:15,rippleX:0,rippleZ:0,
  // Signed surge, transient sway, backed sail, and a damped response to contact.
  sway:0,aback:0,jibBack:0,damage:0,pitchHit:0,rollHit:0
})
export type State = ReturnType<typeof start>
export type Input = {wind:number,from:number,tiller:number,sheet:number,
  /** Where the tidal stream goes to and its speed. Only a boat at anchor feels it. */
  stream?:{to:number,speed:number}}
export const defaults = ():Input => ({wind:12,from:15,tiller:0,sheet:33})
export function apparent(s:State,c:Input){
  const angle = signed(c.from-s.heading)*rad
  const drift=s.leeway*rad
  const forward = c.wind*knot*Math.cos(angle)+s.speed*Math.cos(drift)
  const side = c.wind*knot*Math.sin(angle)+s.speed*Math.sin(drift)+s.sway
  const speed=Math.hypot(forward,side)
  // At cancellation atan2 can report a spurious side from sin(±π).
  if(speed<1e-6)return {angle:0,speed:0}
  return {angle:Math.atan2(side,forward)/rad,speed}
}
const ease = (a:number,b:number,dt:number,tau:number)=>a+(b-a)*(1-Math.exp(-dt/tau))
// Envelope shared by the trim polar and the relative sheet load.
// With the boom freely following the wind there is no drive.
function sailContact(s:State,c:Input,awa:number,sheet=c.sheet){
  // The boom hits its stop before the leech does. Extra sheet allows
  // twist and spilling wind on a tight reach even with the spar blocked.
  const incidence=Math.max(0,awa-c.sheet)
  // A degree or two of stretch in the sheet does not unload the sail.
  const taut=Math.max(0,1-Math.max(0,Math.abs(Math.abs(s.boom)-sheet)-1.5)/6)
  return {incidence,taut}
}

// Speed along the sailing track is signed. A stern-first drift reverses
// the rudder. A separate lateral velocity dissipates after a side impact.
export function waterSpeed(s:State){
  return s.sway===0?Math.abs(s.speed):Math.hypot(s.speed*Math.cos(s.leeway*rad),s.speed*Math.sin(s.leeway*rad)+s.sway)
}
export function inIrons(s:State,c:Input){
  return c.wind>0&&s.speed<.6&&Math.abs(signed(c.from-s.heading))<38
}

// One short crew action. The headsail is held aback, or the ILCA boom
// pushed out by hand. The sign is the desired direction of the bow.
export function backSail(s:State,c:Input,side?:number){
  if(!inIrons(s,c))return false
  const angle=signed(c.from-s.heading)
  const sign=side||(Math.abs(c.tiller)>.18?c.tiller:-angle) || s.yaw || 1
  s.aback=Math.sign(sign)*15
  return true
}

// Aground, the crew lets the sheets run: the boom weathercocks and she comes
// upright. Otherwise she would turn with the sails set as they were.
function flog(s:State,c:Input,dt:number){
  const {angle}=apparent(s,c),stop=s.boat==='j80'?j80Boom(88):s.boat==='cat16'?catStop:fleet[s.boat].boomStop
  const lastBoom=s.boom
  const free=-Math.sign(angle)*Math.min(stop,Math.abs(angle))
  if(c.wind)s.boom=ease(s.boom,free,dt,.8)
  if(s.boat==='ilca')s.hiker=crossDinghy(s.hiker,lastBoom,s.boom,dt,c.wind?free:undefined)
  s.heel=ease(s.heel,0,dt,1.4)
}

export function step(s:State,c:Input,dt:number,level=0){
  if(s.capsize){
    advanceRescue(s,dt)
    evolveSea(s,c,dt)
    return
  }
  if(s.launch){
    motor(s,s.launch,dt)
    evolveSea(s,c,dt)
    return
  }
  settle(s,dt,level)
  if(s.boat==='ilca'){
    // The sand lifts the board and in deeper water it drops back by itself.
    const wanted=Math.min(1,s.board+s.kicked)
    s.kicked=boardKick(s,wanted,level)
    s.board=wanted-s.kicked
  }
  if(s.grounded){
    // The keel is supported by shore. Time and the surrounding sea continue.
    if(s.aground)flog(s,c,dt)
    evolveSea(s,c,dt)
    return
  }
  const aw = apparent(s,c)
  const twa = Math.abs(signed(c.from-s.heading))
  const awa = Math.abs(aw.angle)
  // Share of clean flow on the sails. The steady speed itself, for a boat
  // that is trimmed and settled on a course, comes from polar.ts.
  // Without way on, the flow stays detached until the bow falls off further.
  const bare=Math.max(0,Math.min(1,(.56-s.speed)/.42))
  const flow=Math.max(0,twa-12*bare*Math.max(0,Math.min(1,(60-twa)/12)))
  const drive = drawing(s.boat,flow)
  // The wind cannot drive a solid boom through the shrouds. Once the
  // leech rests on the rig the eased rope itself can still go slack.
  const sheet=s.boat==='j80'?j80Boom(c.sheet):s.boat==='cat16'?Math.min(catStop,c.sheet):c.sheet
  const {incidence,taut}=sailContact(s,c,awa,sheet)
  const fill = taut*Math.min(1,incidence/6)
  const model=fleet[s.boat]
  // Fully eased against the rig is the best that a run allows.
  const ideal=Math.min(awa*.48,model.boomStop)
  const trim = fill*Math.exp(-(((sheet-ideal)/31)**2))
  // Broad reach planing allowance for the dinghy in a fresh simulated breeze.
  const surf=s.boat==='ilca'?Math.min(.21,Math.max(0,(c.wind-13)*.023))*
    Math.max(0,1-((twa-116)/51)**2):0
  // Hand-worked jib sheets, only in the deck lesson.
  const work=s.deck&&s.boat==='j80'?jibWork(s.deck,aw.angle):undefined
  // Less sail acts like less wind, and lower down. Above its limit a keelboat
  // heels no further: the rest only drags.
  const canvas=reefs(s.boat)
  if(canvas)workRig(s.rig,aw.angle,c.wind,dt,s.fault==='halyard')
  const canvasArea=canvas?area(s.rig):1
  const over=canvas?excess(aw.speed**2*model.heel*canvasArea**1.5*drive*(.8*Math.max(0,Math.cos(aw.angle*rad))+.6*Math.abs(Math.sin(aw.angle*rad))),model.maxHeel):0
  const target = knot*(1-.3*over)*Math.min(model.cap,polarSpeed(s.boat,flow,c.wind*Math.sqrt(canvasArea))+c.wind*surf*drive)*trim*(work?.drive??1)
  // The spinnaker adds drive off the wind and only drags when it flogs.
  const kite=s.kite
  if(s.boat==='j80'&&(kite.up||kite.hoist))handleKite(kite,twa,aw.angle,aw.speed,dt)
  const spread=kite.hoist*(1-kite.fill)
  const pull=kite.fill*kiteGain(twa,c.wind)
  const top=model.cap+4*kite.fill
  const run=target*(1-.24*spread)+knot*polarSpeed(s.boat,flow,c.wind)*pull*(.35+.65*trim)
  // Synthetic coast-down and acceleration time constants, in seconds.
  // Daggerboard travel, 1 down. Raised, less wetted drag on a run,
  // less lateral grip and a shorter heeling couple. Illustrative only.
  const raised=s.boat==='ilca'?1-Math.min(1,Math.max(0,s.board)):0
  const lateral=Math.sin(aw.angle*rad)*drive*trim
  // Lift acts across the apparent wind, hence mostly sideways upwind.
  const keeled=s.boat==='j80'||s.boat==='oceanis'
  const force=keeled?Math.sign(aw.angle)*drive*trim*(.8*Math.max(0,Math.cos(aw.angle*rad))
    *Math.min(1,awa/18)+.6*Math.abs(Math.sin(aw.angle*rad))):lateral
  const drag=s.boat==='cat16'?.71+.29*spill(s.heel):1+raised*(.035-.38*lateral**2)
  // Windage on hull and spars creates sternway only once way is lost.
  // The heavier cruiser takes longer to start moving. These coefficients
  // are game estimates, not measured tacking data or a manoeuvring polar.
  const trapped=Math.max(0,Math.min(1,(39-twa)/11))
  const pressure=Math.min(1.6,c.wind/12)
  if(twa>=49||!c.wind)s.aback=0
  const backed=Math.sign(s.aback)*Math.min(1,Math.abs(s.aback)*2)||(work?.back??0)
  s.aback=Math.sign(s.aback)*Math.max(0,Math.abs(s.aback)-dt)
  if(s.jibBack||backed)s.jibBack=ease(s.jibBack,backed,dt,.31)
  if(Math.abs(s.jibBack)<.001)s.jibBack=0
  // The dinghy answers to its sailor. Heeled to leeward it drags and luffs,
  // hiked flat it runs free, and too much weight in a lull bears it away.
  const rest=-force*Math.min(model.maxHeel,aw.speed**2*model.heel*canvasArea**1.5)*(1-.32*raised)
  const press=kite.fill*Math.sin(Math.min(Math.PI,awa*rad))*Math.min(24,aw.speed**2*.26)
  let equilibrium=rest-Math.sign(aw.angle)*press,sag=0
  // Pressed too far over, the rudder lifts out and the bow luffs by itself.
  const broach=Math.max(0,Math.abs(equilibrium)-23)*kite.fill
  if(s.boat==='ilca'){
    const gain=dt*1.5,goal=hikeGoal(s.weight,rest)
    s.hike+=Math.max(-gain,Math.min(gain,goal-s.hike))
    if(s.weight!=='auto'){
      equilibrium=ballasted(rest,s.hiker?.side??0,s.hike)
      sag=(equilibrium-rest)*-Math.sign(aw.angle)
    }
  }
  const engine=motored(s.boat)?s.engine:undefined
  if(engine)turnShaft(engine,dt)
  const power=engine?.power??0
  const windage=bare*trapped*pressure*(s.boat==='ilca' ? .72 : .59)*(engine?.35*(1-Math.abs(power)):1)
  const sailed=Math.min(top*knot,run*(1-.08*c.tiller**2)*drag*(sag?heelDrag(equilibrium,rest):1))*(1-s.damage*.0025)*(1-s.bilge*.5)-windage
  const desired=power&&motored(s.boat)?together(sailed,propeller(s.boat,power)*(1-s.damage*.0025)):sailed
  // Signed leeway in degrees, positive to starboard. Through-water
  // speed remains the magnitude, heading is still the bow direction.
  if(s.boat==='ilca'){
    const pressure=Math.min(1.25,(aw.speed/(14*knot))**2)
    s.leeway=ease(s.leeway,-lateral*pressure*(3+17*raised**2),dt,.65)
  }else if(s.boat==='cat16'){
    s.leeway=ease(s.leeway,-lateral*Math.min(4.5,2.25*(aw.speed/(16*knot))**2),dt,.55)
  }else{
    // Keels need way on to grip. Close-hauled side force is highest, so
    // these hulls crab a few degrees upwind and hardly at all on a run.
    const grip=Math.min(1,Math.max(0,s.speed/1.2))*(.45+.55*Math.max(0,Math.cos(aw.angle*rad)))
    s.leeway=ease(s.leeway,-force*grip*Math.sqrt(canvasArea)*model.leeway*Math.min(1.3,aw.speed/(15*knot)),dt,.65)
  }
  // Hull drag grows with the square of speed, so way carries further as it
  // drops. This is what takes the bow through the wind with flogging sails.
  const carry=Math.min(2,Math.max(1,2.4/Math.max(.1,s.speed)))
  const tau=desired<s.speed?model.coast*carry:model.gain
  s.speed=ease(s.speed,desired,dt,power&&motored(s.boat)?Math.min(tau,engineGain(s.boat)):windage>0?tau/(1+1.2*bare):tau)
  // Simulated shallow-water resistance rises gradually before the
  // first keel touch. Do not infer a depth from the offshore sea mask.
  const gap=underKeel(s,level)
  if(gap<.38){
    const shallow=1-Math.max(0,gap)/.38
    const factor=1/(1+.235*shallow**2*Math.hypot(s.speed,s.sway)*dt)
    s.speed*=factor
    s.sway*=factor
  }
  const steering=s.boat==='ilca'||s.boat==='cat16'?Math.max(s.boat==='ilca'?.09:.3,Math.cos(rudderLift(s,level))**2):1
  const rudder=-c.tiller*steering*Math.max(-model.maxTurn,Math.min(model.maxTurn,s.speed*model.turn))*(1-s.damage*.002)*(s.fault==='rudder'?.3:1)
  // A stopped hull keeps paying off until the sails can fill again.
  const adrift=Math.max(0,Math.min(1,(56-twa)/11))
  const cant=-Math.sin(signed(c.from-s.heading)*rad)*bare*adrift*pressure
  const assisted=backed*pressure*(s.boat==='oceanis'?5.8:s.boat==='ilca'?10:7.2)
  const helm=broach*Math.sign(aw.angle)*.95+sag*Math.sign(aw.angle)*.17*Math.max(0,Math.min(1,s.speed/1.6))
  const adriftBy=engine&&motored(s.boat)?windDrift(s.boat,c.wind*(1-.7*canvasArea),signed(c.from-s.heading),s.speed):undefined
  const screw=engine&&motored(s.boat)?screwTurn(s.boat,power,s.speed,c.tiller):0
  s.yaw=ease(s.yaw,rudder+helm+cant*model.turn*.53*(engine?.2:1)+assisted+screw+(adriftBy?.turn??0),dt,model.yawTime)
  if(s.berth)holdLines(s,s.berth,dt)
  if(s.anchor)rideAnchor(s,c,dt)
  s.heading=wrap(s.heading+s.yaw*dt)
  let risk=s.boat==='ilca'?overpowered(s,c,aw.angle,aw.speed/knot,dt):0
  const lean=Math.abs(risk)*49>Math.abs(equilibrium)?risk*49:equilibrium
  if(s.boat==='cat16'){
    rollCat(s,lateral,aw.speed,dt)
    risk=catRisk(s,c,aw.angle,dt)
  }
  else s.heel=ease(s.heel,lean,dt,model.rollTime)
  if(Math.abs(risk)>=1){
    tumble(s)
    evolveSea(s,c,dt)
    return
  }
  const side = Math.abs(aw.angle)>178 ? Math.sign(s.boom) : -Math.sign(aw.angle)
  const angle=s.boat==='ilca'&&backed?-backed*33:side*Math.min(sheet,awa)
  const lastBoom=s.boom
  s.boom=ease(s.boat==='j80'?j80Boom(s.boom):s.boom,angle,dt,.5)
  if(s.boat==='ilca')s.hiker=crossDinghy(s.hiker,lastBoom,s.boom,dt,angle)
  if(s.boat==='oceanis')changeWheel(s,canvasArea,dt)
  if(s.boat==='j80')s.post=crossCockpit(s.post,s.boom,canvasArea,dt,1.25)
  const course=(s.heading+s.leeway)*rad
  s.x+=Math.sin(course)*s.speed*dt
  s.z-=Math.cos(course)*s.speed*dt
  if(adriftBy){
    s.x+=Math.cos(s.heading*rad)*adriftBy.across*dt
    s.z+=Math.sin(s.heading*rad)*adriftBy.across*dt
  }
  if(s.sway!==0){
    const h=s.heading*rad
    s.x+=Math.cos(h)*s.sway*dt
    s.z+=Math.sin(h)*s.sway*dt
    s.sway=Math.abs(s.sway)<.001?0:s.sway*Math.exp(-dt/.83)
  }
  if(s.pitchHit||s.rollHit){
    const decay=Math.exp(-dt/.32)
    s.pitchHit=Math.abs(s.pitchHit)<.0001?0:s.pitchHit*decay
    s.rollHit=Math.abs(s.rollHit)<.0001?0:s.rollHit*decay
  }
  evolveSea(s,c,dt)
}
function evolveSea(s:State,c:Input,dt:number){
  s.chop=ease(s.chop,c.wind/12,dt,12)
  // Keep the previous orientation during calms. Follow the shortest arc,
  // independently of display rate or the boat's heading.
  if(c.wind>0){
    const delta=signed(c.from-s.chopFrom)
    s.chopFrom=Math.abs(delta)<.001?wrap(c.from):wrap(s.chopFrom+ease(0,delta,dt,16))
  }
  // Transport the two optical layers at the fixed physics rate. Rotating
  // elapsed time by the latest wind angle would teleport the whole pattern.
  // This phase speed is illustrative and does not move the hull or current.
  const drift=dt*(.12+.34*Math.sqrt(Math.min(2.1,Math.max(0,s.chop))))
  const bearing=s.chopFrom*rad
  s.rippleX-=drift*Math.sin(bearing)
  s.rippleZ+=drift*Math.cos(bearing)
  s.time+=dt
}
// Relative sheet load, not a calibrated force. A slack line carries no load.
export function loadRatio(s:State,c:Input){
  const a=apparent(s,c)
  const {incidence,taut}=sailContact(s,c,Math.abs(a.angle))
  return Math.min(1,taut*Math.sin(incidence*rad)*(a.speed/(16*knot))**2)*(reefs(s.boat)?Math.sqrt(s.rig.main):1)
}

// Standalone reference used by the school and sea tests.
export const wave=windSea(defaults().from)
