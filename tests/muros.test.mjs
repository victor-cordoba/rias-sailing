import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sheetField} from '../src/height-field.ts'
import {muros as sheet} from '../src/sheets.ts'
import {muros} from '../src/norte/muros.ts'
import {plan} from '../src/norte/muros-site.ts'

const buffer=async name=>{const b=await readFile(new URL('../public/geodata/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const {height}=await sheetField(await buffer(sheet.relief),await Promise.all(sheet.patches.map(buffer)))

// The brushes of port.ts, keeping only the discs that stop a hull.
function build(){
  const solids=[]
  let drawn=0
  const area=(x0,z0,a)=>{
    const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>({x:x0+u*c+v*s,z:z0-u*s+v*c})
    const solid=(u,v,w,d)=>{
      const radius=Math.min(w,d)/2,n=Math.ceil(Math.max(w,d)/(2*radius))
      for(let i=0;i<n;i++){
        const e=n===1?0:(i/(n-1)-.5)*Math.abs(w-d)
        solids.push({...at(u+(w>d?e:0),v+(w>d?0:e)),radius})
      }
    }
    const put=()=>drawn++
    return {put,beam:put,moor:put,solid,at,quay:(u,v,w,d)=>{solid(u,v,w,d);drawn++},slope:put}
  }
  for(const zone of muros)zone.works(area,height)
  return {solids,drawn}
}
const {solids,drawn}=build()

// Water in cells of 4 m with room for half a beam, from outside Monte Louro.
const cell=4,key=(i,j)=>(i+10000)*40000+(j+20000)
const taken=new Set()
for(const s of solids){
  const r=s.radius+2.2
  for(let i=Math.ceil((s.x-r)/cell);i*cell<=s.x+r;i++)for(let j=Math.ceil((s.z-r)/cell);j*cell<=s.z+r;j++)
    if(Math.hypot(i*cell-s.x,j*cell-s.z)<r)taken.add(key(i,j))
}
const reach=(from,to,box)=>{
  const a=from.map(v=>Math.round(v/cell)),b=to.map(v=>Math.round(v/cell)),seen=new Set([key(...a)]),queue=[a]
  for(const [i,j] of queue){
    if(Math.hypot(i-b[0],j-b[1])<3)return true
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const p=i+u,q=j+v,k=key(p,q)
      if(seen.has(k)||taken.has(k)||p*cell<box[0]||p*cell>box[2]||q*cell<box[1]||q*cell>box[3]||height(p*cell,q*cell)!==0)continue
      seen.add(k);queue.push([p,q])
    }
  }
  return false
}
test('Muros e Noia · se entra en cada puerto sin atravesar los muelles',()=>{
  for(const [name,from,to,box] of [
    ['Muros, dársena vieja',[-26700,-59490],[-27100,-59110],[-27400,-59600,-26600,-58900]],
    ['Muros, náutico',[-26700,-59490],[-26945,-59200],[-27400,-59600,-26600,-58900]],
    ['Porto do Son',[-22390,-54170],[-22560,-53800],[-22900,-54300,-22200,-53500]],
    ['Portosín',[-18140,-58170],[-17900,-57640],[-18300,-58300,-17700,-57200]],
    ['Testal',[-15040,-61230],[-14900,-60985],[-15200,-61400,-14700,-60700]],
    ['O Freixo',[-17600,-60900],[-17780,-61080],[-18000,-61600,-17400,-60700]],
    ['Portocubelo',[-33350,-62750],[-33600,-62400],[-33900,-62900,-33200,-62200]]
  ])assert.ok(reach(from,to,box),name)
})

test('Muros e Noia · cada obra una sola vez, con los barcos a flote',()=>{
  assert.ok(solids.length>800&&drawn<45000,solids.length+' topes y '+drawn+' piezas')
  for(const [x,z] of plan.alongside)assert.equal(height(x,z),0,'barco en '+x+','+z)
  const dry=plan.moored.filter(([x,z])=>height(x,z)!==0)
  assert.ok(dry.length<plan.moored.length/5,dry.join(' | '))
})

test('Muros e Noia · el viaducto deja pasar cascos pero no palos',()=>{
  const deck=muros.flatMap(z=>z.rocks??[])
  assert.ok(deck.length>150&&deck.every(r=>r.clear>2&&r.clear<10))
})
