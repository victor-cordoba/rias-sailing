import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {brava} from '../src/world-brava.ts'
import {farField} from '../src/far-field.ts'
import {crowd} from '../src/beach-people.ts'
import {unpack} from '../src/cadaques-houses.ts'
import {beaches,bravaPads,hauled,huts,inBrava,jetties,moli,sebastia,towns,voltes} from '../src/brava-site.ts'

// Costa Brava, de las Medes a Palamós.
const at=name=>new URL('../public/geodata/brava/'+name,import.meta.url)
const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'),
  await Promise.all(brava.crags.map(async c=>new Uint8Array(await readFile(at(c.name+'.bin'))))))
const {height}=field

test('Las peñas de 2 m caen en la rejilla y traen su foto de lejos',async()=>{
  for(const [i,c] of brava.crags.entries()){
    for(const v of [c.x,c.z,c.w,c.d])assert.ok(v%32===0,c.name)
    const g=field.crags[i]
    assert.deepEqual([g.x0,g.z0,g.step],[c.x,c.z,2],c.name)
    assert.ok((await readFile(at(c.name+'-lejos.webp'))).length>60,c.name)
  }
})
test('Cada pueblo lleva sus casas reales, en su caja y con las mismas cajas que el guion',async()=>{
  const lists=JSON.parse(await readFile(at('pueblos.json'),'utf8'))
  assert.deepEqual(JSON.parse(await readFile(new URL('../scripts/mapas/brava-cajas.json',import.meta.url),'utf8')),towns)
  for(const [name,list] of Object.entries(lists)){
    assert.ok(list.length>=30,name)
    for(const h of list.map(unpack)){
      const x=h.plan.reduce((s,p)=>s+p[0],0)/h.plan.length,z=h.plan.reduce((s,p)=>s+p[1],0)/h.plan.length
      assert.ok([0,20,-20].some(a=>[0,20,-20].some(b=>inBrava(x+a,z+b))),name);assert.equal(h.sides.length,h.plan.length);assert.ok(h.top>1&&h.top<160,name)
    }
  }
})
test('Las casas tienen la altura medida, no la de reserva de seis metros',async()=>{
  for(const [name,list] of Object.entries(JSON.parse(await readFile(at('pueblos.json'),'utf8')))){
    const spare=list.map(unpack).filter(h=>{
      const x=h.plan.reduce((s,p)=>s+p[0],0)/h.plan.length,z=h.plan.reduce((s,p)=>s+p[1],0)/h.plan.length
      return Math.abs(h.top-height(x,z)-6)<.35
    })
    assert.ok(spare.length<list.length*.25,`${name}: ${spare.length} de ${list.length}`)
  }
})
test('Hay gente y sombrillas en la arena de cada playa, y bañistas en el agua',()=>{
  for(const b of beaches){
    const {folk,cloths}=crowd(b,height),ashore=folk.filter(p=>!p.afloat)
    assert.ok(ashore.length>=b.people*.5,`${b.name}: ${ashore.length} de ${b.people}`)
    // Una toalla de la orilla puede asomar un palmo al agua.
    assert.ok(ashore.filter(p=>height(p.x,p.z)>0).length>ashore.length*.94,b.name)
    for(const p of folk)if(p.afloat)assert.ok(!(height(p.x,p.z)>0),b.name)
    assert.ok(cloths.length,b.name)
  }
})
test('Las barcas varadas, las casetas y los arcos pisan tierra; los embarcaderos llegan al agua',()=>{
  const dry=hauled.filter(([x,z])=>height(x,z)>.3)
  assert.ok(dry.length>hauled.length*.85,`${dry.length} de ${hauled.length}`)
  for(const [x,z] of [...huts,...voltes.flat()])assert.ok(height(x,z)>.5,`${x},${z}`)
  for(const {p} of jetties){const ends=[height(p[0],p[1]),height(p[2],p[3])];assert.ok(Math.min(...ends)===0,p.join())}
})
test('Faros y edificios propios están en tierra y nadie sale encima',()=>{
  assert.ok(height(sebastia.x,sebastia.z)>140&&height(moli.x,moli.z)>8)
  for(const p of bravaPads()){
    assert.ok(height(p.x,p.z)>1,`${p.x},${p.z}`)
    for(const s of brava.starts)assert.ok(Math.hypot(s.x-p.x,s.z-p.z)>60,s.name)
  }
})
