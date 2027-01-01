import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {ribeira,ribeiraWorks} from '../src/norte/ribeira.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

// The brushes of port.ts, keeping only what each one is given.
function build(){
  const solids=[],drawn=[],ramps=[]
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
    return {moor:(_role,d,tone,y=.3)=>put(tone,0,y,0,d*.3,1,d,'hull'),put,solid,at,beam:(c,b,e,w)=>put(c,...b,...e,w),quay:(u,v,w,d,top)=>{solid(u,v,w,d);put(0,u,top,v,w,top,d)},slope:(c,u,v,w,t,run,h0,h1)=>{put(c,u,v,w,t,run,h0,h1);ramps.push({land:{...at(u,v-run/2),y:h0},sea:{...at(u,v+run/2),y:h1},run})}}
  }
  ribeira.works(area,height)
  return {solids,drawn,ramps}
}
const {solids,drawn,ramps}=build()

test('Ribeira · las dos pasadas hacen lo mismo y todo son números',()=>{
  assert.deepEqual(build(),{solids,drawn,ramps})
  assert.ok(drawn.flat().every(v=>typeof v==='string'||v===undefined||Number.isFinite(v)))
  assert.ok(solids.every(o=>o.radius>0))
})

test('Ribeira · los barcos amarrados y fondeados flotan',()=>{
  for(const [x,z] of ribeiraWorks.fleet)assert.equal(height(x,z),0,x+', '+z)
  for(const [x,z] of ribeiraWorks.moored)assert.equal(height(x,z),0,x+', '+z)
})

test('Ribeira · se entra navegando en los puertos, sin atravesar muelles',()=>{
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
  for(const [name,from,to] of [['Dársena de Ribeira',[-21200,-35300],[-21480,-34950]],['Náutico',[-21300,-35560],[-21470,-35464]],
    ['Aguiño',[-23560,-30640],[-23830,-30700]],['Corrubedo',[-28020,-36560],[-28200,-36620]],['Peirao de Sálvora',[-22450,-25420],[-22600,-25262]],['Palmeira',[-18720,-37440],[-18840,-37370]]])
    assert.ok(reach(from,to),name)
  // The mole closes the basin from the east: the way in is round its head.
  assert.ok(near.has(key(Math.round(-21363/cell),Math.round(-35060/cell))))
})

test('Ribeira · las rampas bajan de la tierra al mar',()=>{
  const long=ramps.filter(r=>r.run>60)
  assert.equal(long.length,4)
  for(const {land,sea} of long){
    assert.ok(land.y>2&&sea.y<0,land.y+' '+sea.y)
    assert.ok(height(land.x,land.z)>0&&height(sea.x,sea.z)===0)
  }
})
