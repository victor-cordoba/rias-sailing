import * as T from 'three/webgpu'
import {frontBeam,frontY,meshY} from './cat-lines.ts'
import {block} from './sheet-route.ts'
import {mastZ,type Point} from './cat-rig.ts'

// Jib sheet of the Cat 16, as on the Hobie 16: a car on a track of the front
// beam, a block that stands by its head on the car, a second block at the
// clew and the cam jaws just aft of the car. The sheet is made fast to the
// car, goes up and round the clew block, comes down under the block of the
// car and runs aft into the jaws. Dimensions in metres, estimated for play.
export const jibRope=.0044,carWheel=.0216,clewWheel=.017
export const carArm=.052,clewArm=.045,maxLean=.84
export const jibEye=(side:number):Point=>[side*.532,meshY+.114,frontBeam]
export const jibBecket=(side:number):Point=>[side*.572,meshY+.104,frontBeam]
export const jibJaws=(side:number):Point=>[side*.532,meshY+.112,frontBeam+.072]
/** Arc steps drawn round each wheel, points of each fall and of the whole run. */
export const carSteps=4,clewSteps=6,fallSteps=17,jibRun=15+2*fallSteps
/** Where the points of the car wheel start. The sheet leaves it at `carEnd`. */
export const carStart=2+2*fallSteps+clewSteps,carEnd=carStart+carSteps+1
/** Room that a sheet keeps from the axis of the mast when it goes round it. */
export const mastTurn=.066

// Plan view of a fall from the car to the clew. The sheet of the windward
// side goes round the front of the mast, never through it or behind it.
// Angles are measured at the mast from dead ahead, positive to starboard.
function round(a:T.Vector3,b:T.Vector3,centre:number,reach:number){
  const bearing=(p:T.Vector3)=>Math.atan2(p.x,centre-p.z)
  const tangent=(p:T.Vector3)=>{
    const g=bearing(p),d=Math.hypot(p.x,p.z-centre)
    return g-Math.sign(g)*Math.acos(Math.min(1,reach/d))
  }
  const ga=bearing(a),from=tangent(a),to=tangent(b)
  const wrapped=ga*bearing(b)<0&&Math.sign(ga)*(to-from)<0
  return {wrapped,from,to}
}

