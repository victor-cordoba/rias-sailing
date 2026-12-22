import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contact} from '../src/navigation.ts'
import {resolveContact} from '../src/contact-response.ts'
import {start} from '../src/sim.ts'

test('Costa y límite de datos se distinguen del agua libre',()=>{
  const s=start()
  assert.equal(contact(s,()=>0,[]),'')
  assert.equal(contact(s,x=>x < -2 ? 1:0,[]),'Encallado')
  assert.equal(contact(s,()=>NaN,[]),'Límite de la zona')
})
test('El casco detecta un pantalán por la proa, pierde arrancada y rebota',()=>{
  const s={...start(),heading:90,x:.06}
  const obj={x:5,z:0,radius:1}
  const reason=contact(s,()=>0,[obj])
  assert.equal(reason,'Colisión')
  const hit=resolveContact(s,{...s,x:.04},()=>0,[obj])
  assert.ok(hit.loss>0&&s.damage===hit.loss)
  assert.ok(s.speed<0&&s.speed>-.5)
  assert.ok(Math.abs(s.yaw)<1e-6)
  assert.equal(contact(s,()=>0,[obj]),'')
  obj.z=4
  assert.equal(contact(s,()=>0,[obj]),'')
})

import {nearbyObstacles} from '../src/navigation.ts'

test('El filtrado de obstáculos respeta extremos del casco, cambios de puerto y tráfico móvil',()=>{
  const structures=Array.from({length:80},(_,i)=>({x:i*11-420,z:i%5*9-18,radius:2+i%4}))
  const mobile={x:10000,z:2000,radius:3}
  const all=[...structures,mobile]
  const around=nearbyObstacles(all,structures.length)
  const water=()=>0
  for(let i=0;i<3000;i++){
    const s={...start(),x:450-900*(i%1500)/1499,z:18*Math.sin(i*.018),heading:i*7%360}
    mobile.x=i%55===0?s.x:10000
    mobile.z=s.z
    assert.equal(contact(s,water,around(s)),contact(s,water,all))
  }
  assert.equal(around({x:0,z:0}).includes(mobile),true)
  assert.equal(around({x:14000,z:2000}).length,1)
  const p={x:28.9,z:0,radius:1},near=nearbyObstacles([p],1)
  near({x:0,z:0})
  const s={...start(),x:24,z:0,heading:90}
  assert.equal(contact(s,water,near(s)),'Colisión')
})
