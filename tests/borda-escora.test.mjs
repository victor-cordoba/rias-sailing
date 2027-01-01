import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {rescuePress} from '../src/capsize.ts'
import {heelLift} from '../src/displacement.ts'
import {seaOrder} from '../src/dry-well.ts'
import {fleet} from '../src/fleet.ts'
import {makeGreenWater} from '../src/green-water.ts'
import {hullLap} from '../src/hull-lap.ts'
import {station} from '../src/lines-plan.ts'
import {placeHull} from '../src/player-boat.ts'
import {cruiserFrame,dinghyFrame} from '../src/sections.ts'
import {defaults,rad,start,step} from '../src/sim.ts'
import {waterGrid} from '../src/water-grid.ts'

test('La consulta próxima usa exactamente las celdas de la malla incluso en sus bordes',()=>{
  const grid=waterGrid()
  for(const axis of ['x','z']){
    const samples=axis==='x'?grid.lines.xs:grid.lines.zs
    const check=v=>{
      const k=grid.cell(v,axis)
      assert.ok(k>=0&&k<samples.length-1)
      assert.ok((k===0||v>=samples[k])&&(k===samples.length-2||v<samples[k+1]),axis+' '+v)
    }
    for(const v of samples)for(const d of [-1e-8,0,1e-8])check(v+d)
    for(let i=-16385;i<=16385;i++)check(i/2048)
  }
})

// Independent measurements at the top of the shell, in local metres.
function edge(id,z,side){
  if(id==='ilca'){
    const {w,edge}=dinghyFrame(z)
    return new T.Vector3(side*.979*w,edge,z)
  }
  if(id==='oceanis'){
    const {beam,deck}=cruiserFrame(z)
    return new T.Vector3(side*.981*beam,deck,z)
  }
  const {beam,sheer}=station(z)
  return new T.Vector3(side*.985*beam,sheer,z)
}

for(const id of ['ilca','j80','oceanis'])test(id+' · el agua embarcada llega a la ola en la vertical de la regala',()=>{
  const boat=new T.Group(),green=makeGreenWater(boat)
  const wash=boat.getObjectByName('Agua embarcada · regala')
  const {position,color}=wash.geometry.attributes
  const s={...start(id),x:-14209.21,z:2273.11,time:44.3,speed:3.7}
  const cx=Math.round(s.x*2)/2,cz=Math.round(s.z*2)/2
  for(const side of [-1,1])for(const level of [0,1.17])for(const pitch of [-.091,.12]){
    s.heel=side*fleet[id].maxHeel
    boat.position.set(s.x,level+heelLift(id,s.heel),s.z)
    boat.rotation.set(pitch,-1.06,-s.heel*rad,'YXZ')
    boat.updateMatrix()
    for(const section of [25,32,40])for(const depth of [.045,.14,.214]){
      const z=fleet[id].length*(section/64-.5)
      const local=edge(id,z,side),rim=local.clone().applyMatrix4(boat.matrix)
      const wave=(x,z)=>rim.y+depth+.04*(x+cx-rim.x)-.063*(z+cz-rim.z)
      green.update(s,cx,cz,wave)
      assert.ok(wash.visible)
      const k=((side>0?65:0)+section)*7+1
      const lip=new T.Vector3().fromBufferAttribute(position,k).applyMatrix4(boat.matrix)
      assert.ok(color.getW(k)>.9)
      // The film is lifted six millimetres off the deck to avoid flicker.
      const gap=lip.y-wave(lip.x-cx,lip.z-cz)
      assert.ok(gap>0&&gap<.007,'labio fuera del mar en '+[side,section,depth,gap])
      assert.ok(Math.hypot(lip.x-rim.x,lip.z-rim.z)<.0061)
      const toe=side*position.getX(k+5)
      assert.ok(toe>.56*Math.abs(local.x)&&toe<Math.abs(local.x))
    }
  }
})

