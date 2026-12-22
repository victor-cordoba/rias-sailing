import {test} from 'node:test'
import assert from 'node:assert/strict'
import {heelLift} from '../src/displacement.ts'
import {placeHull} from '../src/player-boat.ts'
import {start} from '../src/sim.ts'
import {Group} from 'three/webgpu'
for(const boat of ['ilca','j80','oceanis'])test(boat+' · conserva el desplazamiento al escorar por ambas bandas',()=>{
  const hull=new Group()
  assert.equal(heelLift(boat,0),0)
  for(let a=1;a<=40;a++){
    const h=heelLift(boat,a)
    assert.ok(h>=heelLift(boat,a-1)&&h<.33)
    assert.equal(h,heelLift(boat,-a))
    const s={...start(boat),heel:-a}
    placeHull(hull,s,.5,()=>.5)
    assert.ok(Math.abs(hull.position.y-.5-h)<1e-6)
    assert.ok(hull.rotation.z>0)
  }
  if(boat==='ilca'){
    const rise=heelLift(boat,95)
    assert.ok(rise>.21&&rise<.32)
    for(let a=80;a<=97;a++)assert.ok(Math.abs(heelLift(boat,a)-heelLift(boat,a-1))<.01)
  }
})
