import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {race,goal,pierX} from '../src/express.ts'
import {cargoMotion,rack} from '../src/express-haul.ts'

for(const jet of [false,true])test((jet?'Moto':'Planeadora')+' · del gancho a cubierta y al portaequipajes',()=>{
  const craft=new T.Group(),s=race(jet)
  const trolley=new T.Object3D(),cable=new T.Object3D(),pulley=new T.Object3D()
  const load=Array.from({length:6},()=>new T.Object3D())
  const slings=[new T.Group(),new T.Group()]
  const scale=jet?new T.Vector3(.53,.56,.45):new T.Vector3(1.42,1.1,1.23)
  const v=new T.Vector3()
  function pose(){
    craft.updateMatrix()
    cargoMotion(s,craft,scale,load,trolley,cable,pulley,slings)
  }
  s.phase='loading'
  for(let slot=0;slot<3;slot++){
    s.cargo=slot
    const previous=new T.Vector3()
    for(let tick=0;tick<120;tick++){
      s.loadTime=1.5+slot*2+tick/60
      craft.position.y=.1*Math.sin(s.loadTime*2)
      pose()
      assert.equal(load.filter(x=>x.visible).length,slot+1)
      assert.ok(trolley.visible&&pulley.visible&&cable.visible)
      const crate=load[slot]
      if(tick)assert.ok(crate.position.distanceTo(previous)<.54)
      else assert.ok(Math.abs(crate.position.y-crate.scale.y/2-4.769)<.001)
      previous.copy(crate.position)
      assert.equal(trolley.position.y,16)
      cable.updateMatrix()
      assert.ok(v.set(0,-.5,0).applyMatrix4(cable.matrix).distanceTo(pulley.position)<1e-5)
      assert.ok(v.set(0,.5,0).applyMatrix4(cable.matrix).distanceTo(trolley.position)<1e-5)
      if(tick<90)for(const line of slings){
        line.updateMatrix()
        assert.ok(line.visible)
        assert.ok(v.set(0,.5,0).applyMatrix4(line.matrix).distanceTo(pulley.position)<1e-5)
        const h=v.set(0,-.5,0).applyMatrix4(line.matrix).y
        assert.ok(Math.abs(h-crate.position.y-crate.scale.y/2)<1e-5)
      }
    }
    s.loadTime+=1/60+.000001
    s.cargo++
    pose()
    assert.ok(load[slot].position.distanceTo(previous)<.001)
  }
  s.cargo=6
  s.phase='run'
  craft.rotation.set(.22,.32,-.21)
  craft.position.set(-13,1.62,-3250)
  pose()
  assert.ok(!cable.visible&&!trolley.visible&&!pulley.visible)
  const inv=craft.matrix.clone().invert()
  for(const box of load){
    assert.ok(box.visible)
    assert.ok(box.quaternion.angleTo(craft.quaternion)<1e-6)
    const base=v.copy(box.position).applyMatrix4(inv).y-box.scale.y*.5
    assert.ok(Math.abs(base-scale.y*(jet?.945:1.013))<1e-6)
  }
  Object.assign(s,{distance:goal,x:pierX,phase:'finish',finish:3})
  pose()
  for(const [i,box] of load.entries()){
    assert.ok(Math.abs(box.position.x-pierX-(i%2?4:-4))<1e-5)
    assert.ok(Math.abs(box.position.y-box.scale.y*.5-1-rack.y)<1e-5)
    assert.ok(box.quaternion.angleTo(new T.Quaternion())<1e-6)
  }
})
