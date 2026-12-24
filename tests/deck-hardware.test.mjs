import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {batch} from '../src/deck.ts'
import {joinery,roofAt} from '../src/deck-hardware.ts'
import {cockpit} from '../src/j80-cockpit.ts'
import {blockFeet} from '../src/sheet-blocks.ts'
import {station} from '../src/lines-plan.ts'
import {bracket,leadEye,leadTrack} from '../src/sheet-route.ts'

function assemble(){
  const group=new T.Group(),deck=batch(group,.02,.73),metal=batch(group,.46,.28,.013)
  joinery(deck,metal)
  deck.finish()
  metal.finish()
  assert.equal(group.children.length,2)
  const ray=new T.Raycaster()
  function down(x,z){
    ray.set(new T.Vector3(x,1.5,z),new T.Vector3(0,-1,0))
    return ray.intersectObjects(group.children)[0]
  }
  return {group,down}
}

test('J/80 · tapas, ventanas y jambas con normales exteriores y biseles continuos',()=>{
  const parent=new T.Group(),deck=batch(parent,.02,.73)
  for(const face of ['port','starboard','aft','grip']){
    deck.panel(0,.7,0,.4,.08,.8,.065,0xffffff,face)
  }
  deck.finish()
  const {attributes:{position:p,normal:n,deckGrip:grip,color},index}=parent.children[0].geometry
  const tri=new T.Triangle(),normal=new T.Vector3(),v=new T.Vector3()
  let raised=0,bevels=0
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    tri.a.fromBufferAttribute(p,a)
    tri.b.fromBufferAttribute(p,b)
    tri.c.fromBufferAttribute(p,c)
    tri.getNormal(normal)
    for(const k of [a,b,c])assert.ok(normal.dot(v.fromBufferAttribute(n,k))>.8)
  }
  for(let i=0;i<p.count;i++){
    if(grip.getX(i)){
      assert.ok(Math.abs(p.getY(i)-.78)<1e-6&&n.getY(i)===1)
      raised++
    }
    if(Math.abs(n.getY(i)-Math.SQRT1_2)<1e-6)bevels++
  }
  assert.ok(raised>8&&bevels>8)
  assert.ok(color.getX(0)<color.getX(color.count-1),'sombra de contacto')
})

test('J/80 · la bañera llega al espejo, sin cofres ni barras encima',()=>{
  const {down}=assemble()
  // 3,7 m de bañera, como el barco de la clase, con un muro bajo a popa.
  assert.ok(Math.abs(cockpit.aft-cockpit.front-3.7)<.01&&cockpit.aft<3.9)
  for(const x of [-.6,-.36,0,.36,.6])for(const z of [2.2,2.91,3.12,3.33,3.72]){
    const hit=down(x,z)
    assert.ok(!hit||hit.point.y<cockpit.sole+.3,'algo flota sobre la bañera')
  }
  for(const side of [-1,1]){
    const {postX,postZ,foot}=bracket(false,side,true)
    for(const u of [-.034,.034])for(const v of [-.058,.058]){
      const p=down(postX+u,postZ+v).point
      assert.ok(Math.abs(p.y-foot)<1e-6,'soporte suspendido')
    }
  }
})

test('J/80 · el raíl del foque y el reenvío de la esquina asientan en el techo',()=>{
  const group=new T.Group(),metal=batch(group,.46,.28,.013)
  for(const side of [-1,1])blockFeet(metal,false,side)
  metal.finish()
  const lowest=(x,z)=>{
    const ray=new T.Raycaster(new T.Vector3(x,.5,z),new T.Vector3(0,1,0))
    return ray.intersectObjects(group.children)[0]?.point.y
  }
  for(const side of [-1,1]){
    const {postX,postZ,foot}=bracket(false,side,false)
    // La placa no vuela sobre el techo ni se hunde más de un centímetro.
    for(const u of [-.03,.03])for(const v of [-.05,.05]){
      const gap=lowest(postX+u,postZ+v)-roofAt(postX+u,postZ+v)
      assert.ok(gap<.004&&gap>-.012,'placa del reenvío '+gap)
    }
    assert.ok(Math.abs(foot-roofAt(postX,postZ))<.01)
    // Un metro escaso de raíl bajo el puño, pegado al techo en todo su largo.
    const [x,eye,z]=leadEye(side)
    assert.ok(leadTrack.aft-leadTrack.fore>.8&&z>leadTrack.fore+.1&&z<leadTrack.aft-.1)
    for(let v=leadTrack.fore+.01;v<leadTrack.aft;v+=.05){
      const gap=lowest(x,v)-roofAt(x,v)
      assert.ok(Math.abs(gap)<.003,'raíl despegado '+gap)
    }
    assert.ok(eye-roofAt(x,z)>.035&&eye-roofAt(x,z)<.06)
  }
})

