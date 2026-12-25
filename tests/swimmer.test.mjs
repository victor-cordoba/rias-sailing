import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {swimmer,swimmerFrames} from '../src/swimmer.ts'
import {start} from '../src/sim.ts'
import {advanceRescue,letGo,tumble} from '../src/capsize.ts'
import {swimPose} from '../src/rescue-view.ts'
import {placeHull} from '../src/player-boat.ts'

const pose={x:1983.12,y:.71,z:-2814,heading:0,time:0,swimming:true,effort:0}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' frente a '+b)

test('ILCA · la brazada alterna entrada, tracción y recobro sin estirar las extremidades',()=>{
  const high=[-1,-1],low=[1,1]
  for(const swimming of [true,false])for(let i=0;i<180;i++){
    const frames=swimmerFrames({...pose,time:i/60,swimming})
    assert.ok(frames[1].p[1]>.02)
    for(let side=0;side<2;side++){
      const arm=2+6*side
      for(const [j,n] of [[arm,.318],[arm+1,.34],[arm+3,.439],[arm+4,.425]]){
        const joint=frames[j],next=frames[j+1]
        assert.ok(Math.abs(Math.hypot(...joint.y)-n)<.001)
        for(let k=0;k<3;k++)close(joint.p[k]+joint.y[k],next.p[k])
      }
      if(!swimming)continue
      const hand=frames[arm+2].p
      high[side]=Math.max(high[side],hand[1])
      low[side]=Math.min(low[side],hand[1])
      if(hand[1]>.17)assert.ok(frames[side?4:10].p[1]<-.17)
    }
  }
  assert.ok(high.every(y=>y>.21)&&low.every(y=>y<-.25))
})

test('ILCA · ambas manos permanecen en el canto de la orza al hacer palanca en cualquier rumbo',()=>{
  for(const heading of [0,.58,Math.PI/2,Math.PI,-2.19])for(const height of [-.02,.14,.32]){
    const direction=new T.Vector3(Math.sin(heading),0,-Math.cos(heading))
    const grip=new T.Vector3(pose.x,pose.y+height,pose.z).addScaledVector(direction,.51)
    const reference=grip.clone()
    const angle=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-heading)
    let start
    for(let i=0;i<=60;i++){
      const frames=swimmerFrames({...pose,heading,grip,swimming:false,time:i/60,effort:i/60})
      for(const j of [4,10]){
        const hand=new T.Vector3(...frames[j].p).applyQuaternion(angle)
        hand.add(new T.Vector3(pose.x,pose.y,pose.z))
        assert.ok(hand.distanceTo(grip)<.1)
        close(hand.y-grip.y,.022)
        const offset=hand.sub(grip)
        close(offset.x*Math.cos(heading)+offset.z*Math.sin(heading),j===4?-.085:.085)
        close(Math.hypot(...frames[j-1].y),.34)
        close(Math.hypot(...frames[j-2].y),.318)
      }
      if(!i)start=frames[1].p
      if(i===60){
        assert.ok(frames[1].p[1]>start[1]+.06)
        assert.ok(frames[1].p[2]>start[2]+.12)
      }
    }
    assert.deepEqual(grip,reference)
  }
})

test('ILCA · patrón elegido, chaleco y espuma siguen el reloj físico y desaparecen al reembarcar',()=>{
  const scene=new T.Scene(),draw=swimmer(scene),root=scene.children[0]
  draw(undefined,'nemo')
  assert.ok(!root.visible)
  assert.equal(root.children.length,0)
  const active=new Set()
  for(const crew of ['nemo','gabi','infiesta','patoso','pirata','capitan','gaspar']){
    const swim={...pose,time:.013,heading:Math.PI/2}
    draw(swim,crew)
    scene.updateMatrixWorld()
    assert.ok(root.visible)
    assert.deepEqual(root.position.toArray(),[pose.x,pose.y,pose.z])
    close(new T.Vector3(0,0,-1).applyQuaternion(root.quaternion).x,1)
    const vest=root.children.find(g=>g.isGroup)
    const drops=root.children.find(g=>g.isInstancedMesh)
    const models=root.children.filter(m=>m.visible&&m.isMesh&&!m.isInstancedMesh)
    assert.equal(models.length,1)
    active.add(models[0])
    assert.equal(vest.visible,crew!=='gaspar')
    assert.ok(drops.count>44&&drops.count<=72)
    const {position,normal}=models[0].geometry.attributes
    for(const array of [position.array,normal.array,drops.instanceMatrix.array])assert.ok(array.every(Number.isFinite))
    const body=position.array.slice(),foam=drops.instanceMatrix.array.slice(0,16*drops.count)
    draw({...swim,time:.43},crew)
    assert.notDeepEqual(position.array,body)
    draw(swim,crew)
    assert.deepEqual(position.array,body)
    assert.deepEqual(drops.instanceMatrix.array.slice(0,16*drops.count),foam)
    draw({...swim,swimming:false},crew)
    assert.equal(drops.count,44)
    draw({...swim,y:.61,water:.5},crew)
    close(drops.position.y,-.11)
    draw({...swim,y:.94,water:.5},crew)
    assert.equal(drops.visible,false)
    draw(undefined,crew)
    assert.equal(root.visible,false)
  }
  assert.equal(active.size,7)
})

test('ILCA · del vuelco al reembarque las manos siguen la orza y la regala con oleaje en ambas bandas',()=>{
  for(const side of [-1,1]){
    const s={...start('ilca'),risk:side,heel:40*side,board:.14}
    const boat=new T.Group(),surface=(x,z)=>.16*Math.sin(.51*x+.42*z+1.76*s.time)
    tumble(s)
    const phases=new Set()
    for(let i=0;i<720&&s.capsize;i++){
      s.capsize.held=true
      s.time=i/60
      placeHull(boat,s,0,surface)
      const p=swimPose(s,boat,surface)
      // Early in the fall the sailor is still aboard, on the high gunwale.
      assert.equal(!p,s.capsize.phase==='fall'&&s.capsize.progress<letGo)
      if(p)close(p.water,surface(p.x,p.z))
      if(p?.grip){
        phases.add(s.capsize.phase)
        const frames=swimmerFrames(p)
        for(const j of [4,10]){
          const hand=new T.Vector3(...frames[j].p).applyAxisAngle(new T.Vector3(0,1,0),-p.heading)
          hand.add(new T.Vector3(p.x,p.y,p.z))
          assert.ok(hand.distanceTo(p.grip)<.1)
          close(Math.hypot(...frames[j-1].y),.34)
          close(Math.hypot(...frames[j-2].y),.318)
        }
      }
      advanceRescue(s,1/60)
    }
    assert.deepEqual([...phases],['right','board'])
    assert.equal(swimPose(s,boat,surface),undefined)
  }
})
