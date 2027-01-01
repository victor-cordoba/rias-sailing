import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {barbanza} from '../src/norte/barbanza.ts'
import {alongside,moored,quays} from '../src/norte/barbanza-site.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

// The brushes of port.ts, keeping only what each one is given.
function build(){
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
    return {moor:(_role,d,tone,y=.3)=>put(tone,0,y,0,d*.3,1,d,'hull'),put,solid,at,beam:(c,b,e,w)=>put(c,...b,...e,w),quay:(u,v,w,d,top)=>{solid(u,v,w,d);put(0,u,top,v,w,top,d)},slope:put}
  }
  barbanza.works(area,height)
  return {solids,drawn}
}
const {solids,drawn}=build()

test('Barbanza · las dos pasadas hacen lo mismo y todo son números',()=>{
  assert.deepEqual(build(),{solids,drawn})
  assert.ok(drawn.flat().every(v=>typeof v==='string'||v===undefined||Number.isFinite(v)))
  assert.ok(solids.every(o=>o.radius>0))
})

test('Barbanza · los barcos amarrados y fondeados flotan',()=>{
  for(const [x,z] of alongside)assert.equal(height(x,z),0,x+', '+z)
  for(const [x,z] of moored)assert.equal(height(x,z),0,x+', '+z)
})

test('Barbanza · se entra navegando en los puertos, sin atravesar muelles',()=>{
  const cell=6,room=5,near=new Map(),key=(i,j)=>i+','+j
  for(const o of solids){
    const r=o.radius+room
    for(let i=Math.ceil((o.x-r)/cell);i*cell<=o.x+r;i++)for(let j=Math.ceil((o.z-r)/cell);j*cell<=o.z+r;j++)
      if(Math.hypot(i*cell-o.x,j*cell-o.z)<r)near.set(key(i,j),1)
  }
  const reach=(from,to)=>{
    const a=from.map(v=>Math.round(v/cell)),b=to.map(v=>Math.round(v/cell)),seen=new Set([key(...a)]),queue=[a]
    for(const [i,j] of queue){
      if(Math.hypot(i-b[0],j-b[1])<2)return true
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const k=key(i+u,j+v)
        if(seen.has(k)||near.has(k)||height((i+u)*cell,(j+v)*cell)>0||Math.hypot(i+u-a[0],j+v-a[1])>250)continue
        seen.add(k);queue.push([i+u,j+v])
      }
    }
    return false
  }
  for(const [name,from,to] of [['Pesca de A Pobra',[-16560,-39980],[-17040,-40350]],['Náutico de A Pobra',[-16560,-39980],[-16960,-40100]],
    ['Mexilloeiros de Cabo de Cruz',[-13600,-41480],[-13440,-41345]],['Marina de Cabo de Cruz',[-13600,-41480],[-13300,-41575]],['Lonxa de Cabo de Cruz',[-13600,-41480],[-13260,-41120]],
    ['Escarabote',[-14100,-43500],[-14280,-43625]],['Dársena de Rianxo',[-7960,-45300],[-7880,-44870]],['Peirao vello de Rianxo',[-7800,-45420],[-7640,-45330]],['Bodión',[-10380,-44860],[-10480,-45200]]])
    assert.ok(reach(from,to),name)
  // The dike of Rianxo closes the basin from the west: the way in is the gap of the north.
  assert.ok(near.has(key(Math.round(-8052/cell),Math.round(-44940/cell))))
})

test('Barbanza · el terreno no asoma por delante de los muelles',()=>{
  for(const q of quays)for(let i=1;i<q.line.length;i++){
    const [a,b]=[q.line[i-1],q.line[i]],length=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/length,(b[1]-a[1])/length]
    if(length<30)continue
    const x=(a[0]+b[0])/2+7*u[1],z=(a[1]+b[1])/2-7*u[0]
    assert.ok(height(x,z)<1,Math.round(x)+', '+Math.round(z)+': '+height(x,z).toFixed(1))
  }
})
