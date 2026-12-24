import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {aldanRafts,aldanFleet,aldanJetty,aldanPier,aldanPontoon,aldanQuays,aldanPads,onAldanWorks} from '../src/aldan.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))
const end=p=>({x:p.x+p.length*Math.sin(p.angle),z:p.z+p.length*Math.cos(p.angle)})

test('Aldán · las bateas flotan en la ría y no se pisan',()=>{
  assert.ok(aldanRafts.length>=100)
  const afloat=aldanRafts.filter(r=>height(r.x,r.z)===0)
  assert.ok(afloat.length>=aldanRafts.length-2,afloat.length+' a flote')
  for(const [i,a] of aldanRafts.entries())for(const b of aldanRafts.slice(i+1))
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>30,a.x+','+a.z)
})

test('Aldán · hay mar tras el espigón y al pie del muelle, y el muelle sigue en tierra',()=>{
  for(const [x,z] of [[-7785,-4285],[-7745,-4262],[-7712,-4215],[-7830,-4300]])assert.equal(height(x,z),0,x+','+z)
  for(const [x,z] of [[-7735,-4300],[-7690,-4215],[-7660,-4160],[-7650,-4050]])assert.ok(height(x,z)>.6,x+','+z)
})

test('Aldán · espigón, muelles y pantalán siguen la foto y las barcas quedan fuera',()=>{
  const head=end(aldanJetty),tip=end(aldanPontoon)
  assert.ok(Math.hypot(head.x+7813,head.z+4280)<6,'morro del espigón')
  assert.ok(Math.hypot(tip.x+7856,tip.z+3625)<6,'punta del pantalán')
  assert.equal(height(tip.x,tip.z),0)
  assert.ok(onAldanWorks(head.x,head.z)&&onAldanWorks(tip.x,tip.z)&&onAldanWorks(aldanPier.x,aldanPier.z))
  for(const q of aldanQuays)assert.ok(onAldanWorks(q.x+2*Math.cos(q.angle)+2*Math.sin(q.angle),q.z-2*Math.sin(q.angle)+2*Math.cos(q.angle)))
  assert.ok(!onAldanWorks(-7785,-4285)&&!onAldanWorks(-7800,-4150))
  const fleet=aldanFleet(height)
  assert.ok(fleet.length>=25&&fleet.length<=64,String(fleet.length))
  for(const [x,z,,size] of fleet){
    assert.equal(height(x,z),0,x+','+z)
    assert.ok(!onAldanWorks(x,z,size))
  }
  assert.ok(aldanPads.every(p=>height(p.x,p.z)>0))
})
