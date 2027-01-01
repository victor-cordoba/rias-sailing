import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {decode} from '../src/height-field.ts'
import {farField} from '../src/far-field.ts'
import {fineField,fineGeometry} from '../src/far-fine.ts'
import {palmGeometry,readResort,resortGeometry} from '../src/antoni.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url)
const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'))
const shore=field.height
const places=await Promise.all(eivissa.fine.map(async place=>({place,grid:await decode(new Uint8Array(await readFile(at('fino-'+place.name+'.bin'))))})))
const edge=(g,f)=>{for(let x=g.x0;x<=g.east;x+=8)for(const z of [g.z0,g.south])f(x,z);for(let z=g.z0;z<=g.south;z+=8)for(const x of [g.x0,g.east])f(x,z)}
const comte=places.find(p=>!p.place.islet).grid,rim=new Map()
edge(comte,(x,z)=>rim.set(x+','+z,shore(x,z)))
const land=fineField(field,places)

test('Es Vedrà conserva su cima de 382 m y Es Vedranell queda separado por agua',()=>{
  let top=0
  for(let x=-18400;x<-17850;x+=4)for(let z=5472;z<6376;z+=4)top=Math.max(top,land.height(x,z))
  assert.ok(top>370&&top<390,String(top))
  for(let z=5320;z<6430;z+=10)assert.equal(land.height(-17720,z),0)
  assert.ok(land.height(-17200,5640)>0||land.height(-17100,5640)>0)
})
test('El tramo de Cala Comte casa con el relieve de alrededor',()=>{
  edge(comte,(x,z)=>assert.ok(Math.abs(land.height(x,z)-rim.get(x+','+z))<.02,x+','+z))
  assert.ok(land.cut(comte.x0+4,comte.z0+4))
  assert.ok(!land.cut(comte.x0-4,comte.z0+4))
})
test('Con el relieve fino, las salidas siguen flotando y con 400 m libres',()=>{
  for(const s of eivissa.starts){
    for(let a=0;a<360;a+=30)for(const r of [0,30,60])assert.equal(land.height(s.x+r*Math.sin(a*Math.PI/180),s.z-r*Math.cos(a*Math.PI/180)),0,s.name)
    const a=s.course*Math.PI/180
    for(let r=0;r<=400;r+=10)assert.equal(land.height(s.x+r*Math.sin(a),s.z-r*Math.cos(a)),0,s.name)
  }
})
test('Las mallas finas son válidas y pesan menos de lejos',()=>{
  for(const {place,grid} of places){
    const {geometry,indices}=fineGeometry(grid),count=geometry.attributes.position.count
    for(const a of Object.values(geometry.attributes))assert.ok(a.array.every(Number.isFinite),place.name)
    const near=indices(1),far=indices(4)
    assert.ok(near.count>far.count*8&&far.count>0,place.name)
    let max=0;for(const i of near.array)max=Math.max(max,i)
    assert.ok(max<count)
  }
})
test('Sant Antoni: hoteles en tierra, con sus pisos, y palmeras',async()=>{
  const {plans,palms}=readResort(JSON.parse(await readFile(at('antoni.json'),'utf8')))
  assert.ok(plans.length>500&&palms.length>150)
  assert.equal(Math.max(...plans.map(p=>p.to)),15)
  const g=resortGeometry(plans,land.height)
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  assert.ok(g.index.count/3<250000,String(g.index.count/3))
  const {trunk,crown}=palmGeometry()
  assert.ok((trunk.index.count+crown.index.count)/3<1200)
})
