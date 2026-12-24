import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {panxonMole,panxonFleet,onPanxonMole,temple,marina,panxonPads} from '../src/panxon.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))
const head={x:panxonMole.x+panxonMole.length*Math.sin(panxonMole.angle),z:panxonMole.z+panxonMole.length*Math.cos(panxonMole.angle)}

test('Panxón · bajo el dique hay mar y el puerto sigue en tierra',()=>{
  // The flat shelf of the coarse relief is water again on both sides.
  for(const [x,z] of [[head.x,head.z],[-7960,11350],[-8020,11380],[-8060,11360],[-7930,11330]])assert.equal(height(x,z),0,x+','+z)
  // The club, the apron and the rocky point to the west stay dry.
  for(const [x,z] of [[-8007,11288],[-7990,11240],[-8040,11300]])assert.ok(height(x,z)>.6,x+','+z)
})

test('Panxón · el dique sigue su trazado y las barcas flotan fuera de él',()=>{
  assert.ok(onPanxonMole(panxonMole.x,panxonMole.z)&&onPanxonMole(head.x,head.z)&&onPanxonMole(panxonMole.x,panxonMole.z-panxonMole.root+1))
  assert.ok(!onPanxonMole(-7900,11330)&&!onPanxonMole(-8060,11380))
  assert.ok(Math.hypot(head.x+7933,head.z-11394)<8,'morro donde lo enseña la foto')
  const fleet=panxonFleet(height)
  assert.ok(fleet.length>=20&&fleet.length<=34)
  for(const [x,z,,size] of fleet){
    assert.equal(height(x,z),0,x+','+z)
    assert.ok(!onPanxonMole(x,z,size))
  }
})

test('Panxón · el templo y el monumento pisan tierra y apartan las casas',()=>{
  assert.ok(height(temple.x,temple.z)>8)
  // The monument crowns Monteferro.
  assert.ok(height(marina.x,marina.z)>130)
  for(const p of [temple,marina])assert.ok(panxonPads.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r))
})
