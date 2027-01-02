import test from 'node:test'
import assert from 'node:assert/strict'
import {groups,pinOf,readArrival} from '../src/arrival.ts'
import {fars,worlds} from '../src/world.ts'
import {zonesOf} from '../src/places.ts'
import {riaStarts} from '../src/navigation.ts'
import {voyageKeyOf} from '../src/saved.ts'

test('La pantalla de zonas ofrece cada mapa una vez, dentro del dibujo',()=>{
  const all=groups.flatMap(g=>g.maps)
  assert.deepEqual([...all].sort(),worlds.map(w=>w.id).sort())
  for(const id of all){
    const {x,y}=pinOf(id)
    assert.ok(x>2&&x<98&&y>2&&y<98,id+' '+x+' '+y)
  }
})
test('Cada sitio que se ofrece es una salida de su mapa, y están todas',()=>{
  for(const w of worlds){
    const starts=(fars.find(f=>f.id===w.id)?.starts??riaStarts).map(s=>s.name)
    assert.deepEqual(zonesOf(w.id).flatMap(z=>z.places.map(p=>p[0])).sort(),[...starts].sort(),w.id)
  }
})
test('La llegada solo vale para su mapa, una vez y por poco tiempo',()=>{
  const now=1e12,text=o=>JSON.stringify({map:'brava',place:'Llafranc',boat:'oceanis',at:now,...o})
  assert.equal(readArrival(text(),'brava',now+5000).place,'Llafranc')
  assert.equal(readArrival(text(),'rias',now),undefined)
  assert.equal(readArrival(text(),'brava',now+3600000),undefined)
  assert.equal(readArrival(text({place:7}),'brava',now),undefined)
  assert.equal(readArrival(text({launch:1.5}),'brava',now).launch,undefined)
  assert.equal(readArrival('null','brava',now),undefined)
  assert.equal(readArrival('{','brava',now),undefined)
  assert.equal(readArrival(null),undefined)
})
test('Las travesías conservan la clave de siempre',()=>{
  assert.equal(voyageKeyOf('rias'),'ria-travesia')
  assert.equal(voyageKeyOf('creus'),'ria-travesia-creus')
})
