import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {bravasur} from '../src/world-bravasur.ts'
import {farField} from '../src/far-field.ts'
import {crowd} from '../src/beach-people.ts'
import {unpack} from '../src/cadaques-houses.ts'
import {awnings,beaches,bravaSurPads,farTossa,hauled,huts,inBravaSur,jetties,monestir,plaja,towers,towns,wall} from '../src/brava-sur-site.ts'

// Costa Brava, de Palamós a Blanes.
const at=name=>new URL('../public/geodata/bravasur/'+name,import.meta.url)
const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'),
  await Promise.all(bravasur.crags.map(async c=>new Uint8Array(await readFile(at(c.name+'.bin'))))))
const {height}=field

test('Las peñas de 2 m caen en la rejilla y traen su foto de lejos',async()=>{
  for(const [i,c] of bravasur.crags.entries()){
    for(const v of [c.x,c.z,c.w,c.d])assert.ok(v%32===0,c.name)
    const g=field.crags[i]
    assert.deepEqual([g.x0,g.z0,g.step],[c.x,c.z,2],c.name)
    assert.ok((await readFile(at(c.name+'-lejos.webp'))).length>60,c.name)
  }
})
test('Cada pueblo lleva sus casas reales, en su caja y con las mismas cajas que el guion',async()=>{
  const lists=JSON.parse(await readFile(at('pueblos.json'),'utf8'))
  assert.deepEqual(JSON.parse(await readFile(new URL('../scripts/mapas/bravasur-cajas.json',import.meta.url),'utf8')),towns)
  for(const [name,list] of Object.entries(lists)){
    assert.ok(list.length>=30,name)
    for(const h of list.map(unpack)){
      const x=h.plan.reduce((s,p)=>s+p[0],0)/h.plan.length,z=h.plan.reduce((s,p)=>s+p[1],0)/h.plan.length
      assert.ok([0,45,-45,90,-90].some(a=>[0,45,-45,90,-90].some(b=>inBravaSur(x+a,z+b))),name);assert.equal(h.sides.length,h.plan.length);assert.ok(h.top>1&&h.top<160,name)
    }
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
test('Las barcas varadas, las casetas y las terrazas pisan tierra; las pasarelas llegan al agua',()=>{
  const dry=hauled.filter(([x,z])=>height(x,z)>.3)
  assert.ok(dry.length>hauled.length*.85,`${dry.length} de ${hauled.length}`)
  for(const [x,z] of huts.flat())assert.ok(height(x,z)>.5,`${x},${z}`)
  for(const [a,b,c,d] of awnings)assert.ok(height(a,b)>.5&&height(c,d)>.5,`${a},${b}`)
  for(const {p} of jetties){const ends=[height(p[0],p[1]),height(p[2],p[3])];assert.ok(Math.min(...ends)===0,p.join())}
})
test('La muralla y las torres de Tossa asoman sobre el terreno, y ninguna casa las pisa',async()=>{
  for(const [x,z,top] of wall)assert.ok(height(x,z)>2&&top>height(x,z),`${x},${z}: ${top} y ${height(x,z)}`)
  for(const [x,z,top,r] of towers)assert.ok(top-height(x,z)>8,`${x},${z} ${r}`)
  const {tossa}=JSON.parse(await readFile(at('pueblos.json'),'utf8'))
  for(const h of tossa.map(unpack)){
    const x=h.plan.reduce((s,p)=>s+p[0],0)/h.plan.length,z=h.plan.reduce((s,p)=>s+p[1],0)/h.plan.length
    for(const t of towers)assert.ok(Math.hypot(t[0]-x,t[1]-z)>3,`${x},${z}`)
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
test('Faro, castillos y monasterio están en tierra y nadie sale encima',()=>{
  assert.ok(height(farTossa.x,farTossa.z)>50&&height(plaja.x,plaja.z)>12)
  for(const {plan,eaves} of monestir)for(const [x,z] of plan)assert.ok(eaves-height(x,z)>8,`${x},${z}`)
  for(const p of bravaSurPads()){
    assert.ok(height(p.x,p.z)>1,`${p.x},${p.z}`)
    for(const s of bravasur.starts)assert.ok(Math.hypot(s.x-p.x,s.z-p.z)>60,s.name)
  }
})
