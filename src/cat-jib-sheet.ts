import * as T from 'three/webgpu'
import {frontBeam,meshY} from './cat-lines.ts'
import {block} from './sheet-route.ts'
import type {Point} from './cat-rig.ts'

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
/** Arc steps drawn round each wheel and points of the whole run. */
export const carSteps=4,clewSteps=6,jibRun=17

export function jibSheet(side:number){
  const car=block([0,0,0],carWheel+jibRope),top=block([0,0,0],clewWheel+jibRope)
  const eye=new T.Vector3(...jibEye(side)),becket=new T.Vector3(...jibBecket(side))
  const jaws=new T.Vector3(...jibJaws(side))
  const away=new T.Vector3().subVectors(jaws,eye).setY(0).normalize()
  // Upright and inboard directions of a block that can only rock sideways.
  const up=new T.Vector3(0,1,0),inboard=new T.Vector3().crossVectors(up,away).multiplyScalar(-side)
  const pull=new T.Vector3(),stand=new T.Vector3(),tilt=new T.Vector3(),hang=new T.Vector3()
  const from=new T.Vector3(),to=new T.Vector3()
  const points=Array.from({length:jibRun},()=>new T.Vector3())
  const fall=(p:T.Vector3,a:T.Vector3,b:T.Vector3,u:number,sag:number)=>{
    p.lerpVectors(a,b,u)
    p.y-=4*u*(1-u)*sag
  }
  /** `load` runs from 0, sheet eased to windward, to 1, sheet drawing. */
  function update(clew:T.Vector3,load:number){
    const span=clew.distanceTo(eye),sag=.09*(1-load)*Math.min(1,span)
    // The loaded block lies along its sheet. The spring under it keeps it
    // on its feet when the sheet is slack, and it never lies flat.
    const spring=1.2-1.05*load
    pull.subVectors(clew,eye).normalize()
    const lean=T.MathUtils.clamp(Math.atan2(pull.dot(inboard),Math.max(0,pull.y)+spring),-maxLean,maxLean)
    stand.copy(up).multiplyScalar(Math.cos(lean)).addScaledVector(inboard,Math.sin(lean))
    tilt.crossVectors(away,stand)
    car.hub.copy(eye).addScaledVector(stand,carArm)
    // The clew block hangs from the sail towards the car, a little lower
    // when the sheet is slack.
    hang.subVectors(car.hub,clew).normalize()
    hang.y-=.8*(1-load)
    top.hub.copy(clew).addScaledVector(hang.normalize(),clewArm)
    // Standing part from the car, round the clew wheel, and down again.
    fall(points[1],becket,top.hub,.5,sag)
    fall(points[9],top.hub,car.hub,.5,sag)
    top.bend(points[1],points[9])
    // Only the rope inside the cheeks lies in the plane of the wheel.
    from.copy(points[9]).addScaledVector(tilt,tilt.dot(car.hub)-tilt.dot(points[9]))
    to.copy(jaws).addScaledVector(tilt,tilt.dot(car.hub)-tilt.dot(jaws))
    car.bend(from,to)
    points[0].copy(becket)
    fall(points[1],becket,top.enter,.5,sag)
    top.write(points,2,clewSteps)
    fall(points[9],top.leave,car.enter,.5,sag)
    car.write(points,10,carSteps)
    points[15].copy(car.leave)
    points[16].copy(jaws)
    return span
  }
  return {points,car,top,eye,becket,stand,update}
}
