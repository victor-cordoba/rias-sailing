import test from 'node:test'
import assert from 'node:assert/strict'
import {around,breezeNote,breezeWords,joined,landBreeze,seaBreeze,still,thermal,waft} from '../src/thermal.ts'

// A straight shore: land to the east, open sea to the west.
const shore=x=>x>0?40:0
const force=d=>Math.hypot(d.x,d.z)
const at=(hour,wind=4,x=-400)=>thermal(shore,x,0,hour,wind)

test('Brisa · de día entra del mar, de noche sale de tierra y es más floja',()=>{
  assert.ok(Math.abs(around(shore,-400,0).bearing-90)<1)
  const noon=at('noon'),tarde=at('afternoon'),sunset=at('sunset'),night=at('night'),dawn=at('dawn')
  assert.ok(tarde.x<-seaBreeze*.9&&Math.abs(tarde.z)<.01,JSON.stringify(tarde))
  assert.ok(night.x>0&&force(night)<=landBreeze&&force(night)>2)
  assert.ok(dawn.x>0&&force(dawn)<force(night))
  assert.ok(force(tarde)>force(noon)&&force(noon)>force(sunset)&&force(sunset)>force(still()))
  for(const hour of ['mist','fog','storm','otra'])assert.deepEqual(at(hour),still())
})
test('Brisa · manda el viento de fondo desde 12 nudos, y la calma elegida sigue en calma',()=>{
  assert.ok(force(at('afternoon',8))<force(at('afternoon',5)))
  for(const wind of [0,12,20])assert.deepEqual(at('afternoon',wind),still())
  assert.ok(force(at('afternoon',11.9))<.1)
})
test('Brisa · se apaga mar adentro y el terral antes que la brisa',()=>{
  assert.ok(force(at('afternoon',4,-9000))<force(at('afternoon',4,-400)))
  assert.ok(force(at('night',4,-5000))/force(at('night'))<force(at('afternoon',4,-5000))/force(at('afternoon')))
  assert.equal(force(at('afternoon',4,-15000)),0)
})
test('Brisa · en las rías entra por su eje',()=>{
  const d=thermal(shore,-400,0,'afternoon',4,235)
  assert.ok(Math.abs(joined(0,0,d).from-235)<1e-6)
  assert.ok(Math.abs(joined(0,0,thermal(shore,-400,0,'night',4,235)).from-55)<1e-6)
})
test('Brisa · se suma al viento como vector, entra poco a poco y termina exacta',()=>{
  assert.deepEqual(joined(9,200,still()),{wind:9,from:200})
  const same=joined(4,270,{x:-6,z:0}),against=joined(4,90,{x:-6,z:0})
  assert.ok(Math.abs(same.wind-10)<1e-9&&Math.abs(against.wind-2)<1e-9&&Math.abs(against.from-270)<1e-6)
  const goal=at('afternoon')
  let now=waft(still(),goal,.25)
  assert.ok(force(now)>0&&force(now)<.5)
  for(let i=0;i<800;i++)now=waft(now,goal,.25)
  assert.deepEqual(now,goal)
})
test('Brisa · el aviso dice de dónde viene y calla si no se nota',()=>{
  assert.match(breezeWords(at('afternoon'),'afternoon').hint,/entra aire del oeste$/)
  assert.equal(breezeWords(at('night'),'night').title,'Terral')
  assert.equal(breezeNote(at('night'),'night'),' · Terral de 5 nudos del este')
  assert.equal(breezeWords(still(),'noon'),undefined)
  assert.equal(breezeNote(still(),'noon'),'')
})
