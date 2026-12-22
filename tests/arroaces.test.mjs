import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {start} from '../src/sim.ts'
import {fleet} from '../src/fleet.ts'
import {openWater,watches,leap,duration,previewVisit} from '../src/arroaces.ts'
import {bowVisitors} from '../src/pod.ts'
import {dolphin} from '../src/dolphin.ts'

const clear=()=>0
test('Avistamientos solo al navegar en agua abierta, sin interceptar puertos o tráfico',()=>{
  const s=start()
  assert.equal(previewVisit('gaspar'),'gaspar')
  assert.equal(previewVisit('arroaces'),'arroaces')
  assert.equal(previewVisit('desconocido'),undefined)
  assert.ok(openWater(s,clear,[]))
  for(const bad of [{speed:0},{speed:-2},{chop:1.72},{yaw:13},{aback:1}]){
    assert.ok(!openWater({...s,...bad},clear,[]))
  }
  for(const alt of [.1,NaN]){
    assert.ok(!openWater(s,(x,z)=>x>12&&z<0?alt:0,[]))
  }
  assert.ok(!openWater(s,clear,[{x:36,z:0,radius:3}]))
  const traffic=[]
  const schedule=watches(clear,traffic,()=>.55)
  schedule.reset('gaspar')
  assert.equal(schedule.update(s,true).kind,'gaspar')
  traffic.push({x:0,z:-32,radius:4,vz:5})
  s.time=.34
  assert.equal(schedule.update(s,true),undefined)
  traffic.length=0
  assert.equal(schedule.update(s,true),undefined)
  schedule.reset('gaspar')
  assert.equal(schedule.update(s,false),undefined)
  assert.equal(schedule.update(s,true),undefined)
})
test('El azar solo elige encuentros. En pausa no cambia la formación y después hay descanso',()=>{
  const s=start(),sequence=[.24,.83,.78,.31,.21]
  const watch=watches(clear,[],()=>sequence.shift()??.64)
  s.time=12
  assert.equal(watch.update(s,true),undefined)
  s.time=110
  const visit=watch.update(s,true)
  assert.equal(visit.kind,'arroaces')
  assert.equal(visit.count,3)
  const pose=leap(s,visit,1)
  for(let i=0;i<120;i++)assert.deepEqual(leap(s,watch.update(s,true),1),pose)
  s.time+=duration
  assert.equal(watch.update(s,true),undefined)
  s.time+=60
  assert.equal(watch.update(s,true),undefined)
  const lucky=watches(clear,[],()=>.02)
  assert.ok(lucky.update(s,true).play)
})
test('Formación escalonada a ambas bandas y salto de Gaspar sobre la roda de cada casco',()=>{
  for(const id of ['j80','oceanis','ilca']){
    const s=start(id)
    const watch=watches(clear,[],()=>.5)
    watch.reset('arroaces')
    const group=watch.update(s,true)
    const sides=new Set()
    for(let i=0;i<group.count;i++){
      s.time=group.start+3.03+.78*i
      const jump=leap(s,group,i)
      assert.ok(jump.depth>.38)
      assert.ok(jump.f>fleet[id].length/2+1.4)
      sides.add(Math.sign(jump.side))
    }
    assert.equal(sides.size,2)
    watch.reset('gaspar')
    const guest=watch.update(s,true)
    for(let j=-60;j<=60;j++){
      s.time=guest.start+8.65+j/60
      const jump=leap(s,guest,0)
      assert.ok(jump.cross)
      assert.ok(Math.abs(jump.side+4.62*j/60)<.00001)
      if(Math.abs(jump.side)<.81){
        assert.ok(jump.depth>(id==='oceanis'?3:id==='j80'?2.3:1.72))
        assert.ok(Math.abs(jump.f-fleet[id].length/2)<.12)
      }
    }
  }
})
test('Arroaz · aleta caudal flexible, morro estable y normales finitas',()=>{
  for(const variant of [[false,false],[true,false],[true,true]]){
    const {flex,body,dispose}=dolphin(...variant)
    const {position,normal}=body.geometry.attributes
    assert.ok(body.geometry.index.array.every(i=>i<position.count))
    const rest=position.array.slice()
    for(const phase of [-2,0,1.2,3.4]){
      flex(phase)
      let travelled=0
      for(let i=0;i<position.count;i++){
        if(position.getZ(i)<0)assert.equal(position.getY(i),rest[3*i+1])
        if(position.getZ(i)>1.32)travelled=Math.max(travelled,Math.abs(position.getY(i)-rest[3*i+1]))
      }
      assert.ok(travelled>.006)
      assert.ok(normal.array.every(Number.isFinite))
    }
    dispose()
  }
})
test('Las salpicaduras se apoyan sobre la superficie local, sin sumar la marea dos veces',()=>{
  const scene=new T.Scene(),draw=bowVisitors(scene),s=start()
  const schedule=watches(clear,[],()=>.5)
  schedule.reset('gaspar')
  const visit=schedule.update(s,true)
  s.x=-5850
  s.z=1080
  s.time=3.03
  draw(s,visit,s.x,s.z,(x,z)=>1.2+.02*x+.03*z)
  const body=scene.getObjectByName('Gaspar'),j=leap(s,visit,0)
  const expected=1.2+.02*(j.x-s.x)+.03*(j.z-s.z)+j.depth
  assert.ok(Math.abs(body.position.y-expected)<.0001)
  const rings=scene.getObjectByName('Espuma de los arroaces')
  assert.ok(rings.visible)
  const p=rings.geometry.attributes.position
  for(let i=0;i<64;i++)assert.ok(Math.abs(p.getY(i)-1.232-.02*(p.getX(i)-s.x)-.03*(p.getZ(i)-s.z))<.0001)
  draw(s,undefined,s.x,s.z,()=>0)
  assert.equal(body.parent.visible,false)
})

test('Ninguna onda ni sonido antes del primer salto ni después de la última zambullida',()=>{
  const s=start()
  for(const kind of ['gaspar','arroaces']){
    const visit={kind,start:0,side:1,count:kind==='gaspar'?1:3,play:kind==='gaspar'}
    for(let i=0;i<visit.count;i++)for(const time of [0,.05,.25,.5,duration-.2]){
      const j=leap({...s,time},visit,i)
      assert.ok(j.up<0||j.up>1.51)
      assert.ok(j.down<0||j.down>1.51)
      assert.ok(j.depth< -1.58)
    }
  }
})
