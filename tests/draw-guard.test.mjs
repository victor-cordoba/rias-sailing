import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {guardBackend,streak} from '../src/draw-guard.ts'
import {stamped} from '../src/assets.ts'

function rig(){
  const store=new Map(),drawn=[],scopes=[]
  const device={
    createRenderPipeline:d=>({label:d.label}),
    createRenderPipelineAsync:d=>d.bad?Promise.reject(new Error('sombreado')):Promise.resolve({label:d.label}),
    pushErrorScope(){scopes.push(1)},
    popErrorScope:async()=>{scopes.pop();return device.fault?{message:device.fault}:null}
  }
  const backend={device,get:k=>store.get(k)??{},draw(item){if(item.throws)throw new Error('búfer');drawn.push(item.name)}}
  return {store,drawn,scopes,device,backend}
}

test('Un objeto que la tarjeta rechaza se deja sin pintar y los demás siguen',async()=>{
  const {store,drawn,scopes,device,backend}=rig(),told=[]
  guardBackend(backend,m=>told.push(m))
  const good={},bad={},pending={},late={}
  store.set(good,{pipeline:device.createRenderPipeline({label:'mar'})})
  await Promise.resolve()
  device.fault='palabra reservada'
  store.set(bad,{pipeline:device.createRenderPipeline({label:'Gaspar'})})
  await new Promise(r=>setTimeout(r))
  device.fault=undefined
  store.set(late,{pipeline:await device.createRenderPipelineAsync({label:'lancha',bad:true})})
  for(const [name,pipeline] of Object.entries({good,bad,pending,late}))backend.draw({name,pipeline},{})
  backend.draw({name:'roto',pipeline:good,throws:true},{})
  backend.draw({name:'final',pipeline:good},{})
  assert.deepEqual(drawn,['good','final'])
  assert.equal(scopes.length,0)
  assert.equal(told.length,3)
  assert.match(told[0],/Gaspar.*palabra reservada/)
})

test('Solo una racha larga de fallos reabre el juego, y una vez',()=>{
  const stuck=streak(5)
  assert.equal([0,16,17,32,48,2000,2016].some(stuck),false)
  assert.equal([2032,2048,2064,2080,2096].filter(stuck).length,1)
})

test('Cada archivo público viaja con la huella de su versión',()=>{
  const table={'gaspar/gaspar.bin':'0a1b2c3d'}
  assert.equal(stamped('./gaspar/gaspar.bin',table),'./gaspar/gaspar.bin?v=0a1b2c3d')
  assert.equal(stamped('blob:https://x/1',table),'blob:https://x/1')
})

test('Cada fotograma pide solo el siguiente',()=>{
  // Dos peticiones por vuelta se multiplican sin fin y bloquean la página.
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
  assert.equal(main.match(/requestAnimationFrame\(frame\)/g).length,1)
})
