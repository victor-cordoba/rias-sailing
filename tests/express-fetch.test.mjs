import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {adrift,advance,available,afloat,callGaspar,fetchBale,fetchDuration,fetching,fetchLand,launchWindow,race,raceClock,rafts} from '../src/express.ts'
import {aside,charge,delivery,flight,cut,rescueSequence,toss} from '../src/express-rescue.ts'
import {readFileSync} from 'node:fs'
import {gasparRig,parseGaspar} from '../src/gaspar-model.ts'
import {pacer,ladder} from '../src/express-pace.ts'
import {bars,craft} from '../src/express-garage.ts'
import {pilotPose,standPose} from '../src/express-crew.ts'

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
  const {position,normal,trait}=geo.attributes
  assert.ok(geo.index.count===header.indices&&geo.index.array.every(i=>i<header.vertices))
  assert.ok(position.array.every(Number.isFinite)&&position.count===header.vertices)
  const rig=gasparRig(model),at=rig.shape.getAttribute('position'),rest=position.array
  rig.gesture(.76,.1)
  let far=0,still=0
  for(let i=0;i<at.count;i++){
    const d=Math.hypot(at.getY(i)-position.getY(i),at.getZ(i)-position.getZ(i))
    far=Math.max(far,d)
    if(trait.getW(i)>.5)still=Math.max(still,d)
  }
  assert.ok(far>.3,'la cabeza baja')
  assert.equal(still,0,'el altavoz no sigue al cuello')
  assert.ok(at.array.every(Number.isFinite))
  rig.gesture(0,1)
  assert.deepEqual(Array.from(at.array),Array.from(rest))
  rig.flex(1.2)
  for(let i=0;i<at.count;i++)if(position.getZ(i)<0)assert.equal(at.getY(i),position.getY(i))
  // The shared model stays at rest for the next scene.
  assert.ok(Array.from(normal.array).every(v=>Math.abs(v)<=1.01))
  assert.equal(rig.shape.drawRange.count+rig.speaker.drawRange.count,header.indices)
})

test('Las aletas de Gaspar apuntan a su mando por separado, también con la cabeza baja',()=>{
  const file=readFileSync(new URL('../public/gaspar/gaspar.bin',import.meta.url))
  const model=parseGaspar(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
  const rest=model.geo.getAttribute('position'),trait=model.geo.getAttribute('trait')
  const tip=[0,0]
  for(let i=0;i<rest.count;i++){
    if(trait.getW(i)>.5||trait.getZ(i)||rest.getZ(i)>0||rest.getY(i)>-.2)continue
    if(rest.getX(i)<rest.getX(tip[0]))tip[0]=i
    if(rest.getX(i)>rest.getX(tip[1]))tip[1]=i
  }
  const rig=gasparRig(model),at=rig.shape.getAttribute('position'),q=new T.Vector3(),r=new T.Vector3()
  for(const [nod,right] of [[0,{x:.45,y:-.6,z:-.7}],[.6,{x:.2,y:-.7,z:-.4}]]){
    rig.gesture(nod,.4)
    rig.fins(undefined,right)
    const a=.24*nod,y=-.135+.13,z=-.5+.47
    r.set(.215,-.13+y*Math.cos(a)+z*Math.sin(a),-.47-y*Math.sin(a)+z*Math.cos(a))
    q.fromBufferAttribute(at,tip[1]).sub(r).normalize()
    assert.ok(q.dot(new T.Vector3(right.x,right.y,right.z).sub(r).normalize())>.999)
    assert.equal(at.getX(tip[0]),rest.getX(tip[0]),'la otra aleta no se mueve')
    assert.ok(at.array.every(Number.isFinite))
  }
  rig.fins()
  rig.gesture(0,1)
  assert.deepEqual(Array.from(at.array),Array.from(rest.array))
})
