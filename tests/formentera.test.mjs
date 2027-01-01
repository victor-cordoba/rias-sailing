import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import * as site from '../src/formentera-site.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url)
const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'))
const {height}=field
const buffer=async name=>{const b=await readFile(at(name));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}

test('Los faros, la torre y el molino pisan tierra y su luz sale de la torre',()=>{
  for(const [name,p] of Object.entries({penjats:site.penjats,pou:site.pou,torre:site.watchtower,savina:site.savinaLight}))
    assert.ok(height(p.x,p.z)>0,name+' está en el agua')
  // Tagomago y sa Conillera se prueban en norte-este.test.mjs; La Mola y Barbaria, en sur.test.mjs.
  const own=eivissa.beacons.filter(b=>b.look==='own'&&b.z<22000&&!['Tagomago','Sa Conillera'].includes(b.name))
  assert.equal(own.length,3)
  for(const b of own)assert.ok([site.penjats,site.pou,site.savinaLight].some(p=>Math.hypot(p.x-b.x,p.z-b.z)<4),b.name)
})

test('Palmeras y sombrillas van en tierra; barcos y balizas, en el agua',()=>{
  const umbrellas=site.parasols(height),moored=site.berths(height)
  assert.ok(umbrellas.length>20&&moored.length>20)
  for(const [x,z] of [...site.palms,...umbrellas])assert.ok(height(x,z)>0,`${x},${z} está en el agua`)
  // El relieve de 8 m se come un palmo de agua junto al muelle, donde atracan los barcos de línea.
  for(const b of [...site.marks,site.fastShip,...moored])assert.equal(height(b.x,b.z),0,`${b.x},${b.z} está en tierra`)
  for(const b of site.ferries)assert.ok(height(b.x,b.z)<.5,`${b.x},${b.z} está en tierra`)
})

test('Los obstáculos son válidos y dejan libres las salidas',()=>{
  const obstacles=site.siteObstacles(site.berths(height))
  assert.ok(obstacles.length>0)
  for(const o of obstacles){
    assert.ok([o.x,o.z,o.radius].every(Number.isFinite)&&o.radius>0)
    for(const s of eivissa.starts)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>o.radius+15,s.name)
  }
})

test('Las sabinas se leen enteras y están en tierra',async()=>{
  const bushes=site.readBushes(await buffer('sabinas.bin'))
  assert.ok(bushes.length>10000)
  assert.ok(bushes.every(b=>b.r>0&&b.r<12))
  const wet=bushes.filter(b=>height(b.x,b.z)<=0).length
  assert.ok(wet<bushes.length*.01,wet+' sabinas en el agua')
})
