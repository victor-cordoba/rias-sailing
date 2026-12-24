import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {jibSheet,jibJaws,carArm,carWheel,jibRope,maxLean,jibRun} from '../src/cat-jib-sheet.ts'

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
      assert.ok(Math.abs(points[15].distanceTo(car.hub)-carWheel-jibRope)<1e-6)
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
