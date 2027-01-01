import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField,joinSheets,sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {bateas,northRafts} from '../src/norte/bateas.ts'
import {starts} from '../src/navigation.ts'
import {aldanRafts} from '../src/aldan.ts'

const geo=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const south=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))
const height=joinSheets([south,await sheetField(await geo(norte.relief),await Promise.all(norte.patches.map(geo)))])

test('Bateas · las de las dos rías, a flote y sin pisarse',()=>{
  const arousa=northRafts.filter(r=>r.z<-22500).length
  assert.ok(arousa>2400&&northRafts.length-arousa>200,arousa+' de '+northRafts.length)
  for(const r of northRafts){
    assert.equal(height(r.x,r.z),0,r.x+','+r.z)
    assert.ok(r.length>=18&&r.length<=33&&r.width>=14&&r.width<=24.5)
  }
  const row=[...northRafts,...aldanRafts].sort((a,b)=>a.x-b.x)
  for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length&&row[j].x-row[i].x<16;j++)
    assert.ok(Math.hypot(row[i].x-row[j].x,row[i].z-row[j].z)>=16,row[i].x+','+row[i].z)
})

test('Bateas · ninguna salida cae encima de una',()=>{
  for(const s of starts)for(const r of northRafts)assert.ok(Math.hypot(s.x-r.x,s.z-r.z)>45,s.name)
})

test('Bateas · cada una frena el barco una sola vez y se dibuja con pocas piezas',()=>{
  let solids=0,far=0,near=0
  const site={solid:()=>solids++,put:(...a)=>a[7]?near++:far++}
  for(const zone of bateas){
    assert.ok(zone.works&&!zone.starts.length)
    zone.works(()=>site,height)
  }
  assert.equal(solids,northRafts.length)
  assert.equal(far,3*northRafts.length)
  assert.ok(near<17*northRafts.length)
})
