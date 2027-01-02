import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {maresme} from '../src/world-maresme.ts'
import {barcelona} from '../src/world-barcelona.ts'
import {garraf} from '../src/world-garraf.ts'
import {daurada} from '../src/world-daurada.ts'
import {dauradasur} from '../src/world-dauradasur.ts'
import {delta} from '../src/world-delta.ts'
import {farField} from '../src/far-field.ts'
import {crowd} from '../src/beach-people.ts'
import {unpack} from '../src/cadaques-houses.ts'
import * as M from '../src/maresme-site.ts'
import * as B from '../src/barcelona-site.ts'
import * as G from '../src/garraf-site.ts'
import * as D from '../src/daurada-site.ts'
import * as S from '../src/dauradasur-site.ts'
import * as E from '../src/delta-site.ts'
import * as SP from '../src/dauradasur-playas.ts'
import * as EP from '../src/delta-playas.ts'
import {berths} from '../src/quays.ts'
import * as GP from '../src/garraf-playas.ts'
import * as DP from '../src/daurada-playas.ts'
import * as MP from '../src/maresme-playas.ts'
import * as BP from '../src/barcelona-playas.ts'

// El Maresme, Barcelona, el Garraf, la Costa Daurada y el Delta, de la Tordera al Sénia.
// Andenes y torres que tiene cada uno: al sur de Tarragona la vía va por dentro y hay pocas torres.
const fewer={dauradasur:[4,2],delta:[2,0]}
for(const [far,site,sand,pads] of [[maresme,M,MP,M.maresmePads()],[barcelona,B,BP,B.barcelonaPads()],[garraf,G,GP,G.garrafPads()],[daurada,D,DP,D.dauradaPads()],[dauradasur,S,SP,S.dauradasurPads()],[delta,E,EP,E.deltaPads()]]){
  const at=name=>new URL('../public/geodata/'+far.id+'/'+name,import.meta.url),json=async n=>JSON.parse(await readFile(at(n),'utf8'))
  const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'),
    await Promise.all(far.crags.map(async c=>new Uint8Array(await readFile(at(c.name+'.bin')))))),{height}=field
  const centre=h=>h.plan.reduce((s,p)=>[s[0]+p[0]/h.plan.length,s[1]+p[1]/h.plan.length],[0,0])

  test(far.name+': los puertos a 2 m caen en la rejilla y traen su foto',async()=>{
    for(const [i,c] of far.crags.entries()){
      for(const v of [c.x,c.z,c.w,c.d])assert.ok(v%32===0,c.name)
      const g=field.crags[i];assert.deepEqual([g.x0,g.z0,g.step],[c.x,c.z,2],c.name)
      assert.ok((await readFile(at(c.name+'.webp'))).length>1000,c.name)
    }
  })
  test(far.name+': cada pueblo lleva sus casas, con altura medida y en las cajas del guion',async()=>{
    assert.deepEqual(JSON.parse(await readFile(new URL(`../scripts/mapas/${far.id}-cajas.json`,import.meta.url),'utf8')),site.towns)
    for(const [name,list] of Object.entries(await json('pueblos.json'))){
      const [a,b,c,d]=site.towns[name],all=list.map(unpack);assert.ok(all.length>=30,name)
      for(const h of all){const [x,z]=centre(h);assert.ok(x>a-90&&x<c+90&&z>b-90&&z<d+90,name);assert.equal(h.sides.length,h.plan.length);assert.ok(h.top>1&&h.top<170,name)}
      const spare=all.filter(h=>Math.abs(h.top-height(...centre(h))-6)<.35).length
      assert.ok(spare<all.length*.3,`${name}: ${spare} de ${all.length}`)
    }
  })
  test(far.name+': gente y sombrillas en la arena de cada playa, y bañistas en el agua',()=>{
    for(const b of sand.beaches){
      const {folk}=crowd(b,height),ashore=folk.filter(p=>!p.afloat)
      assert.ok(ashore.length>=b.people*.5,`${b.name}: ${ashore.length} de ${b.people}`)
      assert.ok(ashore.filter(p=>height(p.x,p.z)>0).length>ashore.length*.94,b.name)
      for(const p of folk)if(p.afloat)assert.ok(!(height(p.x,p.z)>0),b.name)
    }
    const dry=sand.hauled.filter(([x,z])=>height(x,z)>.3).length
    assert.ok(dry>sand.hauled.length*.85,`${dry} de ${sand.hauled.length}`)
  })
  test(far.name+': los edificios conocidos pisan tierra y nadie sale encima',()=>{
    for(const p of pads){
      assert.ok(height(p.x,p.z)>.5,`${p.x},${p.z}`)
      for(const s of far.starts)assert.ok(Math.hypot(s.x-p.x,s.z-p.z)>60,s.name)
    }
  })
  test(far.name+': los trenes están sobre la vía y los andenes, en tierra',async()=>{
    const vias=await json('vias.json'),{andenes,torres}=await json('frente.json')
    const [halts,towers]=fewer[far.id]??[20,4]
    assert.ok(Object.values(vias).flat().length>(fewer[far.id]?5:10)&&andenes.length>=halts&&torres.length>=towers)
    for(const [x,z] of site.trains)assert.ok(height(x,z)>.5,`${x},${z}`)
  })
  if(site.fishing)test(far.name+': los pesqueros flotan y no estorban a quien sale',()=>{
    const boats=berths(site.fishing,height)
    assert.ok(boats.length>=20,String(boats.length))
    for(const b of boats)for(const s of far.starts)assert.ok(Math.hypot(s.x-b.x,s.z-b.z)>40,s.name)
  })
  if(site.farms)test(far.name+': las muscleras están en el agua de las dos bahías y dejan paso a las salidas',()=>{
    assert.ok(site.farms.length>100)
    for(const [x,z,turn,l,w] of site.farms){
      for(const q of [-.45,0,.45])assert.ok(!(height(x+Math.sin(turn)*l*q,z+Math.cos(turn)*l*q)>0),`${x},${z}`)
      for(const s of far.starts)assert.ok(Math.hypot(s.x-x,s.z-z)>l/2+w+30,`${s.name}: ${x},${z}`)
    }
  })
}

