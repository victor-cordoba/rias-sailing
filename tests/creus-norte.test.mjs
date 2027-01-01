import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {creus} from '../src/world-creus.ts'
import {farField} from '../src/far-field.ts'
import {readBeasts} from '../src/creus-norte.ts'
import {barracks,beasts,church,hall,quays,tower} from '../src/creus-site.ts'

const at=name=>new URL('../public/geodata/creus/'+name,import.meta.url)
const bytes=async name=>new Uint8Array(await readFile(at(name)))
const field=await farField(await bytes('relieve.bin'),await readFile(at('finos.txt'),'utf8'),
  await Promise.all(creus.crags.map(c=>bytes(c.name+'.bin'))))

test('Cada roca de 2 m ocupa el sitio que dice el mapa y tiene foto',async()=>{
  for(const [i,c] of creus.crags.entries()){
    const g=field.crags[i]
    assert.deepEqual([g.x0,g.z0,g.east-g.x0,g.south-g.z0],[c.x,c.z,c.w,c.d],c.name)
    assert.ok((await bytes(c.name+'.webp')).length>10000,c.name)
  }
})
test('La roca no da saltos en su borde',()=>{
  for(const c of creus.crags)for(let t=0;t<=1;t+=.02){
    // A cliff may climb across the edge: a jump is what stays when looked at from close.
    const x=c.x+t*c.w,z=c.z+t*c.d
    for(const [a,b,i,j] of [[x,c.z,0,1],[x,c.z+c.d,0,1],[c.x,z,1,0],[c.x+c.w,z,1,0]])
      assert.ok(Math.abs(field.height(a-i*.1,b-j*.1)-field.height(a+i*.1,b+j*.1))<1,c.name+' '+[a,b])
  }
})
test('El faro, los cuarteles y la iglesia pisan tierra a su altura',()=>{
  for(const [p,top] of [[tower,tower.roof],[barracks,barracks.top],[church,church.ridge]]){
    const y=field.height(p.x,p.z)
    assert.ok(y>3&&y<top&&y>top-25,[y,top].join(' < '))
  }
  const light=creus.beacons.find(b=>b.look==='own')
  assert.ok(Math.hypot(light.x-tower.x,light.z-tower.z)<1)
})
test('Las rocas de Tudela están enteras y en seco',async()=>{
  const pieces=readBeasts((await bytes('animales.bin')).buffer)
  assert.equal(pieces.length,beasts.length)
  for(const [i,p] of pieces.entries()){
    const b=beasts[i],count=p.position.length/3
    assert.ok(field.height(b.x,b.z)>2,b.name)
    assert.ok(p.position.every(Number.isFinite)&&p.index.every(n=>n<count),b.name)
  }
})
test('Por fuera de los muelles de Port de la Selva hay agua',()=>{
  for(const q of quays)assert.ok(q.line.every(p=>p.every(Number.isFinite))&&q.top>0&&q.top<6)
  assert.ok(field.height(hall.plan[0][0]+20,hall.plan[0][1]+10)>0)
  // The mouth of the harbour and the run from the open bay.
  const s=creus.starts.find(s=>s.name==='Port de la Selva')
  for(let t=0;t<=1;t+=.05)assert.equal(field.height(s.x+t*(-7050-s.x),s.z+t*(-6000-s.z)),0)
})
