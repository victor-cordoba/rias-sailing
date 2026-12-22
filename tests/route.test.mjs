import {test} from 'node:test'
import assert from 'node:assert/strict'
import {minutesTo} from '../src/route.ts'

const s={x:73,z:501,speed:2,heading:270}
const destination={x:-1127,z:501}
test('El tiempo hasta la marca depende de la velocidad de acercamiento',()=>{
  assert.equal(minutesTo(s,destination),10)
  assert.equal(minutesTo({...s,leeway:15},destination),11)
  assert.equal(minutesTo({...s,speed:1},destination),20)
  assert.equal(minutesTo({...s,heading:225},destination),15)
  assert.equal(minutesTo({...s,heading:0},{x:73,z:-99}),5)
})
test('Sin estimación al alejarse, al través del destino o sin arrancada',()=>{
  for(const heading of [0,90,180])assert.equal(minutesTo({...s,heading},destination),null)
  assert.equal(minutesTo({...s,speed:0},destination),null)
  assert.equal(minutesTo(s,s),0)
})