test('Seis mapas llevan agua de puerto y los demás siguen con la suya',async()=>{
  const {worlds}=await import('../src/world.ts')
  assert.deepEqual(worlds.filter(w=>w.water!==undefined).map(w=>w.id),['maresme','barcelona','garraf','daurada','dauradasur','delta'])
  for(const w of worlds)if(w.water!==undefined){
    assert.ok(w.water>0&&w.water<1,w.id)
    // PNG: ancho y alto en la cabecera, 32 m por píxel de todo el mapa.
    const png=await readFile(new URL(`../public/geodata/${w.id}/turbia.png`,import.meta.url))
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w.bounds.width/32,w.bounds.depth/32],w.id)
  }
})
test('El hormigón cubre muelles y calles llanas, nunca la arena de una playa',async()=>{
  const {pavedAt}=await import('../src/harbour-floor.ts')
  const width=60,rows=60,at=(i,j)=>j*width+i
  const sand=SP.beaches[0].sand,x0=Math.round(sand[0][0])-60,z0=Math.round(sand[0][1])-60
  const surface=new Float32Array(width*rows).fill(2)
  for(let j=0;j<rows;j++)for(let i=0;i<20;i++)surface[at(i,j)]=-3
  const grid={surface,width,rows,x0,z0,step:2,east:x0+2*(width-1),south:z0+2*(rows-1)}
  const bare=pavedAt(grid,'eivissa'),own=pavedAt(grid,'dauradasur')
  assert.equal(bare[at(40,30)],255);assert.equal(bare[at(10,30)],0)
  const {within}=await import('../src/beach-people.ts')
  let beach=0
  for(let j=5;j<rows-5;j++)for(let i=25;i<width-5;i++)if(within(sand,x0+2*i,z0+2*j)){beach++;assert.equal(own[at(i,j)],0)}
  assert.ok(beach>20)
})
