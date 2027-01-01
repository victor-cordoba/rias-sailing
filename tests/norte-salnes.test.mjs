import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {salnes} from '../src/norte/salnes.ts'
import {bridge,bridgePiers,headroom,onRoad,roadLevel} from '../src/norte/salnes-site.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

// The brushes of port.ts, reduced to what they leave behind.
function run(){
  const solids=[],drawn=[]
  const area=(x0,z0,a)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const solid=(u,v,w,d)=>solids.push({...at(u,v),c,s,w,d})
    return {moor:(...p)=>drawn.push([x0,z0,a,...p]),at,solid,quay:solid,put:(...p)=>drawn.push([x0,z0,a,...p]),slope:(...p)=>drawn.push([x0,z0,a,...p])}
  }
  salnes.works(area,height)
  return {solids,drawn}
}
const {solids,drawn}=run()

test('Salnés · las dos pasadas hacen lo mismo y sin medidas rotas',()=>{
  const again=run()
  assert.deepEqual(again.solids,solids)
  assert.equal(again.drawn.length,drawn.length)
  for(const p of drawn)for(const n of p)if(typeof n==='number')assert.ok(Number.isFinite(n),p.join())
})

test('Salnés · se entra a vela en cada puerto y se cruza bajo el puente',()=>{
  const step=8,margin=2.5
  const blocked=(x,z)=>height(x,z)!==0||solids.some(o=>{
    const a=x-o.x,b=z-o.z
    return Math.abs(a*o.c-b*o.s)<o.w/2+margin&&Math.abs(a*o.s+b*o.c)<o.d/2+margin
  })
  const seen=new Set(['-8400,-29904']),queue=[[-8400,-29904]]
  for(const [x,z] of queue)for(const [a,b] of [[step,0],[-step,0],[0,step],[0,-step]]){
    const u=x+a,v=z+b,key=u+','+v
    if(seen.has(key)||u< -13500||u> -7200||v< -37000||v> -29000||blocked(u,v))continue
    seen.add(key)
    queue.push([u,v])
  }
  for(const [name,x,z] of [['Tragove',-7984,-30504],['San Tomé',-7472,-29840],['Vilanova, dársena',-8560,-35504],
    ['Vilanova, marina',-8688,-35832],['O Xufre',-11232,-35992],['O Campo',-11976,-35432],['Norte del puente',-9696,-34200],['Sur del puente',-9696,-33304]])
    assert.ok([-2,-1,0,1,2].some(i=>[-2,-1,0,1,2].some(j=>seen.has((x+i*step)+','+(z+j*step)))),name)
})

test('Ponte da Illa · mide lo que el real y solo frena al palo que no cabe',()=>{
  assert.ok(Math.abs(bridge.length-1980)<25)
  assert.equal(bridgePiers.length,39)
  assert.ok(roadLevel(0)>7.7&&roadLevel(bridge.length)>6.9&&roadLevel(350)>10&&roadLevel(1190)>9.9)
  const decks=salnes.rocks.filter(o=>o.clear!==undefined)
  assert.ok(decks.length>190&&decks.every(o=>o.clear>4&&o.clear<9))
  const mid=onRoad(650)
  assert.equal(height(mid.x,mid.z),0)
  assert.ok(headroom(650)>7.9)
})
