import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {adrift,advance,available,afloat,callGaspar,fetchBale,fetchDuration,fetching,fetchLand,freighterHull,launchWindow,race,raceClock,rafts} from '../src/express.ts'
import {aside,charge,delivery,flight,cut,rescueSequence,toss} from '../src/express-rescue.ts'
import {existsSync,readFileSync} from 'node:fs'
import {gasparRig,parseGaspar} from '../src/gaspar-model.ts'
import {pacer,ladder} from '../src/express-pace.ts'
import {bars,craft} from '../src/express-garage.ts'
import {berth,orbit} from '../src/express-view.ts'
import {pilotId,pilotPose,pilots,standPose} from '../src/express-crew.ts'

const running=(jet,extra={})=>({...race(jet),phase:'run',time:12,distance:1200,speed:90,cargo:3,...extra})

for(const jet of [false,true])test('Gaspar devuelve un solo fardo y la carrera espera · '+(jet?'moto':'planeadora'),()=>{
  const r=rafts[2],s=running(jet,{x:r.x,distance:r.distance-r.halfLength-(jet?2.1:6.9)-.5})
  assert.equal(fetchBale(s),false)
  advance(s,1/60,0,false)
  assert.equal(s.cargo,2)
  assert.ok(adrift(s)&&s.overboard>afloat-.1)
  const before=[s.time,s.distance,s.x,s.speed,s.hull]
  assert.ok(fetchBale(s))
  assert.equal(callGaspar(s),false)
  const tick=raceClock()
  tick(s,fetchLand-2/60,1,true)
  assert.equal(s.cargo,2)
  tick(s,3/60,1,true)
  assert.equal(s.cargo,3)
  tick(s,fetchDuration-fetchLand,0,true)
  assert.equal(fetching(s),false)
  assert.equal(s.cargo,3)
  assert.deepEqual([s.time,s.distance,s.x,s.speed,s.hull].map(n=>n.toFixed(4)).slice(4),before.map(n=>n.toFixed(4)).slice(4))
  assert.ok(s.time-before[0]<.1)
  s.overboard=3
  assert.equal(fetchBale(s),false)
  // His help against a patrol is a separate favour.
  s.distance=700;s.patrol=0
  assert.ok(available(s))
})

test('Un fardo que nadie pide se pierde a los pocos segundos',()=>{
  const s=running(false,{overboard:afloat,distance:700,x:0,patrol:6})
  for(let i=0;i<afloat*60+2;i++)advance(s,1/60,0,false)
  assert.equal(adrift(s),false)
  assert.equal(fetchBale(s),false)
})

test('Salida turbo solo al pisar con el uno',()=>{
  const speeds=[4,launchWindow-.3,-1].map(at=>{
    const s={...race(),phase:'countdown'}
    while(s.phase==='countdown')advance(s,1/60,0,s.delay<=at)
    return s.speed
  })
  assert.ok(speeds[1]>speeds[0]+40)
  assert.equal(speeds[0],speeds[2])
})

test('El fardo vuela del morro al hueco sin saltos y cae sobre su sitio',()=>{
  for(const jet of [false,true]){
    const scene=new T.Scene(),view=rescueSequence(scene,new T.DataTexture(new Uint8Array(4),1,1))
    const cam=new T.PerspectiveCamera(50,390/844),s=running(jet,{x:2,overboard:2,cargo:2})
    assert.ok(fetchBale(s))
    const slot=new T.Vector3(1.4,1.5,-1197),size=new T.Vector3(1.3,.6,.8)
    let previous
    for(let t=0;t<fetchDuration;t+=1/60){
      s.fetch=t
      const bale=new T.Object3D()
      bale.position.copy(slot);bale.scale.copy(size)
      view.draw(aside(s),cam,bale)
      assert.ok(bale.position.toArray().every(Number.isFinite)&&cam.position.toArray().every(Number.isFinite))
      const {arc}=delivery(s,slot)
      if(previous&&!(t>=arc.from+cut&&t-1/60<arc.from+cut))assert.ok(bale.position.distanceTo(previous)<.75,'salto en '+t.toFixed(2))
      if(t>fetchLand+1)assert.ok(bale.position.distanceTo(slot)<.02)
      previous=bale.position.clone()
    }
    const water=view.group.children.find(o=>o.isInstancedMesh)
    assert.ok(water.count<=water.instanceMatrix.count)
    const {arc}=delivery(s,slot)
    assert.ok(flight(arc,toss).y>slot.y+1&&toss>arc.from&&fetchLand<arc.to)
    view.dispose()
    assert.equal(scene.children.length,0)
  }
})

test('El asalto a la patrulla mantiene cámara y salpicaduras finitas en cualquier punto',()=>{
  const scene=new T.Scene(),view=rescueSequence(scene,new T.DataTexture(new Uint8Array(4),1,1))
  for(const jet of [false,true])for(const distance of [300,740,1500,2900,3600]){
    const s=running(jet,{distance,patrol:[1050,1630,2260,2800,3350,3910].findIndex(p=>p-distance<=835&&p>distance)})
    assert.ok(callGaspar(s))
    assert.ok(Math.abs(charge(s).lane)<200)
    for(let t=0;t<4.1;t+=.05){
      s.rescue=t
      const cam=new T.PerspectiveCamera(50,2)
      view.draw(aside(s),cam,new T.Object3D())
      assert.ok(cam.position.toArray().every(Number.isFinite)&&cam.position.y>.4)
    }
  }
  view.dispose()
})

