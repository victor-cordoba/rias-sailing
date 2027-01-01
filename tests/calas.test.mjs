import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {farField} from '../src/far-field.ts'
import {creus} from '../src/world-creus.ts'
import {Kit} from '../src/cadaques-kit.ts'
import {house,unpack} from '../src/cadaques-houses.ts'
import {crowns,joncols,montjoi} from '../src/calas.ts'
import {beachGear,boathouse,bulli,buoys,coves,cypresses,general,hotel,inCove,readCrowns} from '../src/calas-site.ts'
import {readTrees} from '../src/real-trees.ts'

const file=name=>readFileSync(new URL('../public/geodata/creus/'+name,import.meta.url))
const exact=name=>new Uint8Array(file(name)).buffer
const {height}=await farField(new Uint8Array(file('relieve.bin')),file('finos.txt').toString(),creus.crags.map(c=>new Uint8Array(file(c.name+'.bin'))))
const houses=JSON.parse(file('calas.json')).casas.map(unpack)

test('Las dos calas llevan relieve propio, el mismo que declara el mapa',()=>{
  for(const c of coves){
    const k=creus.crags.find(q=>q.name===c.name)
    assert.deepEqual([k.x,k.z,k.w,k.d],[c.x,c.z,c.w,c.d])
  }
})
test('Cada casa de Montjoi y Jóncols está en tierra y se levanta entera',()=>{
  assert.ok(houses.length>40)
  const kit=new Kit()
  for(const h of houses){
    const [x,z]=h.plan[0]
    assert.equal(h.sides.length,h.plan.length)
    assert.ok(inCove(x,z)&&height(x,z)>1&&h.top-height(x,z)<12,h.plan[0].join())
    house(kit,h,height)
  }
  montjoi(kit,height);joncols(kit,height)
  assert.ok([...kit.pos,...kit.nor,...kit.st].every(Number.isFinite))
  assert.ok(Math.max(...[...kit.base,...kit.fine].slice(0,1e5))<kit.pos.length/3)
  assert.ok((kit.base.length+kit.fine.length)/3<30000,'triángulos: '+(kit.base.length+kit.fine.length)/3)
})
test('elBulli, el hotel y la caseta pisan tierra, y las boyas flotan',()=>{
  for(const [x,z] of [...bulli.wings.flat(),...bulli.hall,...general,...boathouse,[hotel.x,hotel.z],...cypresses])assert.ok(height(x,z)>1,x+','+z)
  assert.ok(buoys.length>10)
  for(const [x,z] of buoys)assert.equal(height(x,z),0,x+','+z)
  const gear=beachGear(height)
  assert.ok(gear.length>12)
  for(const g of gear)assert.ok(g.y<3.7&&inCove(g.x,g.z))
})
test('Las copas medidas sustituyen a las estimadas, sin árboles dobles',()=>{
  const list=readCrowns(exact('calas-copas.bin'))
  assert.ok(list.length>2500&&list.length<6000)
  assert.ok(crowns(list,height).count>list.length*.95)
  for(const t of ['2-3','3-3','2-4','3-4'])assert.ok(readTrees(exact('arboles-'+t+'.bin'),t,()=>5).every(p=>!inCove(p.x,p.z)),t)
})
test('Las dos salidas miran a su playa, con agua por delante',()=>{
  for(const [name,x,z] of [['Cala Montjoi',-4690,3745],['Cala Jóncols',-2560,3530]]){
    const s=creus.starts.find(q=>q.name===name),turn=(Math.atan2(x-s.x,s.z-z)*180/Math.PI+360)%360
    assert.ok(Math.abs(turn-s.look)<8,name+' mira a '+turn)
    for(let d=0;d<200;d+=10)assert.equal(height(s.x+Math.sin(turn*Math.PI/180)*d,s.z-Math.cos(turn*Math.PI/180)*d),0,name)
  }
})
