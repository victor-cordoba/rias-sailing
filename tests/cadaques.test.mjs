import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {farField} from '../src/far-field.ts'
import {creus} from '../src/world-creus.ts'
import {inQuarter} from '../src/cadaques.ts'
import {Kit} from '../src/cadaques-kit.ts'
import {house,unpack} from '../src/cadaques-houses.ts'
import {bastion,church,cypresses,daliHouse,grove,promenade} from '../src/cadaques-sights.ts'

const file=name=>readFileSync(new URL('../public/geodata/creus/'+name,import.meta.url))
const exact=name=>new Uint8Array(file(name)).buffer
const {height}=await farField(new Uint8Array(file('relieve.bin')),file('finos.txt').toString())
const data=JSON.parse(file('cadaques.json')),houses=data.casas.map(unpack)
const sound=kit=>{
  assert.ok(kit.pos.every(Number.isFinite)&&kit.nor.every(Number.isFinite)&&kit.st.every(Number.isFinite))
  assert.ok([...kit.base,...kit.fine].every(i=>i<kit.pos.length/3))
}

test('Las casas de Cadaqués traen planta, altura y lados completos',()=>{
  assert.ok(houses.length>1400)
  for(const h of houses){
    assert.equal(h.sides.length,h.plan.length)
    assert.ok(h.plan.length>=3&&h.plan.every(([x,z])=>inQuarter(x,z)||Math.hypot(x,z)<2200))
    const [x,z]=h.plan[0]
    assert.ok(h.top-height(x,z)<32&&h.top>2,h.plan[0].join())
  }
  // El frente marinero se reconoce por sus huecos: hace falta saber cuál es.
  assert.ok(houses.filter(h=>h.sides.includes('2')).length>250)
})
test('Cada casa se levanta sin puntos perdidos y mira hacia fuera',()=>{
  const kit=new Kit()
  for(const h of houses)house(kit,h,height)
  sound(kit)
  assert.ok(kit.pos.length/3<330000,'demasiados vértices: '+kit.pos.length/3)
  for(let i=0;i<kit.base.length;i+=30){
    const [a,b,c]=[0,1,2].map(k=>kit.pos.slice(3*kit.base[i-i%3+k],3*kit.base[i-i%3+k]+3)),n=kit.nor.slice(3*kit.base[i-i%3],3*kit.base[i-i%3]+3)
    const u=b.map((v,k)=>v-a[k]),w=c.map((v,k)=>v-a[k]),f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
    assert.ok(f[0]*n[0]+f[1]*n[1]+f[2]*n[2]>-1e-6)
  }
})
test('La iglesia manda sobre el pueblo y la casa de Dalí queda en su cala',()=>{
  const kit=new Kit(),mark=church(kit)
  bastion(kit);daliHouse(kit,height)
  for(const [top,deep,p] of data.ribas)promenade(kit,Array.from({length:p.length/2},(_,i)=>[p[2*i]/10,p[2*i+1]/10]),height,top,deep)
  sound(kit)
  const near=houses.filter(h=>Math.hypot(h.plan[0][0]-mark.x,h.plan[0][1]-mark.z)<90)
  assert.ok(near.length>50)
  assert.ok(Math.max(...near.map(h=>h.top))<mark.top-10)
  const spot=creus.landmarks.find(l=>l.name.startsWith('Casa de Dalí'))
  assert.ok(height(spot.x,spot.z)>2&&Math.hypot(spot.x-86,spot.z+908)<10)
})
test('Árboles en tierra y salidas con el agua libre',()=>{
  for(const [x,z] of cypresses)assert.ok(height(x,z)>.5,x+','+z)
  const trees=grove(exact('cadaques-arboles.bin'),height)
  assert.ok(trees.count>3000&&trees.count<14000)
  for(const s of creus.starts)for(const h of houses)assert.ok(Math.hypot(h.plan[0][0]-s.x,h.plan[0][1]-s.z)>40)
})
