import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField,joinSheets,sheetField} from '../src/height-field.ts'
import {sheets} from '../src/sheets.ts'
import {bateas,northRafts} from '../src/norte/bateas.ts'
import {starts} from '../src/navigation.ts'
import {aldanRafts} from '../src/aldan.ts'
import {zones} from '../src/norte/zones.ts'

const geo=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const south=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))
const height=joinSheets([south,...await Promise.all(sheets.filter(s=>s.relief).map(async s=>sheetField(await geo(s.relief),await Promise.all(s.patches.map(geo)))))])

test('Bateas · las de las tres rías, a flote y sin pisarse',()=>{
  const arousa=northRafts.filter(r=>r.z<-22500&&r.z>-50000).length,muros=northRafts.filter(r=>r.z<-50000).length
  assert.equal(muros,126)
  assert.ok(arousa>2400&&northRafts.length-arousa-muros>200,arousa+' de '+northRafts.length)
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

test('Bateas · ninguna obra de las otras zonas las pisa ni les cierra la calle',()=>{
  const cell=100,near=new Map(),key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell)
  for(const r of northRafts)for(const a of [-cell,0,cell])for(const b of [-cell,0,cell]){
    const k=key(r.x+a,r.z+b)
    near.has(k)?near.get(k).push(r):near.set(k,[r])
  }
  let walls=0
  const area=(x0,z0,a)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const solid=(u,v,w,d)=>{
      const n=Math.max(1,Math.ceil(Math.max(w,d)/10))
      walls++
      for(let i=0;i<=n;i++){
        const e=i/n-.5,p=at(u+(w>d?e*w:0),v+(w>d?0:e*d))
        for(const r of near.get(key(p.x,p.z))??[])
          assert.ok(Math.hypot(p.x-r.x,p.z-r.z)>30+Math.min(w,d)/2,Math.round(r.x)+','+Math.round(r.z))
      }
    }
    return {moor(){},put(){},beam(){},slope(){},facing(){},solid,at,quay:solid}
  }
  for(const zone of zones)if(!bateas.includes(zone))zone.works?.(area,height)
  assert.ok(walls>2000,walls+' piezas')
})
