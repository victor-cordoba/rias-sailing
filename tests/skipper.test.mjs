import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {skipperPose,buildSkipper} from '../src/skipper.ts'
import {start} from '../src/sim.ts'

const ids=['nemo','gabi','infiesta','patoso','gaspar']
const boats=['j80','oceanis','ilca']
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' frente a '+b)

test('Patrones · la figura cambia de banda, se agacha bajo la botavara y conserva las articulaciones',()=>{
  for(const boat of boats){
    const s=start(boat)
    for(const boom of [-82,-35,-12,-5,0,5,12,35,82])for(const heel of [-28,0,28]){
      Object.assign(s,{boom,heel,time:8.31})
      for(const helm of [-1,-.41,0,.41,1]){
        const {frames,base,grip,duck}=skipperPose(s,helm)
        assert.equal(frames.length,18)
        for(const f of frames){
          assert.ok([...f.p,...f.x,...f.y,...f.z].every(Number.isFinite))
          close(Math.hypot(...f.x),1)
          close(Math.hypot(...f.z),1)
        }
        if(boom)assert.equal(Math.sign(frames[0].p[0]),-Math.sign(boom))
        if(boat==='ilca'){
          const stick=Math.hypot(...grip.map((x,i)=>x-base[i]))
          assert.ok(stick>.73&&stick<.952)
          if(!boom){
            assert.equal(duck,1)
            assert.ok(frames[1].p[1]+.32<.81)
          }
          if(Math.abs(boom)>30)assert.equal(duck,0)
        }else if(boat==='j80'){
          close(base[0],1.14*Math.sin(.76*helm))
          close(base[1],.83+.014+.21*1.14-.038*1.14**2)
          close(base[2],2.93-1.14*Math.cos(.76*helm))
        }else if(Math.abs(boom)>=35){
          for(const index of [4,10]){
            const [x,y,z]=frames[index].p
            close(Math.hypot(x+Math.sign(boom)*.99,y-1.70),.435)
            close(z,3.82)
          }
        }
      }
    }
  }
})

test('Cuatro patrones · una malla visible, pausa reproducible y retirada de la cámara',()=>{
  const boat=new T.Group(),tiller=new T.Group(),extension=new T.Group()
  extension.position.set(0,.096,-.96)
  tiller.add(extension)
  const crew=buildSkipper(boat)
  const meshes=new Set()
  for(const id of ids)for(const hull of boats){
    const s=start(hull),helm=.37
    s.time=5.2
    tiller.rotation.y=-helm*.76
    crew.update(s,helm,tiller,true,id)
    const active=boat.children.filter(c=>c.visible)
    assert.equal(active.length,1)
    const mesh=active[0],geo=mesh.geometry
    meshes.add(mesh)
    const {position,normal,color}=geo.attributes
    assert.ok(position.count<7500&&geo.index.count<42000)
    assert.equal(position.count,color.count)
    assert.ok(geo.index.array.every(i=>i<position.count))
    assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
    const snapshot=position.array.slice()
    crew.update({...s,boom:0,time:6},-helm,tiller,true,id)
    assert.notDeepEqual(position.array,snapshot)
    crew.update(s,helm,tiller,true,id)
    assert.deepEqual(position.array,snapshot)
    if(hull==='ilca'){
      const {grip,base}=skipperPose(s,helm)
      const distance=Math.hypot(...grip.map((v,i)=>v-base[i]))
      const end=new T.Vector3(0,.055,-.981).setLength(distance)
        .applyQuaternion(extension.quaternion).add(extension.position)
        .applyQuaternion(tiller.quaternion).add(new T.Vector3(0,.242,2.15))
      assert.ok(end.distanceTo(new T.Vector3(...grip))<1e-6)
    }
    crew.update(s,helm,tiller,false,id)
    assert.ok(boat.children.every(c=>!c.visible))
    if(hull==='ilca')close(extension.rotation.y,.603+helm*.52)
  }
  assert.equal(meshes.size,4)
  crew.dispose()
  assert.equal(boat.children.length,0)
})
