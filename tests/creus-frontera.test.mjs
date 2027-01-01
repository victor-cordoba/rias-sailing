import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as W from '../src/world-creus.ts'
import {bridge,capLight,cemetery,frontierPads,parish,passage,querroig,ship,station} from '../src/creus-frontera-site.ts'

const far=Object.values(W).find(v=>v?.starts)
const at=([x,z])=>x>=far.bounds.x&&x<far.bounds.x+far.bounds.width&&z>=far.bounds.z&&z<far.bounds.z+far.bounds.depth

test('El mapa crece al norte sin mover lo que ya había',()=>{
  assert.deepEqual(far.net,{x:-16384,z:-12288})
  assert.equal(far.bounds.z+far.bounds.depth,8192)
  assert.equal((far.net.z-far.bounds.z)%4096,0)
  for(const t of ['1-n1','1-n2','1-0'])assert.ok(far.tiles.includes(t),t)
})
test('Las salidas de antes conservan su número',()=>{
  const names=far.starts.map(s=>s.name)
  assert.equal(names.indexOf('Ante el Cap de Creus'),11)
  assert.deepEqual(names.slice(12),['Platja de Grifeu','Colera','Portbou','Cerbère'])
})
test('Lo construido en la frontera cabe en el mapa y aparta las casas generales',()=>{
  for(const p of [...cemetery,...ship,passage.from,passage.to,bridge.from,bridge.to,[station.x,station.z],[parish.x,parish.z],[capLight.x,capLight.z],[querroig.x,querroig.z]])assert.ok(at(p),p.join())
  const pads=frontierPads(),covered=(x,z)=>pads.some(p=>Math.hypot(p.x-x,p.z-z)<p.r)
  for(const v of [-75,0,75])assert.ok(covered(station.hall.x+v*Math.sin(station.turn),station.hall.z+v*Math.cos(station.turn)))
  assert.ok(covered(parish.tower.x,parish.tower.z))
  const length=Math.hypot(bridge.to[0]-bridge.from[0],bridge.to[1]-bridge.from[1])
  assert.ok(length>186&&length<193,String(length))
})
test('El faro del cabo se dibuja una vez y las fuentes francesas están citadas',async()=>{
  const light=far.beacons.find(b=>b.name==='Cap Cerbère')
  assert.equal(light.look,'own');assert.equal(light.x,capLight.x)
  assert.match(await readFile(new URL('../public/FUENTES.txt',import.meta.url),'utf8'),/Licence Ouverte 2\.0/)
})
