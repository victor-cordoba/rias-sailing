import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {granHotel,ogrove,ogroveMoles,shellChapel,toxaBridge} from '../src/norte/ogrove.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

/** The zone drawn on a list, with the frame of area() in port.ts. */
function record(){
  const puts=[],solids=[]
  const area=(x0,z0,a,floating=false)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const put=(colour,u,y,v,w,h,d,kind='box')=>{puts.push({...at(u,v),a,y,w,h,d,kind,floating})}
    const solid=(u,v,w,d)=>{solids.push({...at(u,v),a,w,d})}
    return {moor:(_role,d,tone,y=.3)=>put(tone,0,y,0,d*.3,1,d,'hull'),at,put,solid,slope:(colour,u,v,w,h,run,y0,y1)=>put(colour,u,(y0+y1)/2,v,w,h,Math.hypot(run,y1-y0)),
      quay:(u,v,w,d,top=2.8)=>{solid(u,v,w,d);put(0,u,top/2,v,w,top+3,d)}}
  }
  ogrove.works(area,height)
  return {puts,solids}
}
const {puts,solids}=record()
const inside=(s,x,z,m=0)=>{
  const c=Math.cos(s.a),n=Math.sin(s.a),dx=x-s.x,dz=z-s.z
  return Math.abs(dx*c-dz*n)<=s.w/2+m&&Math.abs(dx*n+dz*c)<=s.d/2+m
}

test('O Grove · la obra es la misma en las dos pasadas',()=>{
  const again=record()
  assert.deepEqual(again.solids,solids)
  assert.equal(again.puts.length,puts.length)
  for(const p of puts)assert.ok([p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0)
  assert.ok(puts.length<9000,'piezas: '+puts.length)
})

test('O Grove · los diques salen del mar y frenan el barco en toda su longitud',()=>{
  for(const [name,[a,b]] of Object.entries(ogroveMoles)){
    let sea=0
    for(let i=1;i<20;i++){
      const x=a[0]+(b[0]-a[0])*i/20,z=a[1]+(b[1]-a[1])*i/20
      assert.ok(solids.some(s=>inside(s,x,z)),name+' '+i)
      sea+=height(x,z)===0
    }
    assert.ok(sea>=12,name+': '+sea+' de 19 en el agua')
  }
})

test('O Grove · cada barco flota',()=>{
  const dry=puts.filter(p=>p.kind==='hull'&&p.floating&&height(p.x,p.z)!==0)
  assert.deepEqual(dry.map(p=>[Math.round(p.x),Math.round(p.z)]),[])
  assert.ok(puts.filter(p=>p.kind==='hull').length>250)
})

test('A Toxa · el puente llega a las dos orillas y cierra el paso',()=>{
  const {from,to,deck,piers}=toxaBridge,length=Math.hypot(to[0]-from[0],to[1]-from[1])
  assert.ok(length>350&&length<410)
  for(const [x,z] of [from,to]){
    const y=height(x,z)
    assert.ok(y>1&&y<deck+.3,'orilla a '+y)
  }
  for(let i=0;i<=40;i++)assert.ok(solids.some(s=>inside(s,from[0]+(to[0]-from[0])*i/40,from[1]+(to[1]-from[1])*i/40,.1)))
  assert.ok(piers.every((v,i)=>!i||Math.abs(v-piers[i-1]-41.5)<1.5))
})

test('A Toxa · hotel y capilla pisan tierra, y las salidas quedan libres',()=>{
  for(const p of [granHotel,shellChapel])assert.ok(height(p.x,p.z)>1.5&&height(p.x,p.z)<6)
  for(const p of ogrove.starts)assert.ok(!solids.some(s=>inside(s,p.x,p.z,60)),p.name)
})
