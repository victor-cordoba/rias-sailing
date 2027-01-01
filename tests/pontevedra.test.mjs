import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {pontevedra} from '../src/norte/pontevedra.ts'
import {seaWall} from '../src/norte/pontevedra-combarro.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

function build(){
  const solids=[],parts=[]
  const area=(x0,z0,a,floating=false)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const solid=(u,v,w,d)=>solids.push({...at(u,v),w,d,a,floating})
    const put=(colour,u,y,v,w,h,d,kind='box')=>parts.push({...at(u,v),y,w,h,d,kind,floating})
    return {moor:(_role,d,tone,y=.3)=>put(tone,0,y,0,d*.3,1,d,'hull'),at,solid,put,beam:()=>{},slope:()=>{},quay:(u,v,w,d)=>solid(u,v,w,d)}
  }
  pontevedra.works(area,height)
  return {solids,parts}
}
const {solids,parts}=build()
const inside=(x,z,o,margin)=>{
  const u=(x-o.x)*Math.cos(o.a)-(z-o.z)*Math.sin(o.a),v=(x-o.x)*Math.sin(o.a)+(z-o.z)*Math.cos(o.a)
  return Math.abs(u)<o.w/2+margin&&Math.abs(v)<o.d/2+margin
}

test('Pontevedra · la obra sale igual las dos veces y con medidas válidas',()=>{
  const again=build()
  assert.deepEqual(again.solids,solids)
  assert.equal(again.parts.length,parts.length)
  for(const p of parts)assert.ok([p.x,p.y,p.z].every(Number.isFinite)&&p.w>0&&p.h>0&&p.d>0,JSON.stringify(p))
})

test('Pontevedra · las salidas tienen sitio para maniobrar',()=>{
  for(const s of pontevedra.starts)for(const o of solids)assert.ok(!inside(s.x,s.z,o,40),s.name+' junto a '+JSON.stringify(o))
})

test('Pontevedra · ningún barco a flote está varado',()=>{
  const dry=parts.filter(p=>p.floating&&p.kind==='hull'&&height(p.x,p.z)>0).map(p=>[p.x,p.z,height(p.x,p.z)].map(Math.round).join(' '))
  assert.deepEqual(dry,[])
})

test('Combarro · los hórreos miran al mar sobre su muro',()=>{
  const caps=parts.filter(p=>p.kind==='cobble')
  assert.ok(caps.length>=35*4)
  const near=caps.filter(({x,z})=>seaWall.slice(1).some(([bx,bz],i)=>{
    const [ax,az]=seaWall[i],t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/((bx-ax)**2+(bz-az)**2)))
    return Math.hypot(ax+t*(bx-ax)-x,az+t*(bz-az)-z)<7
  }))
  assert.ok(near.length>=30*4)
})
