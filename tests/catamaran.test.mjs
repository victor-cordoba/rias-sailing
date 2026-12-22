import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {propellerWash} from '../src/catamaran.ts'

test('El segundo ferri recorre su propia ruta sobre las olas del reloj común',()=>{
  const scene=new T.Scene()
  const {update,wake}=propellerWash(scene,(t,p)=>p.set(0,0,-t*4))
  const pos=wake.geometry.getAttribute('position')
  for(const lag of [0,136]){
    update(23,.4,(_x,_z,t,chop)=>t*.1+chop,lag)
    for(let k=0;k<pos.count;k++){
      const at=23+lag-Math.floor(k/4)*.18
      assert.ok(Math.abs(pos.getZ(k)-(-4*at+11.35))<.0001)
      assert.ok(Math.abs(pos.getY(k)-2.755)<.00001)
    }
  }
})

test('Rociones del catamarán sobre las dos amuras y sin avance al atracar',()=>{
  const scene=new T.Scene()
  const {update,wake}=propellerWash(scene,(t,p)=>p.set(0,0,-t*8))
  update(4,.8,(_x,_z,t)=>t*.25,10)
  const spray=wake.children[0]
  assert.equal(spray.visible,true)
  const {position:p}=spray.geometry.attributes
  assert.ok(p.getX(0)<-2.6)
  assert.ok(p.getZ(0)<-8*14-10)
  assert.ok(p.getY(0)>1&&p.getY(0)<1.3)
  assert.ok(Array.from(p.array).every(Number.isFinite))
  const pier=propellerWash(scene,(_t,p)=>p.set(0,0,3))
  pier.update(4,.8,()=>1)
  assert.equal(pier.wake.children[0].visible,false)
})
