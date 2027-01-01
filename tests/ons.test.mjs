import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField,joinSheets,sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {ons,onsWorks} from '../src/norte/ons.ts'

// Ons lies across the two sheets, so both are needed.
const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const text=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const south=await coastField(await text('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(text))).join('\n'))
const height=joinSheets([south,await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))])

// The brushes of port.ts, keeping only what each one is given.
function build(ground){
  const solids=[],drawn=[]
  const area=(x0,z0,a)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const solid=(u,v,w,d)=>{
      const radius=Math.min(w,d)/2,n=Math.ceil(Math.max(w,d)/(2*radius))
      for(let i=0;i<n;i++){
        const e=n===1?0:(i/(n-1)-.5)*Math.abs(w-d)
        solids.push({...at(u+(w>d?e:0),v+(w>d?0:e)),radius})
      }
    }
    const put=(...p)=>drawn.push([x0,z0,a,...p])
    return {moor:(_role,d,tone,y=.3)=>put(tone,0,y,0,d*.3,1,d,'hull'),put,solid,at,quay:(u,v,w,d,top)=>{solid(u,v,w,d);put(0,u,top,v,w,top,d)},slope:put}
  }
  ons.works(area,ground)
  return {solids,drawn}
}
const {solids,drawn}=build(height)

test('Ons · las dos pasadas hacen lo mismo y todo son números',()=>{
  assert.deepEqual(build(height),{solids,drawn})
  for(const {drawn:list} of [{drawn},build(()=>NaN)])
    assert.ok(list.flat().every(v=>typeof v==='string'||v===undefined||Number.isFinite(v)))
  assert.ok(solids.every(o=>o.radius>0))
})

test('Ons · el faro queda a su cota y los barcos flotan',()=>{
  const light=ons.beacons[0]
  assert.ok(height(light.x,light.z)>108&&height(light.x,light.z)<118)
  for(const b of [onsWorks.ferry,onsWorks.yacht])assert.equal(height(b.x,b.z),0)
  for(const h of onsWorks.houses)assert.ok(height((h.a[0]+h.b[0])/2,(h.a[1]+h.b[1])/2)>1)
})

test('Ons · se llega al costado norte del muelle y a Melide, sin atravesar la obra',()=>{
  const cell=6,room=4,blocked=(x,z)=>height(x,z)>0||solids.some(o=>Math.hypot(x-o.x,z-o.z)<o.radius+room)
  const reach=(from,to)=>{
    const key=(i,j)=>i+','+j,a=from.map(v=>Math.round(v/cell)),b=to.map(v=>Math.round(v/cell)),seen=new Set([key(...a)]),queue=[a]
    for(const [i,j] of queue){
      if(Math.hypot(i-b[0],j-b[1])<2)return true
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const k=key(i+u,j+v)
        if(seen.has(k)||Math.hypot(i+u-b[0],j+v-b[1])>220||blocked((i+u)*cell,(j+v)*cell))continue
        seen.add(k);queue.push([i+u,j+v])
      }
    }
    return false
  }
  assert.ok(reach([-16000,-14845],[-16590,-14822]),'muelle')
  assert.ok(reach([-16000,-16060],[-16230,-16165]),'Melide')
  assert.ok(blocked(-16600,-14807)&&blocked(-16560,-14811))
})
