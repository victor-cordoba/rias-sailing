import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {coastField,joinSheets,sheetField} from '../src/height-field.ts'
import {away,muros,norte,poniente,sheets,span,tileAt,tileCorner,tileKey,vigo} from '../src/sheets.ts'
import {zones} from '../src/norte/zones.ts'
import {beacons} from '../src/beacons.ts'
import {region} from '../src/region.ts'
import {starts} from '../src/navigation.ts'

const geo=name=>new URL('../public/geodata/'+name,import.meta.url)
const buffer=async name=>{const b=await readFile(geo(name));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const south=await coastField(await readFile(new URL('../src/vigo.b64',import.meta.url),'utf8'),
  (await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(n=>readFile(new URL('../src/'+n+'.b64',import.meta.url),'utf8')))).join('\n'))
const northern=sheets.filter(s=>s.relief)
const height=joinSheets([south,...await Promise.all(northern.map(async s=>sheetField(await buffer(s.relief),await Promise.all(s.patches.map(buffer)))))])
const far=p=>Math.min(...northern.map(s=>away(p.x,p.z,s)))

test('Láminas · comparten la red de teselas y cada sector tiene sus archivos',()=>{
  for(const key of ['0-0','3-n2','n1-n4']){
    const {x,z}=tileCorner(key)
    assert.equal(tileAt(x+1,z+1),key)
  }
  assert.equal(tileKey(-1,-4),'n1-n4')
  for(const sheet of sheets){
    for(const name of [sheet.atlas,sheet.seabed])assert.ok(existsSync(geo(name)),name)
    for(const [kind,keys] of [['.webp',sheet.photos],['casas',sheet.homes],['arboles',sheet.trees],['rocas',sheet.rocks]])for(const key of keys){
      const c=tileCorner(key)
      assert.ok(c.x>=sheet.x&&c.z>=sheet.z&&c.x<sheet.x+sheet.width&&c.z<sheet.z+sheet.depth,sheet.id+' '+key)
      assert.ok(existsSync(geo(kind==='.webp'?key+kind:kind+'-'+key+'.bin')),kind+' '+key)
    }
  }
})

test('Láminas · el sur no cambia y fuera del mapa no hay cota',()=>{
  for(const [x,z] of [[150,-60],[560,780],[-15192,-248],[-9568,10048],[7000,-9000]])assert.equal(height(x,z),south.height(x,z))
  assert.ok(Number.isNaN(height(-26000,0)))
  assert.ok(height(-28152,-35471)===0)
})

test('Láminas · la costura no abre escalones en la costa',()=>{
  const seam=vigo.z
  let shore=0
  for(let x=vigo.x+16;x<norte.x+norte.width;x+=8){
    const a=height(x,seam+2),b=height(x,seam-2)
    if(a>0||b>0)shore++
    assert.ok(Math.abs(a-b)<14,x+': '+a+' y '+b)
  }
  assert.ok(shore>100)
  // The same between Corrubedo and Muros, and with the strip of open sea.
  shore=0
  for(let x=poniente.x+16;x<norte.x+norte.width;x+=8){
    const a=height(x,norte.z+2),b=height(x,norte.z-2)
    if(x<muros.x+muros.width){
      if(a>0||b>0)shore++
      assert.ok(Math.abs(a-b)<14,x+': '+a+' y '+b)
    }
  }
  assert.ok(shore>100)
  for(let z=norte.z+8;z<norte.z+norte.depth;z+=64)for(const x of [norte.x-2,norte.x+2])assert.equal(height(x,z),0,x+','+z)
})

// A hull needs some room: water in a disc of 40 m, in cells of 64 m.
const cell=64,wet=(x,z)=>height(x,z)===0&&[[40,0],[-40,0],[0,40],[0,-40]].every(([a,b])=>height(x+a,z+b)===0)
test('Del náutico de Vigo se llega navegando a todas las salidas del norte',()=>{
  const key=(x,z)=>Math.round(x/cell)+','+Math.round(z/cell)
  const from=starts.find(p=>p.name==='Boca de la ría')
  const seen=new Set([key(from.x,from.z)]),queue=[[Math.round(from.x/cell),Math.round(from.z/cell)]]
  for(const [i,j] of queue)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const k=(i+a)+','+(j+b)
    if(seen.has(k)||!wet((i+a)*cell,(j+b)*cell))continue
    seen.add(k)
    queue.push([i+a,j+b])
  }
  for(const zone of zones)for(const s of zone.starts){
    assert.equal(height(s.x,s.z),0,s.name)
    assert.ok([-1,0,1].some(a=>[-1,0,1].some(b=>seen.has((Math.round(s.x/cell)+a)+','+(Math.round(s.z/cell)+b)))),s.name)
  }
})

test('Zonas · nombres únicos, faros con compás y todo dentro de la lámina o su borde',()=>{
  const all=[...zones.flatMap(z=>z.starts),...zones.flatMap(z=>z.landmarks)]
  assert.equal(new Set(starts.map(s=>s.name)).size,starts.length)
  for(const p of all)assert.ok(far(p)<600,p.name)
  assert.equal(new Set(beacons.map(b=>b.name)).size,beacons.length)
  for(const zone of zones)for(const b of zone.beacons){
    assert.ok(far(b)<600&&b.y>0,b.name)
    assert.ok(b.rhythm.length&&b.rhythm.every(([on,off])=>on>0&&off>0),b.name)
  }
})

test('La carta nombra cada ría',()=>{
  const name=n=>region(...(({x,z})=>[x,z])(starts.find(s=>s.name===n)))
  assert.deepEqual(['Vigo · Náutico','Baiona · La Pinta','Sanxenxo','Illa de Ons','Cambados','Rianxo','Corrubedo','Porto do Son','Muros','Noia · Testal'].map(name),
    ['Ría de Vigo','Baiona','Ría de Pontevedra','Ría de Pontevedra','Ría de Arousa','Ría de Arousa','Corrubedo','Ría de Muros e Noia','Ría de Muros e Noia','Ría de Muros e Noia'])
})
