import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {coastField,joinSheets,sheetField} from '../src/height-field.ts'
import {farField} from '../src/far-field.ts'
import {sheets} from '../src/sheets.ts'
import {starts} from '../src/navigation.ts'
import {within} from '../src/beach-people.ts'
import {readBeaches,shoreFrom,waterside} from '../src/rias-vida.ts'
import {anchored} from '../src/rias-vida-site.ts'
import {ports} from '../src/norte/morrazo.ts'
import {sunk} from '../src/norte/morrazo-ground.ts'
import {buildPort,portObstacles} from '../src/port.ts'

const file=name=>new URL('../'+name,import.meta.url),text=name=>readFile(file(name),'utf8')
const buffer=async name=>{const b=await readFile(file('public/geodata/'+name));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const south=await coastField(await text('src/vigo.b64'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(n=>text('src/'+n+'.b64')))).join('\n'))
const height=joinSheets([south,...await Promise.all(sheets.filter(s=>s.relief).map(async s=>sheetField(await buffer(s.relief),await Promise.all(s.patches.map(buffer)))))])
const island=(await farField(new Uint8Array(await buffer('eivissa/relieve.bin')),await text('public/geodata/eivissa/finos.txt'))).height
const rias=readBeaches(JSON.parse(await text('public/geodata/playas.json'))),formentera=readBeaches(JSON.parse(await text('public/geodata/eivissa/playas.json')))
buildPort(new T.Scene(),height)

const inside=s=>{
  const xs=s.sand.map(p=>p[0]),zs=s.sand.map(p=>p[1]),dots=[]
  for(let i=.5;i<12;i++)for(let j=.5;j<12;j++){
    const x=Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*i/12,z=Math.min(...zs)+(Math.max(...zs)-Math.min(...zs))*j/12
    if(within(s.sand,x,z))dots.push([x,z])
  }
  return dots
}
test('las playas de las Rías y de Formentera caen en arena seca',()=>{
  for(const [list,h,least] of [[rias,height,900],[formentera,island,50]]){
    assert.ok(list.length>=least)
    let dry=0,all=0
    for(const s of list){
      assert.ok(s.people>0&&s.sand.length>2&&Math.max(...s.sand.map(p=>Math.hypot(p[0]-s.x,p[1]-s.z)))<420,s.name)
      for(const [x,z] of inside(s)){all++;if(h(x,z)>0)dry++}
    }
    assert.ok(dry/all>.9,dry+' de '+all)
  }
  for(const name of ['Praia de Rodas','Praia de Samil','Praia da Lanzada'])assert.ok(rias.some(s=>s.name===name),name)
  assert.ok(formentera.some(s=>s.name==='Ses Illetes'))
})
test('quien se baña está en el agua y quien pasea, en la orilla',()=>{
  const slope=(x,z)=>z>0?z*.05:0
  assert.deepEqual(shoreFrom(slope,0,30),{x:0,z:-1,dx:0,dz:-1})
  assert.equal(shoreFrom(()=>1,0,0),undefined)
  let n=0
  const folk=waterside({name:'',people:60,sand:[[0,0],[60,0],[60,30],[0,30]],x:30,z:15},slope,()=>(n=(n*16807+11)%2147483647)/2147483647)
  assert.ok(folk.length>8)
  for(const f of folk)assert.equal(f.afloat,!(slope(f.x,f.z)>0))
})
test('los barcos fondeados flotan y dejan libres las salidas',()=>{
  for(const [name,boats] of Object.entries(anchored))for(const [x,z,length] of boats){
    for(let a=0;a<6.28;a+=.79)assert.equal(height(x+length/2*Math.cos(a),z+length/2*Math.sin(a)),0,name+' '+x+','+z)
    for(const s of starts)assert.ok(Math.hypot(s.x-x,s.z-z)>35,name+' tapa '+s.name)
  }
})
test('los puertos pequeños tienen agua en los pantalanes y muelles que chocan',()=>{
  const wet=p=>height(p[0],p[1])===0
  for(const [name,port] of Object.entries(ports)){
    for(const {a,b} of port.rows){
      let water=0
      for(let i=0;i<=20;i++)if(wet([a[0]+(b[0]-a[0])*i/20,a[1]+(b[1]-a[1])*i/20]))water++
      assert.ok(water>=15,name+' '+a+': '+water)
    }
    for(const [,x,z] of port.boats??[])assert.ok(wet([x,z]),name+' '+x+','+z)
    for(const {plan} of port.quays)for(let i=1;i<plan.length;i++){
      const x=(plan[i-1][0]+plan[i][0])/2,z=(plan[i-1][1]+plan[i][1])/2
      if(wet([x,z]))assert.ok(portObstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.radius+8),name+' muelle '+x+','+z)
    }
    for(const s of starts)for(const {a,b} of port.rows)assert.ok(Math.min(Math.hypot(s.x-a[0],s.z-a[1]),Math.hypot(s.x-b[0],s.z-b[1]))>35,name)
  }
  // Every vertex belongs to the 32 m grid of the south sheet.
  for(const [x,z] of sunk)assert.ok(south.base.contains(x,z)&&(x-south.base.x0)%32===0&&(z-south.base.z0)%32===0,x+','+z)
})
