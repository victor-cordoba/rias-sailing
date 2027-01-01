import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {decode} from '../src/height-field.ts'
import {farField} from '../src/far-field.ts'
import {fineField,fineGeometry,fineSquares} from '../src/far-fine.ts'
import {bernatGeometry} from '../src/norte-este.ts'
import {benirras,bernat,conillera,inside,parasolSpots,tagomago} from '../src/norte-este-site.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url)
const bytes=async name=>new Uint8Array(await readFile(at(name)))
const field=await farField(await bytes('relieve.bin'),await readFile(at('finos.txt'),'utf8'),await Promise.all(eivissa.crags.map(c=>bytes(c.name+'.bin'))))
const places=await Promise.all(eivissa.fine.map(async place=>({place,grid:await decode(await bytes('fino-'+place.name+'.bin'))})))
const land=fineField(field,places)

test('Tagomago y sa Conillera conservan sus cimas y su escollo, rodeados de agua',()=>{
  const top=n=>places.find(p=>p.place.name===n).grid.peak
  assert.ok(Math.abs(top('tagomago')-114)<3,String(top('tagomago')))
  assert.ok(Math.abs(top('conillera')-68)<3,String(top('conillera')))
  assert.ok(land.height(-16797,-7558)>1)
  assert.equal(land.height(-16850,-7560),0)
})
test('La punta norte de sa Conillera tiene su tesela',()=>assert.ok(eivissa.tiles.includes('1-3')))
test('Los faros de las dos islas pisan tierra y se dibujan una sola vez',()=>{
  for(const [name,spot] of [['Tagomago',tagomago],['Sa Conillera',conillera]]){
    const b=eivissa.beacons.find(b=>b.name===name)
    assert.equal(b.look,'own')
    assert.ok(Math.hypot(b.x-spot.x,b.z-spot.z)<6)
    assert.ok(land.height(spot.x,spot.z)>50,name)
  }
})
test('Es Cap Bernat mide 27 m, frena al barco y se rodea por fuera',()=>{
  const g=bernatGeometry(),p=g.attributes.position
  let top=0,wide=0
  for(let i=0;i<p.count;i++){top=Math.max(top,p.getY(i));wide=Math.max(wide,Math.hypot(p.getX(i)-bernat.x,p.getZ(i)-bernat.z))}
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  assert.ok(top>25.5&&top<29,String(top))
  assert.ok(land.height(bernat.x,bernat.z)>0)
  for(let a=0;a<360;a+=10)assert.equal(land.height(bernat.x+(wide+8)*Math.cos(a*Math.PI/180),bernat.z+(wide+8)*Math.sin(a*Math.PI/180)),0)
  // What is seen of the ground under the rock stays inside it.
  for(let x=bernat.x-20;x<bernat.x+20;x+=2)for(let z=bernat.z-20;z<bernat.z+20;z+=2)
    if(land.height(x,z)>0)assert.ok(Math.hypot(x-bernat.x,z-bernat.z)<15)
})
test('Las salidas siguen flotando y con 400 m libres',()=>{
  for(const s of eivissa.starts){
    const a=s.course*Math.PI/180
    for(let r=0;r<=400;r+=10)assert.equal(land.height(s.x+r*Math.sin(a),s.z-r*Math.cos(a)),0,s.name)
    for(let q=0;q<360;q+=30)assert.equal(land.height(s.x+60*Math.sin(q*Math.PI/180),s.z-60*Math.cos(q*Math.PI/180)),0,s.name)
  }
})
test('Los cuadros de una isla dan la misma tierra que la malla entera y comparten borde',()=>{
  const {grid,place}=places.find(p=>p.place.name==='tagomago'),fine=fineGeometry(grid),added=[]
  const squares=fineSquares({add:m=>added.push(m)},grid,{...fine,material:undefined},place.name)
  const cells=squares.list.map(s=>({i:s.i,j:s.j,size:96}))
  const count=d=>cells.reduce((n,c)=>n+fine.indices(d,c).count,0)
  assert.equal(count(1),fine.indices(1).count)
  assert.ok(count(4)<count(1)/5)
  // Coarse square: every dry vertex of its rim is still used.
  const c=cells[Math.floor(cells.length/2)],used=new Set(fine.indices(4,c).array),p=fine.geometry.attributes.position
  const near=new Set(fine.indices(1,c).array)
  for(const k of near){
    const i=(p.getX(k)-grid.x0)/2-c.i,j=(p.getZ(k)-grid.z0)/2-c.j
    if((i===0||j===0||i===96||j===96)&&p.getY(k)>0)assert.ok(used.has(k),i+','+j)
  }
  squares.update(19292,-12568)
  const near2=added.filter(m=>m.visible),total=near2.reduce((n,m)=>n+m.geometry.index.count/3,0)
  assert.ok(near2.every(m=>m.geometry.index.count>0))
  assert.ok(total<fine.indices(1).count/3/2.5,String(total))
  squares.hide()
  assert.ok(added.every(m=>!m.visible))
})
test('Benirràs: varaderos, casas y sombrillas en la orilla, no en el agua',()=>{
  for(const [x,z] of [...benirras.huts,...benirras.taverns.map(t=>t.p[0])])assert.ok(land.height(x,z)>.3,x+','+z)
  for(const [x,z,turn,,d] of benirras.sheds)assert.ok(land.height(x-Math.sin(turn)*d*.7,z-Math.cos(turn)*d*.7)>.3,x+','+z)
  const spots=parasolSpots()
  assert.ok(spots.length>70&&spots.length<160,String(spots.length))
  assert.ok(spots.every(s=>inside(s.x,s.z,benirras.shade)))
  assert.ok(spots.filter(s=>land.height(s.x,s.z)>.5).length>spots.length*.9)
})