test('La marea actualiza el anillo en pausa y las dos superficies esperan a la tapa del J/80',()=>{
  const scene=new T.Group(),lap=hullLap(scene),pose=new T.Group()
  const water=scene.getObjectByName('Agua contra el casco'),p=water.geometry.attributes.position
  const mat=new T.MeshBasicMaterial()
  assert.equal(water.renderOrder,seaOrder)
  for(const id of ['ilca','j80','oceanis','cat16']){
    const s={...start(id),time:17.5,heel:fleet[id].maxHeel}
    const draw=level=>{
      pose.position.y=level+heelLift(id,s.heel)
      pose.rotation.set(0,0,-s.heel*rad,'YXZ')
      lap.draw(s,0,0,()=>level,level,pose,mat,()=>.41)
    }
    draw(0)
    const first=p.array.slice(),version=p.version
    draw(0)
    assert.equal(p.version,version)
    draw(1.17)
    const count=id==='cat16'?p.count:p.count/2
    for(let i=0;i<count;i++){
      assert.ok(Math.abs(p.getY(i)-first[3*i+1]-1.17)<1e-5)
      assert.equal(p.getX(i),first[3*i])
      assert.equal(p.getZ(i),first[3*i+2])
    }
    s.heel*=-1
    draw(1.17)
    assert.ok(p.version>version+1)
    s.capsize={phase:'swim'}
    draw(1.17)
    assert.equal(water.visible,false)
  }
})

test('ILCA · la ola que rebasa la regala sustituye al reborde elevado, sin duplicar la espuma',()=>{
  const scene=new T.Group(),lap=hullLap(scene),pose=new T.Group(),mat=new T.MeshBasicMaterial()
  const surface=scene.getObjectByName('Agua contra el casco').geometry.attributes.position
  const foam=scene.getObjectByName('Espuma contra el casco').geometry.attributes.veil
  const s={...start('ilca'),speed:3.7,time:27}
  for(const side of [-1,1]){
    const lip=6*(side<0?15:67)+1
    for(const heel of [0,36,0]){
      s.heel=side*heel
      pose.position.y=heelLift(s.boat,s.heel)
      pose.rotation.z=-s.heel*rad
      lap.draw(s,0,0,()=>0,0,pose,mat,()=>.96)
      assert.ok(side*surface.getX(lip)>.5)
      if(heel){
        assert.ok(surface.getY(lip)<0)
        assert.equal(foam.getW(lip),0)
      }else{
        assert.ok(surface.getY(lip)>0)
        assert.ok(foam.getW(lip)>0)
      }
    }
  }
})

for(const id of ['ilca','cat16'])test(id+' · el anillo se retira al volcar y vuelve al reembarcar',()=>{
  for(const from of [15,195]){
    const scene=new T.Group(),pose=new T.Group(),mat=new T.MeshBasicMaterial()
    const green=makeGreenWater(pose),lap=hullLap(scene)
    const wash=pose.getObjectByName('Agua embarcada · regala')
    const rim=scene.getObjectByName('Agua contra el casco')
    const s=start(id),cat=id==='cat16',flat=()=>0
    const wind={...defaults(),wind:cat?25:19,sheet:cat?22:5,from}
    function show(){
      placeHull(pose,s,0,flat)
      lap.draw(s,s.x,s.z,flat,0,pose,mat,()=>.45)
      green.update(s,s.x,s.z,flat,Math.abs(s.heel)<55)
      assert.equal(rim.visible,!s.capsize)
      if(cat||Math.abs(s.heel)>=55)assert.equal(wash.visible,false)
    }
    for(let i=0;i<1800&&!s.capsize;i++)step(s,wind,1/60)
    assert.equal(s.capsize?.phase,'fall')
    for(const phase of ['fall','swim','right','board']){
      assert.equal(s.capsize?.phase,phase)
      if(phase==='swim')assert.equal(Math.abs(s.heel),95)
      rescuePress(s,true)
      for(let i=0;i<360&&s.capsize?.phase===phase;i++){
        if(i%15===0)show()
        step(s,{...wind,sheet:74},1/60)
      }
    }
    assert.equal(s.capsize,undefined)
    show()
    assert.equal(wash.visible,false)
  }
})
