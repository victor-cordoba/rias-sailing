import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three/webgpu'
import {fleet,boatId,steeringSign,wheelDelta} from '../src/fleet.ts'
import {start,defaults,step,signed,rad} from '../src/sim.ts'
import {viewBearing,windDial,reciprocal,flowLabel} from '../src/wind-dial.ts'
import {contact,nearbyObstacles} from '../src/navigation.ts'

function run(id,input={},seconds=4){
  const s=start(id),c={...defaults(),...input}
  for(let i=0;i<60*seconds;i++)step(s,c,1/60)
  return s
}
test('La escuela conserva el J/80 y una URL desconocida también',()=>{
  assert.deepEqual(start(),start('j80'))
  for(const key of [null,'constructor','__proto__','ilca7'])assert.equal(boatId(key),'j80')
  for(const id of Object.keys(fleet))assert.equal(boatId(id),id)
})
test('La dirección del volante y la caña es opuesta y el giro pasa por ±180°',()=>{
  for(const id of ['j80','ilca','oceanis']){
    const yaw=run(id,{tiller:steeringSign(id)*.25},1).yaw
    assert.ok(id==='oceanis'?yaw>0:yaw<0)
  }
  assert.ok(Math.abs(wheelDelta(179*rad,-179*rad)-2*rad)<1e-8)
  assert.ok(Math.abs(wheelDelta(-179*rad,179*rad)+2*rad)<1e-8)
})
test('El crucero conserva arrancada y la vela ligera gira y escora antes',()=>{
  const [sport,cruise,dinghy]=['j80','oceanis','ilca'].map(id=>run(id,{wind:0}))
  assert.ok(cruise.speed>sport.speed&&sport.speed>dinghy.speed)
  const [a,b,c]=['j80','oceanis','ilca'].map(id=>run(id,{tiller:-.2},1))
  assert.ok(c.yaw>a.yaw&&a.yaw>b.yaw)
  assert.ok(Math.abs(c.heel)>Math.abs(a.heel)&&Math.abs(a.heel)>Math.abs(b.heel))
  for(const id of Object.keys(fleet))assert.ok(run(id).speed>run(id,{sheet:85}).speed)
})
test('A igual centro, la manga y eslora del casco cambian la colisión',()=>{
  const sea=()=>0
  const hit=(boat,x,z)=>contact({...start(boat),heading:0},sea,[{x,z,radius:.05}])
  assert.equal(hit('ilca',1,0),'')
  assert.equal(hit('j80',1,0),'Colisión')
  assert.equal(hit('j80',0,4.78),'')
  assert.equal(hit('oceanis',0,4.78),'Colisión')
  const nearby=nearbyObstacles([{x:29,z:0,radius:.1}],1)
  nearby({x:0,z:0})
  const s={...start('oceanis'),x:24,heading:90}
  assert.equal(contact(s,sea,nearby(s)),'Colisión')
})
test('La pantalla indica el destino del viento sin alterar la procedencia física',()=>{
  for(let a=0;a<360;a++)assert.equal(reciprocal(reciprocal(a)),a)
  assert.equal(flowLabel(15),'195°')
  assert.equal(flowLabel(180),'000°')
  assert.equal(flowLabel(179.8),'000°')
  assert.equal(flowLabel(270),'090°')
})
test('La aguja sigue el norte, la panorámica, la inclinación y la escora de cámara',()=>{
  const camera=new PerspectiveCamera()
  for(const bearing of [0,15,90,180,285,359])for(const pitch of [-.72,0,.93]){
    camera.rotation.set(pitch,-bearing*rad,0,'YXZ')
    camera.updateMatrixWorld()
    assert.ok(Math.abs(signed(viewBearing(camera.matrixWorld.elements)-bearing))<1e-8)
    const theta=windDial(15,camera.matrixWorld.elements)
    assert.ok(Math.abs(signed(theta-(195-bearing)))<1e-8)
    camera.rotateZ(12*rad)
    camera.updateMatrixWorld()
    assert.ok(Math.abs(signed(windDial(15,camera.matrixWorld.elements)-theta)-12)<1e-8)
  }
})
