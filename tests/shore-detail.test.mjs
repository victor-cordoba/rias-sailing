import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {readTrees} from '../src/real-trees.ts'
import {capes,ashore,shoreStones} from '../src/coast-rocks.ts'
import {homeTiles,isleTiles,rockTiles} from '../src/coast-tiles.ts'
import {sheets} from '../src/sheets.ts'
import {readRocks} from '../src/martino-stone.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const bin=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))

test('Arbolado real · cada sector tiene el suyo, en tierra y con alturas creíbles',async()=>{
  const files=(await readdir(new URL('../public/geodata/',import.meta.url))).filter(f=>f.startsWith('arboles-')&&f.endsWith('.bin'))
  assert.deepEqual(files.map(f=>f.slice(8,-4)).sort(),[...sheets.flatMap(s=>s.trees),...isleTiles].sort())
  let total=0
  for(const key of homeTiles){
    const trees=readTrees(await bin('arboles-'+key+'.bin'),key,height)
    total+=trees.length
    for(const t of trees)assert.ok(t.y>.3&&t.h>=3.2&&t.h<52&&t.w>4&&t.w<140,key+' '+JSON.stringify(t))
  }
  assert.ok(total>250000&&total<400000,String(total))
  assert.throws(()=>readTrees(new ArrayBuffer(16),'3-5',height),/Arbolado/)
})

test('Rocas de la orilla · junto a tierra, a poca cota y fuera de los cabos',async()=>{
  const pieces=readRocks(await bin('martino-rocas.bin'))
  let total=0
  for(const key of rockTiles){
    const stones=shoreStones(await bin('rocas-'+key+'.bin'),key,height,pieces)
    total+=stones.length
    for(const s of stones){
      assert.ok(s.r>=1.5&&s.r<=6.1&&Number.isFinite(s.y)&&s.y<40,key+' '+JSON.stringify(s))
      assert.ok(!capes.some(([w,n,e,b])=>s.x>w&&s.x<e&&s.z>n&&s.z<b))
    }
  }
  assert.ok(total>12000,String(total))
  assert.throws(()=>shoreStones(new ArrayBuffer(16),'3-5',height,pieces),/Rocas/)
})

test('las piedras de la orilla no asoman donde el barco navega', () => {
  // Land lies to the west of x = 0.
  const height = x => x < 0 ? Math.min(6, -x) : 0
  const moved = ashore(3, 0, 4, height)
  assert.ok(moved.x <= -3.2 && moved.x > -6, String(moved.x))
  assert.deepEqual(ashore(-20, 5, 4, height), {x: -20, z: 5})
  assert.equal(ashore(60, 0, 4, height), undefined)
})
