import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {Scene,Color} from 'three/webgpu'
import {homes,idleHomes} from '../src/homes.ts'
import {shoreRetries} from '../src/rias-carga.ts'
import {arrivals} from '../src/arrivals.ts'

const later=()=>new Promise(done=>setImmediate(done))
const server=(status,headers)=>new Response(null,{status,headers})

function start(){
  const asked=new Set(['4-3','4-4']),loads=[]
  let time=0,online=true
  const r=shoreRetries(asked,(_,x,z,mag)=>Math.abs(x)<(mag?2000:1000),
    (key,n)=>loads.push([key,n]),()=>time,()=>online)
  return {...r,asked,loads,at:t=>time=t,network:b=>online=b}
}

test('Una interrupción no repite la descarga cada fotograma ni detrás de una carta',()=>{
  const r=start()
  assert.ok(r.failed('4-3',0))
  r.at(699)
  for(let i=0;i<50;i++)r.view(0,0,false)
  r.at(700)
  r.tick(()=>false)
  r.network(false)
  r.tick(()=>true)
  assert.deepEqual(r.loads,[])
  r.network(true)
  r.tick(()=>true)
  for(let i=0;i<80;i++)r.tick(()=>true)
  assert.deepEqual(r.loads,[['4-3',1]])
  assert.ok(r.failed('4-3',1,server(503)))
  r.at(3499)
  r.tick()
  assert.equal(r.loads.length,1)
  r.at(3500)
  r.tick()
  assert.equal(r.failed('4-3',2,server(503)),false)
  r.at(1e9)
  r.tick()
  assert.deepEqual(r.loads,[['4-3',1],['4-3',2]])
  assert.ok(r.asked.has('4-3'))
  r.view(1200,0,false)
  assert.deepEqual([...r.asked],['4-4'])
})

test('Un archivo ausente no se vuelve a pedir y un 429 respeta Retry-After',()=>{
  const r=start()
  assert.equal(r.failed('4-3',0,server(404)),false)
  assert.equal(r.failed('4-4',0,server(429,{'Retry-After':'12'})),true)
  r.at(11999)
  r.view(1200,0,true)
  assert.deepEqual(r.loads,[])
  r.at(12000)
  r.tick()
  assert.deepEqual(r.loads,[['4-4',1]])
})

test('Al separarse del muelle se descarta la repetición sin retener la clave',()=>{
  const r=start()
  r.failed('4-3',0,server(502))
  r.at(1000)
  r.view(3100,1200,false)
  r.view(0,0,false)
  assert.deepEqual(r.loads,[])
  assert.ok(!r.asked.has('4-3'))
})

for(const fault of ['503','corte','truncado']){
  test('Regreso del caserío de Cangas con la simulación en pausa tras '+fault,async t=>{
    const bytes=await readFile(new URL('../public/geodata/casas-4-3.bin',import.meta.url))
    const before=arrivals.count,scene=new Scene(),requests=[]
    let clock=300
    t.mock.method(performance,'now',()=>clock)
    t.mock.method(globalThis,'fetch',async (url,opts)=>{
      requests.push([url,opts?.cache])
      if(requests.length===1){
        if(fault==='corte')throw new TypeError('Failed to fetch')
        return fault==='503'?server(503):new Response(bytes.subarray(0,200))
      }
      return new Response(bytes)
    })
    const draw=homes(scene,()=>1,new Color(),['4-3'],[])
    draw(-4380,-1730,true)
    await later()
    clock+=701
    idleHomes(scene,()=>false)
    assert.equal(requests.length,1)
    assert.equal(scene.children.length,0)
    idleHomes(scene,()=>true)
    await later()
    for(let i=0;i<80;i++)idleHomes(scene,()=>true)
    assert.deepEqual(requests,[['./geodata/casas-4-3.bin',undefined],['./geodata/casas-4-3.bin','reload']])
    assert.ok(scene.children.some(m=>m.name==='Casas · Xunta'&&m.visible&&m.geometry.drawRange.count>0))
    assert.ok(arrivals.count>before,'Falta pedir un nuevo dibujo tras llegar los edificios')
    const end=arrivals.count
    for(let i=0;i<80;i++)idleHomes(scene,()=>true)
    assert.equal(arrivals.count,end)
  })
}
