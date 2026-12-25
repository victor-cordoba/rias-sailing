import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {start} from '../src/sim.ts'
import {fleet} from '../src/fleet.ts'
import {watches,previewVisit,orcaStay,stay} from '../src/arroaces.ts'
import {swim,shove,shoves,jams,sizes} from '../src/orca-visit.ts'
import {splashes} from '../src/splash.ts'

const clear=()=>0
const family=rough=>({kind:'orcas',start:0,count:3,side:1,play:false,rough})

test('Las orcas salen pocas veces, nunca en una práctica ni con el barco tocado',()=>{
  assert.equal(previewVisit('orcas'),'orcas')
  assert.equal(previewVisit('orcas-ataque'),'orcas-ataque')
  const s=start()
  s.time=120
  // The single roll leaves Gaspar and the dolphins where they were.
  for(const [roll,kind] of [[.05,'gaspar'],[.5,'arroaces'],[.85,'arroaces'],[.9,'orcas']]){
    const watch=watches(clear,[],()=>roll)
    watch.update({...s,time:0},true)
    assert.equal(watch.update(s,true).kind,kind)
  }
  const sure=()=>.95
  let watch=watches(clear,[],sure)
  watch.update({...s,time:0},true,false)
  assert.equal(watch.update(s,true,false).kind,'arroaces')
  for(const hurt of [{fault:'halyard'},{damage:12}]){
    watch=watches(clear,[],sure)
    watch.update({...s,time:0},true)
    assert.equal(watch.update({...s,...hurt},true).kind,'arroaces')
  }
  // Half of the families are calm: the second roll decides.
  const rolls=[.5,.95,.2,.3]
  watch=watches(clear,[],()=>rolls.shift()??.95)
  watch.update({...s,time:0},true)
  const visit=watch.update(s,true)
  assert.equal(visit.kind,'orcas')
  assert.equal(visit.count,3)
  assert.equal(visit.rough,true)
  assert.equal(stay(visit),orcaStay)
  watch.reset('orcas-ataque')
  assert.equal(watch.update(s,true).rough,true)
  watch.reset('orcas')
  assert.equal(watch.update(s,true).rough,false)
})

test('Unas orcas trabadas en el timón siguen ahí aunque el barco pierda arrancada',()=>{
  const s=start(),watch=watches(clear,[],()=>.5)
  watch.reset('orcas-ataque')
  const visit=watch.update(s,true)
  Object.assign(s,{time:17,speed:.3,yaw:14})
  assert.equal(watch.update(s,true),visit)
  s.time=orcaStay+.1
  assert.equal(watch.update(s,true),undefined)
  // Land or traffic still ends it.
  Object.assign(s,{speed:2.4,yaw:0})
  watch.reset('orcas')
  assert.ok(watch.update(s,true))
  assert.equal(watches(clear,[{x:s.x,z:s.z-20,radius:4}],()=>.5).update(s,true),undefined)
})

test('Las orcas mansas no tocan el barco: nadan por el través, respiran y saltan lejos del casco',()=>{
  for(const id of ['j80','oceanis','ilca','cat16']){
    const s=start(id),visit=family(false),before=JSON.stringify(s)
    let highest=-9,blows=0
    for(let t=0;t<orcaStay;t+=1/60){
      s.time=t
      assert.equal(shove(s,visit),-1)
      for(let i=0;i<3;i++){
        const v=swim(s,visit,i)
        // Never closer than a boat hook, on the side they chose.
        assert.ok(v.side>fleet[id].beam/2+3,`${id} ${i} ${t}`)
        assert.ok(Number.isFinite(v.x+v.z+v.depth+v.pitch+v.yaw+v.roll))
        if(i===1)highest=Math.max(highest,v.depth)
        if(v.blow>=0&&v.blow<1/60)blows++
        if(t<.4||t>orcaStay-.4)assert.ok(v.depth< -2.4*sizes[i],'aparecen y se van por debajo')
      }
    }
    s.time=0
    assert.equal(JSON.stringify(s),before)
    assert.ok(highest>1.2,'la hembra sale del agua')
    assert.ok(blows>8)
  }
})

test('Las orcas bravas empujan el timón, lo traban al tercer golpe y no dañan el casco',()=>{
  for(const id of ['j80','oceanis','ilca','cat16']){
    const s=start(id),visit=family(true),half=fleet[id].length/2
    const hits=[]
    let speed=s.speed
    for(let t=0;t<orcaStay;t+=1/60){
      s.time=t
      const heading=s.heading,k=shove(s,visit)
      if(k>=0){
        hits.push(k)
        assert.ok(Math.abs(s.yaw)>5)
        assert.ok(s.speed<speed)
        assert.equal(s.fault,k>=jams?'rudder':undefined)
        // The whale whose turn it is has its nose at the blade.
        const v=swim(s,visit,k%2)
        assert.ok(Math.abs(v.f+half+3.1*sizes[k%2]-.55)<.6,`${id} golpe ${k}`)
        assert.ok(Math.abs(v.side)<1)
        s.yaw=0
        speed=s.speed
      }
      assert.equal(s.heading,heading)
      for(let i=0;i<3;i++){
        const v=swim(s,visit,i)
        // Always abaft the beam: nothing swims through the keel.
        assert.ok(v.f< -half+.2,`${id} ${i} ${t}`)
      }
    }
    assert.deepEqual(hits,shoves.map((_,k)=>k))
    assert.equal(s.damage,0)
    assert.equal(s.fault,'rudder')
  }
  // A rudder already jammed, or a visit of dolphins, is left alone.
  const s=start()
  s.time=shoves[jams]
  assert.equal(shove(s,{...family(true),kind:'arroaces'}),-1)
  assert.equal(shove(s,undefined),-1)
})

test('La espuma del salto sigue el agua y las gotas son trazos finos, no placas',()=>{
  const water=splashes(2,'Espuma de prueba')
  const level=(x,z)=>.5+.02*x-.01*z
  water.burst(0,10,20,5,2.5)
  assert.deepEqual(water.draw(4.9,level),{arcs:0,flying:0})
  const {arcs,flying}=water.draw(5.4,level)
  assert.equal(arcs,1)
  assert.ok(flying>40)
  const rings=water.group.getObjectByName('Espuma de prueba'),p=rings.geometry.attributes.position
  for(let i=0;i<41*4;i++)assert.ok(Math.abs(p.getY(i)-.032-level(p.getX(i),p.getZ(i)))<1e-4)
  const drops=water.group.getObjectByName('Gotas'),d=drops.geometry.attributes.position
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let i=0;i<flying;i++){
    a.fromBufferAttribute(d,3*i);b.fromBufferAttribute(d,3*i+1);c.fromBufferAttribute(d,3*i+2)
    // A head a few centimetres across at most, with a longer tail.
    assert.ok(b.distanceTo(c)<.06)
    assert.ok(a.distanceTo(b)>b.distanceTo(c))
    assert.ok(a.distanceTo(b)<.6)
  }
  assert.deepEqual(water.draw(12,level),{arcs:0,flying:0})
  water.clear()
})
