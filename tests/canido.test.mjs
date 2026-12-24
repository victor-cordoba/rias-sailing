import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {elbow,head,root,slip,onMole} from '../src/canido-site.ts'
import {canidoMoorings} from '../src/canido.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))

test('Canido · la dársena es mar y la explanada sigue en tierra',()=>{
  // Water inside the elbow, off the head and where the old mound stood.
  for(const [x,z] of [[-6020,5500],[-5990,5520],[-5990,5430],[-6090,5480],[-6060,5460],[-5960,5500]])assert.equal(height(x,z),0,x+','+z)
  // The esplanade behind the quay and the top of the slip stay dry.
  for(const [x,z] of [[-5990,5585],[-5960,5590],[slip.x,slip.top+12]])assert.ok(height(x,z)>1.2,x+','+z)
  // The slip runs into the water.
  assert.equal(height(slip.x,slip.toe-6),0)
})

test('Canido · el dique sigue su trazado y las barcas flotan fuera de él',()=>{
  for(const p of [elbow,head,root])assert.ok(onMole(p.x,p.z))
  assert.ok(!onMole(-6000,5500)&&!onMole(-6090,5480))
  const arms=[head,root].map(p=>Math.hypot(p.x-elbow.x,p.z-elbow.z))
  for(const l of arms)assert.ok(l>55&&l<80)
  for(const [x,z,,size] of canidoMoorings){
    assert.equal(height(x,z),0,x+','+z)
    assert.ok(!onMole(x,z,size))
    for(const [u,v] of canidoMoorings)assert.ok((u===x&&v===z)||Math.hypot(u-x,v-z)>9)
  }
})
