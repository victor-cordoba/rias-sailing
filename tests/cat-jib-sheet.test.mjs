import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {jibSheet,jibJaws,carArm,carWheel,jibRope,maxLean,jibRun,carEnd,fallSteps,clewSteps} from '../src/cat-jib-sheet.ts'
import {mastZ} from '../src/cat-rig.ts'
import {mastGuard,mastLane,mastRoom,mastClear,mastFore} from '../src/cat-mast-guard.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {catCut} from '../src/cat-rig.ts'

test('El motón del foque del Cat 16 queda de pie en su carro y se inclina con la escota sin tumbarse',()=>{
  const up=new T.Vector3(0,1,0),clew=new T.Vector3(),before=new T.Vector3(),aft=new T.Vector3(0,0,1)
  for(const side of [-1,1]){
    const route=jibSheet(side),jaws=new T.Vector3(...jibJaws(side))
    let first=true
    // Sweep the clew from one side to the other, as in a tack, and out.
    for(let x=-1.4;x<=1.4;x+=.02){
      clew.set(x,.86+.05*Math.cos(x),-.28)
      const load=T.MathUtils.smoothstep(side*x,-.1,.1)
      route.update(clew,load)
      const {car,top,stand,eye,points}=route
      assert.ok(Math.abs(car.hub.distanceTo(eye)-carArm)<1e-6)
      // Head down on the car, never flatter than the stop.
      assert.ok(stand.angleTo(up)<=maxLean+1e-6)
      // The wheel turns in the plane of the run aft into the jaws.
      assert.ok(Math.abs(car.axis.dot(aft))<1e-6)
      assert.ok(Math.abs(car.axis.dot(stand))<1e-6)
      // The rope leaves by the groove towards the jaws, never by the axle.
      assert.ok(Math.abs(points[carEnd].distanceTo(car.hub)-carWheel-jibRope)<1e-6)
      assert.ok(points[jibRun-1].distanceTo(jaws)<1e-9)
      // The clew block hangs from the sail on the side of the car.
      assert.ok(top.hub.distanceTo(clew)<.046)
      for(const p of points)assert.ok(Number.isFinite(p.x+p.y+p.z))
      // No jump from one step to the next while the clew crosses.
      if(!first)assert.ok(car.hub.distanceTo(before)<.012)
      before.copy(car.hub)
      first=false
    }
    // Upright within a few degrees when its sheet is slack to windward.
    route.update(clew.set(-side*.5,.86,-.28),0)
    assert.ok(route.stand.angleTo(up)<.65)
  }
})

// Half sections of the mast: 34 mm across and 52 mm fore and aft.
const inMast=(p,slack=0)=>(p.x/(.034+slack))**2+((p.z-mastZ(p.y))/(.052+slack))**2<1

test('Las dos escotas de foque del Cat 16 pasan por delante del mástil, sin atravesarlo ni hacer esquinas',()=>{
  const clew=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),mid=new T.Vector3()
  for(const side of [-1,1]){
    const route=jibSheet(side),{points}=route
    for(let x=-1.4;x<=1.4;x+=.01){
      // The clew goes round the front of the mast, as the sail guard leaves it.
      const near=Math.min(1,Math.abs(x)/.06)
      clew.set(x,.78,-.3)
      const room=mastRoom(clew.y),fore=mastZ(clew.y)-mastFore-room
      clew.z=fore+(clew.z-fore)*near
      clew.x=(x<0?-1:1)*Math.max(Math.abs(x),mastLane(clew.z-mastZ(clew.y),room))
      route.update(clew,T.MathUtils.smoothstep(side*x,-.1,.1))
      let crossing=1e9
      for(let i=1;i<jibRun;i++){
        // Sample every span: no part of the rope inside the spar.
        for(let k=0;k<=4;k++){
          mid.lerpVectors(points[i-1],points[i],k/4)
          assert.ok(!inMast(mid,.003),`escota ${side}, punto ${i}, ${mid.toArray().map(v=>v.toFixed(3))}, puño en ${x.toFixed(2)}`)
        }
        if(points[i-1].x*points[i].x<0){
          const u=points[i-1].x/(points[i-1].x-points[i].x)
          mid.lerpVectors(points[i-1],points[i],u)
          crossing=Math.min(crossing,mid.z-mastZ(mid.y))
        }
      }
      // A sheet that changes side does it ahead of the mast.
      if(side*x<-.05)assert.ok(crossing<-.052,`cruza por detrás con el puño en ${x.toFixed(2)}`)
      // The two long falls bend a little at each point, never in a corner.
      for(const start of [1,2+fallSteps+clewSteps])for(let i=start+1;i<start+fallSteps-1;i++){
        a.subVectors(points[i],points[i-1])
        b.subVectors(points[i+1],points[i])
        if(a.length()<.004||b.length()<.004)continue
        assert.ok(a.angleTo(b)<.5,`esquina en la escota ${side}, punto ${i}, puño en ${x.toFixed(2)}`)
      }
    }
  }
})

test('El foque del Cat 16 rodea el mástil al cambiar de banda sin atravesarlo',()=>{
  const g=new T.PlaneGeometry(1,1,sailColumns-1,sailRows-1),p=g.attributes.position
  const jib=new T.Group(),guard=mastGuard(),point=new T.Vector3()
  const [y,z,height,foot,rake,rise,roach]=catCut.jib
  jib.position.set(0,y,z)
  const axis=new T.Vector3(0,height,rake).normalize()
  let before
  for(let angle=-40;angle<=40;angle+=.25){
    jib.quaternion.setFromAxisAngle(axis,angle*Math.PI/180)
    shapeCloth(p,height,foot,rake,angle,.7,2,rise,sailColumns,sailRows,roach)
    guard(p,jib)
    for(let i=0;i<p.count;i++){
      if(i%sailColumns<2)continue
      point.fromBufferAttribute(p,i).applyQuaternion(jib.quaternion).add(jib.position)
      if(point.y>6.2)continue
      assert.ok(!inMast(point,.01),`vértice ${i} dentro del palo a ${angle}°`)
    }
    // The clew travels round the mast without a jump.
    point.fromBufferAttribute(p,p.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    if(before)assert.ok(point.distanceTo(before)<.09,`salto del puño a ${angle}°`)
    before=point.clone()
    if(Math.abs(angle)>3)assert.ok(Math.sign(point.x)===Math.sign(angle))
  }
  assert.ok(mastClear>.034&&mastFore>.052)
})