test('La resolución baja antes que los fotogramas y solo sube fuera de la carrera',()=>{
  const slow=pacer(3)
  assert.equal(slow.ratio,1.5)
  for(let i=0;i<600;i++)slow.frame(1/25,false)
  assert.equal(slow.ratio,ladder.at(-1))
  const fast=pacer(3)
  for(let i=0;i<900;i++)fast.frame(1/60,false)
  assert.equal(fast.ratio,1.5)
  for(let i=0;i<900;i++)fast.frame(1/60,true)
  assert.equal(fast.ratio,2)
  for(let i=0;i<120;i++)fast.frame(1/40,false)
  assert.ok(fast.ratio<2)
  const step=fast.ratio
  for(let i=0;i<1200;i++)fast.frame(1/60,true)
  assert.equal(fast.ratio,step)
  assert.equal(pacer(1).ratio,1)
})

test('El selector ofrece dos siluetas distintas con sus prestaciones',()=>{
  assert.deepEqual(craft.map(c=>c.id),['launch','jet'])
  assert.notEqual(craft[0].icon,craft[1].icon)
  for(const c of craft)assert.ok(!/NaN|undefined/.test(c.icon))
  assert.equal(bars(true).match(/<li>/g).length,4)
})

test('Patrón y marineros conservan proporciones humanas al gobernar',()=>{
  for(const jet of [false,true])for(const steer of [-1,0,1])for(const speed of [0,360]){
    const {frames,shafts}=pilotPose(running(jet,{steer,speed}),4.2)
    assert.equal(frames.length,14)
    assert.equal(shafts.length,2)
    for(const f of frames)assert.ok([...f.p,...f.x,...f.y,...f.z].every(Number.isFinite))
    for(const i of [2,8])assert.ok(Math.hypot(...frames[i].p.map((v,k)=>v-frames[i+2].p[k]))<.72)
  }
  for(let t=0;t<6;t+=.3)assert.equal(standPose(t,1).frames.length,14)
})

test('El modelo de Gaspar llega íntegro, gesticula y vuelve a su postura exacta',()=>{
  const file=readFileSync(new URL('../public/gaspar/gaspar.bin',import.meta.url))
  const model=parseGaspar(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),{header,geo}=model
  const {position,normal,feature:trait}=geo.attributes
  assert.ok(geo.index.count===header.indices&&geo.index.array.every(i=>i<header.vertices))
  assert.ok(position.array.every(Number.isFinite)&&position.count===header.vertices)
  // The figure bends on the graphics card: a pose only changes four numbers,
  // and not one vertex is written or sent again.
  const rig=gasparRig(model),{pose}=rig,rest=Array.from(position.array),sent=position.version
  assert.equal(rig.shape.getAttribute('position'),position)
  rig.gesture(.76,.1)
  assert.equal(pose.bow.value,.76)
  assert.ok(Math.abs(pose.shut.value-.9*header.gape)<1e-9)
  rig.flex(1.2,.8)
  assert.ok(Math.abs(pose.sway.value)>.1&&Math.abs(pose.fluke.value)>.05)
  assert.equal(position.version,sent)
  assert.deepEqual(Array.from(position.array),rest)
  rig.gesture(0,1)
  assert.equal(pose.bow.value,0)
  assert.equal(pose.shut.value,0)
  // The speaker does not follow the neck, nor the tail the jaw.
  for(let i=rig.speaker.drawRange.start;i<header.indices;i++)assert.equal(trait.getW(geo.index.getX(i)),1)
  // The shared model stays at rest for the next scene.
  assert.ok(Array.from(normal.array).every(v=>Math.abs(v)<=1.01))
  assert.equal(rig.shape.drawRange.count+rig.speaker.drawRange.count,header.indices)
})

test('Fariña · la cámara de inicio da la vuelta entera sin tocar el carguero',()=>{
  const {x,distance,halfBeam,halfLength}=freighterHull,{distance:d}=race(false)
  for(const jet of [false,true])for(const aspect of [320/568,390/844,1,844/390,16/9,21/9])for(let i=0;i<72;i++){
    const a=i*Math.PI/36,r=orbit(jet,aspect),cx=berth(jet,aspect)+r*Math.sin(a),cd=d-r*Math.cos(a)
    const gap=Math.max(Math.abs(cx-x)-halfBeam,Math.abs(cd-distance)-halfLength)
    assert.ok(gap>2.9,`${jet?'moto':'planeadora'} ${aspect.toFixed(2)} a ${i*5}°: ${gap.toFixed(2)} m`)
  }
})

test('Fariña · Sito es el patrón de la casa y hay retrato y cuerpo de cada uno',()=>{
  assert.equal(pilots[0].id,'sito')
  assert.equal(pilots[0].name,'Sito Miñanco')
  for(const value of [null,'','desconocido'])assert.equal(pilotId(value),'sito')
  for(const {id} of pilots){
    assert.equal(pilotId(id),id)
    assert.ok(existsSync(new URL(`../public/tripulacion/${id}-cara.webp`,import.meta.url)),id)
    if(id!=='gaspar')for(const end of ['.bin','-color.webp','-relief.webp'])
      assert.ok(existsSync(new URL(`../public/tripulacion/${id}${end}`,import.meta.url)),id+end)
  }
})
