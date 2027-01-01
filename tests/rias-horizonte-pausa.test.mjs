import assert from 'node:assert/strict'
import test from 'node:test'
import {Color,Scene} from 'three/webgpu'
import {arrivals} from '../src/arrivals.ts'
import {homes,idleHomes} from '../src/homes.ts'
import {shoreRest} from '../src/rias-horizonte.ts'

test('Caserío en pausa · agrupa la primera orilla y el final y se detiene sin temporizadores',()=>{
  let groups=0
  const rest=shoreRest(()=>++groups<=57?'shown':'empty',()=>true)
  rest.request('puerto')
  rest.request('orilla')
  rest.frame(-4544,-1450,false,'empty')
  rest.ready('puerto')
  for(let i=0;i<320;i++)assert.equal(rest.idle(),false)
  assert.equal(groups,0)
  rest.ready('orilla')
  const events=[]
  for(let i=1;i<=320;i++){
    const prev=groups
    if(rest.idle())events.push(i)
    assert.ok(groups-prev<=1)
  }
  assert.deepEqual(events,[16,58])
  assert.equal(groups,58)
})

test('Caserío en pausa · el aviso de un lugar anterior no reactiva ni bloquea la carga actual',()=>{
  const builds=[]
  const rest=shoreRest((x,z,m)=>{builds.push([x,z,m]);return 'empty'},(key,x)=>key===(x<0?'Cangas':'Rande'))
  rest.request('Cangas')
  rest.frame(-4544,-1450,false,'empty')
  rest.request('Rande')
  rest.frame(5558,-4933,true,'empty')
  rest.ready('Rande')
  assert.equal(rest.idle(),false)
  assert.deepEqual(builds,[[5558,-4933,true]])
  rest.ready('Cangas')
  assert.equal(rest.idle(),false)
  assert.equal(builds.length,1)
  rest.request('Rande')
  rest.frame(-14016,2368,false,'shown')
  rest.ready('Rande')
  assert.equal(rest.idle(),false)
  assert.equal(builds.length,1)
})

test('Caserío en pausa · no repinta lotes ocultos ni vuelve a avisar si ya hubo un dibujo',()=>{
  const steps=['hidden','hidden','empty','shown','empty']
  const rest=shoreRest(()=>steps.shift(),()=>true)
  rest.frame(0,0,false,'shown')
  assert.equal(rest.idle(),false)
  assert.equal(rest.idle(),false)
  assert.equal(rest.idle(),false)
  rest.frame(0,0,false,'shown')
  assert.equal(rest.idle(),false)
  rest.frame(0,0,false,'hidden')
  assert.equal(rest.idle(),false)
  assert.equal(steps.length,0)
})

// Dos teselas de dieciséis celdas. Una casa de doce metros en cada
// centro garantiza que las pruebas de alcance no excluyan la fachada.
function block(){
  const data=new ArrayBuffer(8+16*10),v=new DataView(data)
  v.setUint32(0,0x43415331)
  v.setUint32(4,16,true)
  for(let i=0;i<16;i++){
    const a=8+10*i
    v.setUint16(a,(i%4*1024+512)*10,true)
    v.setUint16(a+2,(Math.floor(i/4)*1024+512)*10,true)
    v.setUint8(a+4,16);v.setUint8(a+5,16);v.setUint8(a+7,48)
  }
  return data
}

test('Caserío · al navegar solo trabaja el dibujo normal y en pausa solo avanzan los turnos libres',async()=>{
  const original=globalThis.fetch,start=arrivals.count
  try{
    for(const paused of [false,true]){
      const scene=new Scene(),build=homes(scene,()=>8,new Color(),['4-3','5-3'],[])
      const draw=()=>build(-2048,0,false)
      let release
      const gate=new Promise(done=>release=done)
      globalThis.fetch=async()=>{await gate;return new Response(block())}
      draw()
      let shown=arrivals.count,redraws=0
      release()
      await new Promise(done=>setImmediate(done))
      assert.equal(scene.children.length,0)
      assert.equal(arrivals.count,shown)
      if(paused){
        for(let j=0;j<48;j++)idleHomes(scene,()=>false)
        assert.equal(scene.children.length,0)
      }
      for(let i=0;i<90;i++){
        const n=scene.children.length
        if(!paused||shown!==arrivals.count){
          draw()
          redraws++
          shown=arrivals.count
        }else idleHomes(scene,()=>true)
        assert.ok(scene.children.length-n<=1)
      }
      assert.equal(scene.children.length,32)
      assert.equal(redraws,paused?2:90)
      assert.equal(arrivals.count-start,paused?2:0)
      for(let j=0;j<100;j++)idleHomes(scene,()=>assert.fail('Consulta de paneles sin trabajo pendiente'))
      assert.equal(arrivals.count,shown)
      scene.traverse(o=>o.geometry?.dispose())
    }
  }finally{
    globalThis.fetch=original
    arrivals.count=start
  }
})
