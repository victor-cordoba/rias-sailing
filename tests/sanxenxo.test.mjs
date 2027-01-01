import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {norte} from '../src/sheets.ts'
import {sanxenxo} from '../src/norte/sanxenxo.ts'
import {pontoons,baltar,raxo} from '../src/norte/sanxenxo-boats.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(norte.relief),await Promise.all(norte.patches.map(buffer)))

function record(){
  const solids=[],parts=[]
  const area=(x0,z0,a,floating=false)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const put=(tint,u,y,v,w,h,d,kind='box')=>parts.push([tint,...Object.values(at(u,v)),y,w,h,d,kind,floating])
    const solid=(u,v,w,d)=>solids.push({...at(u,v),a,w,d})
    return {moor:(_role,d,tone,y=.3)=>put(tone,0,y,0,d*.3,1,d,'hull'),at,put,solid,beam:(tint,p,q,w,kind)=>parts.push([tint,x0,z0,...p,...q,w,kind??'box',floating]),
      slope:(...v)=>parts.push([x0,z0,...v]),quay:(u,v,w,d,top=2.8)=>{solid(u,v,w,d);put(0,u,top/2,v,w,top,d)}}
  }
  sanxenxo.works(area,height)
  return {solids,parts}
}
const {solids,parts}=record()
const blocked=(x,z,margin=0)=>height(x,z)>0||solids.some(s=>{
  const dx=x-s.x,dz=z-s.z,u=dx*Math.cos(s.a)-dz*Math.sin(s.a),v=dx*Math.sin(s.a)+dz*Math.cos(s.a)
  return Math.abs(u)<=s.w/2+margin&&Math.abs(v)<=s.d/2+margin
})

test('Sanxenxo · las dos pasadas hacen lo mismo y nada queda sin medida',()=>{
  const again=record()
  assert.deepEqual(again.solids,solids)
  assert.deepEqual(again.parts,parts)
  for(const p of parts)for(const v of p)assert.ok(typeof v!=='number'||Number.isFinite(v),String(p))
})

test('Sanxenxo · los barcos flotan en agua y se entra a los puertos',()=>{
  assert.ok(pontoons.length>=20&&baltar.length>25&&raxo.length>30)
  const hulls=parts.filter(p=>p[7]==='hull'&&p[8])
  assert.ok(hulls.length>600)
  const aground=hulls.filter(([,x,z])=>height(x,z)>0)
  assert.deepEqual(aground.map(p=>p.slice(1,3).map(Math.round)),[])
  // Mouth of each harbour and the fairway behind it, with room for a beam of 4 m.
  for(const [x,z] of [[-6010,-17060],[-6090,-17040],[-6130,-16960],[-6200,-16935],[-7560,-16800],[-7640,-16780],[-7700,-16720],[-7720,-16760],[-2140,-17560]])
    assert.ok(!blocked(x,z,4),x+', '+z)
})

test('Sanxenxo · diques y muelles cierran el paso sin huecos',()=>{
  const walls=[[[-6420,-16930],[-6110,-16885]],[[-6085,-16905],[-6030,-16960]],[[-7740,-16650],[-7660,-16640]],[[-7640,-16648],[-7590,-16684]],
    [[-7880,-16851],[-7780,-16885]],[[-2215,-17655],[-2178,-17570]],[[-7613,-16892],[-7590,-16824]],[[-6378,-17143],[-6284,-17133]]]
  for(const [a,b] of walls)for(let f=0;f<=1;f+=.02){
    const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
    assert.ok(blocked(x,z),Math.round(x)+', '+Math.round(z))
  }
})