export function jibSheet(side:number){
  const car=block([0,0,0],carWheel+jibRope),top=block([0,0,0],clewWheel+jibRope)
  const eye=new T.Vector3(...jibEye(side)),becket=new T.Vector3(...jibBecket(side))
  const jaws=new T.Vector3(...jibJaws(side))
  const away=new T.Vector3().subVectors(jaws,eye).setY(0).normalize()
  // Upright and inboard directions of a block that can only rock sideways.
  const up=new T.Vector3(0,1,0),inboard=new T.Vector3().crossVectors(up,away).multiplyScalar(-side)
  const pull=new T.Vector3(),stand=new T.Vector3(),tilt=new T.Vector3(),hang=new T.Vector3()
  const from=new T.Vector3(),to=new T.Vector3(),aim=new T.Vector3()
  const points=Array.from({length:jibRun},()=>new T.Vector3())
  const first=1,second=2+fallSteps+clewSteps
  // A fall that meets the mast is drawn in three parts: up to the mast, round
  // it and on to the clew. The turn starts with no length, as a point of the
  // straight run, so the rope does not jump as the clew crosses.
  const lead=Math.floor((fallSteps-5)/2),turn=4
  /** Fall from `a`, by the car, to `b`, by the clew, written from either end. */
  function fall(start:number,a:T.Vector3,b:T.Vector3,reach:number,sag:number,reverse:boolean){
    const centre=mastZ(b.y),plan=round(a,b,centre,reach)
    const at=(g:number,p:T.Vector3)=>p.set(reach*Math.sin(g),0,centre-reach*Math.cos(g))
    at(plan.from,from)
    at(plan.to,to)
    if(!plan.wrapped)to.copy(from.copy(a))
    const before=Math.hypot(from.x-a.x,from.z-a.z),after=Math.hypot(b.x-to.x,b.z-to.z)
    const arc=plan.wrapped?Math.abs(plan.to-plan.from)*reach:0,whole=before+arc+after||1
    for(let i=0;i<fallSteps;i++){
      const p=points[start+(reverse?fallSteps-1-i:i)]
      let run:number
      if(!plan.wrapped){
        // A straight run, evenly divided.
        const u=(i+1)/(fallSteps+1)
        p.set(a.x+(b.x-a.x)*u,0,a.z+(b.z-a.z)*u)
        run=whole*u
      }else if(i<lead){
        const u=(i+1)/(lead+1)
        p.set(a.x+(from.x-a.x)*u,0,a.z+(from.z-a.z)*u)
        run=before*u
      }else if(i<=lead+turn){
        const u=(i-lead)/turn
        at(plan.from+(plan.to-plan.from)*u,p)
        run=before+arc*u
      }else{
        const u=(i-lead-turn)/(fallSteps-lead-turn)
        p.set(to.x+(b.x-to.x)*u,0,to.z+(b.z-to.z)*u)
        run=before+arc+after*u
      }
      const u=run/whole
      p.y=a.y+(b.y-a.y)*u-4*u*(1-u)*sag
      // A slack sheet lies on the beam, it does not sink into it. Lift it
      // gradually so that it leaves the beam without a corner.
      const over=1-T.MathUtils.smoothstep(Math.abs(p.z-frontBeam),.05,.24)
      const short=frontY(p.x)+.012-p.y
      p.y+=over*.5*(short+Math.hypot(short,.03))
    }
  }
  /** `load` runs from 0, sheet eased to windward, to 1, sheet drawing. */
  function update(clew:T.Vector3,load:number){
    const span=clew.distanceTo(eye),sag=.09*(1-load)*Math.min(1,span)
    // The loaded block lies along its sheet. The spring under it keeps it
    // on its feet when the sheet is slack, and it never lies flat. A sheet
    // that goes round the mast pulls towards the mast, not towards the clew.
    const spring=1.2-1.05*load
    const centre=mastZ(clew.y),plan=round(eye,clew,centre,mastTurn)
    if(plan.wrapped)aim.set(mastTurn*Math.sin(plan.from),clew.y,centre-mastTurn*Math.cos(plan.from))
    else aim.copy(clew)
    pull.subVectors(aim,eye).normalize()
    const lean=T.MathUtils.clamp(Math.atan2(pull.dot(inboard),Math.max(0,pull.y)+spring),-maxLean,maxLean)
    stand.copy(up).multiplyScalar(Math.cos(lean)).addScaledVector(inboard,Math.sin(lean))
    tilt.crossVectors(away,stand)
    car.hub.copy(eye).addScaledVector(stand,carArm)
    // The clew block hangs from the sail towards where its sheet comes
    // from, a little lower when the sheet is slack.
    fall(second,car.hub,clew,mastTurn,0,true)
    hang.subVectors(points[second],clew).normalize()
    hang.y-=.8*(1-load)
    top.hub.copy(clew).addScaledVector(hang.normalize(),clewArm)
    // Standing part from the car, round the clew wheel, and down again.
    // Solve the tangents twice: first to the hubs, then to the grooves.
    const outer=mastTurn+2.4*jibRope
    top.enter.copy(top.hub)
    top.leave.copy(top.hub)
    car.enter.copy(car.hub)
    for(let i=0;i<2;i++){
      fall(first,becket,top.enter,outer,sag,false)
      fall(second,car.enter,top.leave,mastTurn,sag,true)
      top.bend(points[first+fallSteps-1],points[second])
      // Only the rope inside the cheeks lies in the plane of the wheel.
      const last=points[second+fallSteps-1]
      from.copy(last).addScaledVector(tilt,tilt.dot(car.hub)-tilt.dot(last))
      to.copy(jaws).addScaledVector(tilt,tilt.dot(car.hub)-tilt.dot(jaws))
      car.bend(from,to)
    }
    points[0].copy(becket)
    top.write(points,first+fallSteps,clewSteps)
    car.write(points,carStart,carSteps)
    points[carEnd].copy(car.leave)
    points[carEnd+1].copy(jaws)
    return span
  }
  return {points,car,top,eye,becket,stand,update}
}
