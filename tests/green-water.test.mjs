import {heelLift} from '../src/displacement.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshStandardNodeMaterial} from 'three/webgpu'
import {makeGreenWater} from '../src/green-water.ts'
import {makeWake} from '../src/wake.ts'
import {placeHull} from '../src/player-boat.ts'
import {start} from '../src/sim.ts'

test('Varada · la ola apenas mueve los tres cascos hasta desencallar',()=>{
  const boat=new Group()
  for(const id of ['j80','ilca','oceanis'])for(const level of [0,.44,1.2]){
    const s={...start(id),x:134,z:96,heel:6,speed:0,grounded:true,
      aground:{time:9,closing:0,sand:true,slide:0,slew:0,pitch:0,roll:0,rise:0,vp:0,vr:0,lean:0}}
    const wave=(x,z,t)=>level+.35*Math.cos(t)+.04*(x-s.x)+.02*(z-s.z)
    placeHull(boat,s,level,wave)
    const resting=boat.quaternion.clone()
    for(const time of [.3,1,Math.PI]){
      s.time=time
      placeHull(boat,s,level,wave)
      assert.ok(Math.abs(boat.position.y-level-heelLift(id,s.heel))<.03)
      assert.ok(boat.quaternion.angleTo(resting)<.004)
    }
    s.grounded=false
    s.aground=undefined
    s.time+=9
    placeHull(boat,s,level,wave)
    assert.ok(Math.abs(boat.position.y-heelLift(id,s.heel)-wave(s.x,s.z,s.time))<1e-6)
    assert.ok(boat.quaternion.angleTo(resting)>.01)
  }
})

test('La regala usa la pose del casco y la ola bajo cada banda, incluso sin arrancada',()=>{
  const boat=new Group(),green=makeGreenWater(boat),sheet=boat.children[0]
  const {position:p,color:c}=sheet.geometry.attributes
  const active=()=>Array.from({length:p.count},(_,k)=>k).filter(k=>c.getW(k)>.05)
  const x0=-14566.25,z0=3109.125
  boat.position.set(x0,0,z0)
  for(const id of ['ilca','j80','oceanis']){
    const s={...start(id),time:3.26,speed:0,heel:0}
    const angle=(id==='ilca'?24:36)*Math.PI/180
    for(const sign of [-1,1]){
      const roll=-sign*angle
      boat.rotation.set(0,0,roll,'YXZ')
      // On a matching wave slope the boat is level relative to the water.
      green.update(s,x0+.25,z0,x=>(x+.25)*Math.tan(roll))
      assert.equal(sheet.visible,false)
      green.update(s,x0+.25,z0,()=>0)
      assert.ok(sheet.visible)
      const wet=active()
      assert.ok(wet.length>30)
      assert.ok(wet.every(k=>sign*p.getX(k)>0))
      assert.ok(wet.every(k=>c.getW(k)<=1&&Number.isFinite(p.getY(k))))
      green.update(s,x0+.25,z0,()=>0,false)
      assert.equal(sheet.visible,false)
    }
  }
})

test('Pausa, marea y cambios de barco conservan la película y las gotas en coordenadas de cubierta',()=>{
  const boat=new Group(),green=makeGreenWater(boat),sheet=boat.children[0]
  const {position:p,color:c,uv}=sheet.geometry.attributes
  const wave=(x,z)=>.09*Math.sin(2.2*x-.82*z)
  for(const boatId of ['j80','ilca','oceanis','j80']){
    const s={...start(boatId),time:4.7,speed:3.6}
    boat.position.set(102.15,0,48.94)
    boat.rotation.set(.07,-1.23,-.62,'YXZ')
    green.update(s,102,49,wave)
    assert.ok(sheet.visible)
    const before=p.array.slice(),veil=c.array.slice(),phase=uv.array.slice()
    green.update(s,102,49,wave)
    assert.deepEqual(before,p.array)
    assert.deepEqual(veil,c.array)
    assert.deepEqual(phase,uv.array)
    boat.position.y=1.37
    green.update(s,102,49,(x,z)=>wave(x,z)+1.37)
    assert.ok(p.array.every((v,k)=>Math.abs(v-before[k])<1e-5))
    assert.ok(c.array.every((v,k)=>Math.abs(v-veil[k])<1e-5))
    green.update({...s,time:s.time+1/60},102,49,(x,z)=>wave(x,z)+1.37)
    assert.notDeepEqual(phase,uv.array)
    assert.notDeepEqual(before,p.array)
  }
})

test('Ambos mares y la espuma de jugador comparten el recorte sin volver opaca la estela',()=>{
  const boat=new Group(),green=makeGreenWater(boat)
  for(const sea of [new MeshStandardNodeMaterial(),new MeshStandardNodeMaterial()]){
    green.seal(sea)
    assert.ok(sea.opacityNode)
    assert.equal(sea.alphaTest,.5)
    assert.equal(sea.transparent,false)
  }
  const scene=new Group()
  makeWake(scene,undefined,false,green.seal)
  const foam=scene.children[0].material
  assert.ok(foam.opacityNode)
  assert.equal(foam.transparent,true)
  assert.equal(foam.alphaTest,0)
})
