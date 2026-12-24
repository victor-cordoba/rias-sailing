import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {crewOrder,mate,shipmate,skipperId} from '../src/skipper.ts'

const text=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
test('O Capitán do Carallo lleva el timón hasta que se elige a otra persona',()=>{
  assert.equal(skipperId(null),'capitan')
  assert.equal(skipperId('nadie'),'capitan')
  assert.equal(skipperId('gaby'),'gabi')
  for(const id of crewOrder)assert.equal(skipperId(id),id,'se respeta a '+id)
})
test('El selector y Ajustes siguen el mismo orden',()=>{
  const roster=[...text('src/crew-select.ts').matchAll(/\{id:'(\w+)',name:/g)].map(m=>m[1])
  const list=text('index.html').match(/<select id="crew"[^>]*>([\s\S]*?)<\/select>/)[1]
  assert.deepEqual(roster,[...crewOrder])
  assert.deepEqual([...list.matchAll(/value="(\w+)"/g)].map(m=>m[1]),[...crewOrder])
})
test('En el Cat 16 acompaña la primera persona libre de la lista',()=>{
  assert.equal(mate('capitan'),'gabi')
  for(const id of crewOrder.slice(1))assert.equal(mate(id),'capitan')
})
test('Con dos a bordo va de segundo quien se elige, y nadie dos veces',()=>{
  for(const second of crewOrder){
    shipmate(second)
    for(const helm of crewOrder){
      assert.notEqual(mate(helm),helm)
      if(helm!==second)assert.equal(mate(helm),second)
    }
  }
  // Elegida la misma persona para el timón, acompaña quien iba antes.
  shipmate('patoso')
  assert.equal(mate('patoso'),'capitan')
  shipmate('capitan')
  assert.equal(mate('capitan'),'gabi')
  shipmate()
  assert.equal(mate('gabi'),'capitan')
})
