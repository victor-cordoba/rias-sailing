import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contact,impact} from '../src/navigation.ts'
import {start} from '../src/sim.ts'

test('Costa y límite de datos se distinguen del agua libre',()=>{
  const s=start()
  assert.equal(contact(s,()=>0,[]),'')
  assert.equal(contact(s,x=>x < -2 ? 1:0,[]),'Encallado')
  assert.equal(contact(s,()=>NaN,[]),'Límite de la zona')
})
test('El casco detecta un pantalán por la proa y detiene la arrancada',()=>{
  const s={...start(),heading:90,yaw:1}
  const obj={x:4,z:0,radius:1}
  const reason=contact(s,()=>0,[obj])
  assert.equal(reason,'Colisión')
  assert.match(impact(s,reason),/Daño/)
  assert.equal(s.speed,0)
  assert.equal(s.yaw,0)
  obj.z=4
  assert.equal(contact(s,()=>0,[obj]),'')
})