test('J/80 · el canal de las mordazas deja pasar las drizas de 12 mm',()=>{
  const {group}=assemble()
  for(const side of [-1,1])for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    const ray=new T.Raycaster(new T.Vector3(side*.44+.006*Math.cos(a),1.067+.006*Math.sin(a),-.1),
      new T.Vector3(0,0,1),0,.235)
    assert.equal(ray.intersectObjects(group.children).length,0)
  }
})

import {tillerHandle,pivot,handleHeight,hingeHeight} from '../src/j80-tiller.ts'
import {skipperPose} from '../src/skipper.ts'
import {sailLight} from '../src/sail-light.ts'
import {rigLight} from '../src/rig-light.ts'

test('J/80 · reflejo solo en las cuatro lunas, sin teñir el marco ni la junta',()=>{
  const {group,down}=assemble()
  const [deck,metal]=group.children
  const {acrylic,deckGrip,position}=deck.geometry.attributes
  assert.equal(acrylic.count,position.count)
  assert.equal(metal.geometry.hasAttribute('acrylic'),false)
  function pane(hit,value){
    assert.equal(hit.object,deck)
    for(const k of [hit.face.a,hit.face.b,hit.face.c])assert.equal(acrylic.getX(k),value)
  }
  for(const z of [-.45,-2.08])pane(down(0,z),1)
  pane(down(0,-.96),0)
  const V=T.Vector3
  for(const side of [-1,1]){
    const ray=new T.Raycaster(new V(side,.792,-.47),new V(-side,0,0))
    pane(ray.intersectObjects(group.children)[0],1)
  }
  for(let i=0;i<position.count;i++)assert.equal(acrylic.getX(i)*deckGrip.getX(i),0)
  const light=rigLight()
  const sun=new V(.3,.8,.5).normalize()
  light.attach(group,new T.Color(0x92bce6),'j80',sun)
  assert.ok(deck.material.isMeshStandardNodeMaterial)
  assert.ok(deck.material.roughnessNode)
  const material=deck.material
  light.attach(group,new T.Color(0x516aaa),'j80',sun)
  assert.equal(deck.material,material)
})

test('J/80 · la lámina recorre la caña y la mano sigue el mango en los dos topes',()=>{
  const root=new T.Group(),tiller=new T.Group()
  root.add(tiller)
  tiller.position.set(...pivot)
  const parts=batch(tiller,.12,.43)
  tillerHandle(parts)
  parts.finish()
  assert.equal(tiller.children.length,1)
  const {position,laminate}=tiller.children[0].geometry.attributes
  assert.equal(laminate.count,position.count)
  const sections=new Set()
  for(let i=0;i<position.count;i++){
    const d=-position.getZ(i)
    if(!laminate.getY(i))continue
    sections.add(d)
    assert.ok(Math.abs(position.getY(i)-handleHeight(d)-laminate.getX(i))<1e-6)
    assert.ok(d>.033&&d<1.3601)
  }
  const cuts=[...sections].sort((a,b)=>a-b)
  assert.ok(cuts.length>20)
  for(let i=1;i<cuts.length;i++)assert.ok(cuts[i]-cuts[i-1]<.05001)
  for(const helm of [-1,-.5,0,.5,1]){
    tiller.rotation.y=-helm*.76
    const s={boat:'j80',boom:-32,heel:20,time:4}
    const grip=new T.Vector3(...skipperPose(s,helm).base)
    const hand=tiller.worldToLocal(grip)
    assert.ok(Math.abs(hand.x)<1e-6)
    assert.ok(-hand.z>1.076&&-hand.z<1.34)
    // La junta del prolongador va encima de la madera, no en su eje.
    assert.ok(Math.abs(hand.y-hingeHeight())<1e-6)
    assert.ok(hand.y-handleHeight(-hand.z)>.025)
  }
})

test('El agua y los herrajes comparten el triángulo de la vela con escora y cambio de amura',()=>{
  const V=T.Vector3,light=rigLight()
  for(const heel of [-.61,.0,.55])for(const yaw of [-1.2,-.5,.0,.88]){
    const p=new V(-15000,.93,5100),q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,heel))
    const a=new V(0,8,-.1).applyQuaternion(q).add(p)
    const b=new V(0,1,-.8).applyQuaternion(q).add(p)
    const c=new V(0,1,3.62).applyQuaternion(q).add(p)
    const panel=sailLight(a,b,c)
    const eye=new V(-1,0,1).applyQuaternion(q).add(p)
    const ray=a.clone().add(b).add(c).multiplyScalar(1/3).sub(eye).normalize()
    light.main.update(panel,ray,1)
    assert.equal(panel(eye.x,eye.y,eye.z,ray),1)
    assert.equal(panel(eye.x,eye.y,eye.z,ray.clone().negate()),0)
    const n=new V().copy(panel.n).normalize()
    const hit=eye.clone().sub(panel.origin)
    hit.addScaledVector(ray,-hit.dot(n)/ray.dot(n))
    for(const axis of [panel.left,panel.right]){
      assert.ok(Math.abs(hit.dot(axis)*panel.inv-1/3)<1e-7)
    }
    light.main.clear()
  }
})
