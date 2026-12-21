import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {manualTide,inland} from '../src/tide.ts'
import {coastField} from '../src/height-field.ts'
import {contact} from '../src/navigation.ts'
import {start} from '../src/sim.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('cies'))

test('El nivel manual solo admite el intervalo simulado y respeta la fase del oleaje',()=>{
  const tide=manualTide(height)
  assert.equal(tide.level,0)
  const samples=[[-16200,3840,176,1],[-14106,2350,1745,.7],[150,-60,3,0],[5558,-4933,90,1]]
  const base=samples.map(p=>tide.surface(...p))
  for(const level of [.4,.8,1.2,0]){
    tide.set(level)
    samples.forEach((p,i)=>assert.ok(Math.abs(tide.surface(...p)-base[i]-level)<1e-10))
  }
  for(const bad of [NaN,-.01,1.21,Infinity])assert.throws(()=>tide.set(bad),RangeError)
  assert.equal(tide.level,0)
})

test('Rodas · el agua avanza por el arenal sin dar paso sobre terreno sin sonda',()=>{
  for(const [z,ref] of [[2368,4.25],[2510,12.25]]){
    let x=-14016
    while(x> -14500&&height(x,z)===0)x-=.25
    assert.ok(height(x,z)>0)
    const distance=level=>inland(height,x,z,-1,0,level,47)
    assert.equal(distance(0),0)
    assert.ok(distance(.4)<=distance(.8)&&distance(.8)<=distance(1.2))
    const high=distance(1.2)
    assert.ok(Math.abs(high-ref)<=.5)
    const wet=x-high+.25
    assert.ok(height(wet,z)>0&&height(wet,z)<=1.2)
    assert.ok(height(x-high,z)>1.2)
    assert.equal(contact({...start(),x:wet,z},height,[]),'Encallado')
    console.log('Rodas Z',z,'avance simulado a +1,2 m',high,'m')
  }
})

test('El borde busca la primera duna y acota el recorrido de perfiles planos',()=>{
  assert.equal(inland(x=>x>=3&&x<=6?2:0,0,0,1,0,1,20),3)
  assert.equal(inland(()=>.1,0,0,0,-1,1,22),22)
})

import {Scene} from 'three/webgpu'
import {makeWake} from '../src/wake.ts'

test('En pausa se eleva la misma estela sin registrar puntos ficticios',()=>{
  const scene=new Scene(),wake=makeWake(scene)
  const s=start()
  wake(s,0,0,()=>0,0)
  s.time=1
  wake(s,0,0,()=>0,0)
  const g=scene.children[0].geometry
  const length=g.drawRange.count
  assert.ok(length>0)
  const p=g.attributes.position
  const y=p.getY(1)
  wake(s,0,0,()=>1.2,1.2)
  assert.equal(g.drawRange.count,length)
  assert.ok(Math.abs(p.getY(1)-y-1.2)<1e-5)
})
