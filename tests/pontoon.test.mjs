import test from 'node:test'
import assert from 'node:assert/strict'
import {finger,freeboard,pontoonGeometries,pontoonKinds,walkway} from '../src/pontoon.ts'
import {deckWidth} from '../src/berth.ts'

const draw=(w,d,options)=>{
  const puts=[]
  walkway({put:(colour,x,y,z,w,h,d,kind)=>puts.push({x,y,z,w,h,d,kind})},0,0,w,d,options)
  return puts
}

test('Pantalanes · las piezas están cerradas, miden un metro de patrón y llevan datos finitos',()=>{
  const all=pontoonGeometries()
  for(const kind of pontoonKinds){
    const g=all[kind],n=g.getAttribute('position').count
    for(const name of ['position','normal','color','uv','surface'])assert.ok(g.getAttribute(name).array.every(Number.isFinite),kind+' '+name)
    assert.ok(Math.max(...g.getIndex().array)<n,kind)
    assert.ok(g.getIndex().count/3<400,kind)
  }
  for(const kind of ['boards','cap','finger']){
    const g=all[kind];g.computeBoundingBox()
    // Only the rubber strake stands out, four centimetres each side.
    const {min,max}=g.boundingBox
    assert.ok(max.x-min.x<1.04&&max.z-min.z<=1&&Math.abs(max.y-freeboard)<.02,kind)
  }
})

test('Pantalanes · el piso llena el rectángulo pedido, tendido o de pie',()=>{
  for(const [w,d] of [[2.4,80],[80,2.4],[deckWidth,7],[3,3]]){
    const puts=draw(w,d),deck=puts.filter(p=>p.kind==='boards')
    assert.ok(Math.abs(deck.reduce((s,p)=>s+p.w*p.d,0)-w*d)<1e-6)
    assert.ok(puts.every(p=>[p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite)))
  }
  assert.ok(draw(40,3,{sides:[]}).every(p=>Number.isFinite(p.z)))
})

test('Pantalanes · donde apoya la pasarela no hay pilotes ni torretas',()=>{
  for(const root of [-1,1]){
    const puts=draw(2.8,90,{root,clear:20}).filter(p=>p.kind==='pile'||p.kind==='pedestal')
    assert.ok(puts.length>6)
    assert.ok(puts.every(p=>45-root*p.z>20),'raíz '+root)
  }
  const one=[]
  finger({put:(...a)=>one.push(a)},1,2,.5,6)
  assert.equal(one[0][7],'finger')
})
