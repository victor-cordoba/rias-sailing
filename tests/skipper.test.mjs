import test from 'node:test'
import {hingeHeight} from '../src/j80-tiller.ts'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {skipperPose,buildSkipper} from '../src/skipper.ts'
import {catPose} from '../src/cat-pose.ts'
import {start} from '../src/sim.ts'
import {readFileSync} from 'node:fs'
import {gasparSkin,gasparSolver,grounds} from '../src/gaspar-crew.ts'
import {parseGaspar} from '../src/gaspar-model.ts'

const ids=['nemo','gabi','infiesta','patoso','pirata','capitan','gaspar']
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
          assert.ok(stick>.45&&stick<.952)
          if(!boom){
            assert.equal(duck,1)
            assert.ok(frames[1].p[1]+.32<.81)
          }
          if(Math.abs(boom)>30)assert.equal(duck,0)
        }else if(boat==='j80'){
          close(base[0],1.29*Math.sin(.76*helm))
          close(base[1],.83+hingeHeight())
          close(base[2],4.045-1.29*Math.cos(.76*helm))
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

test('Seis patrones · una malla visible, pausa reproducible y retirada de la cámara',()=>{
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
    // El prolongador torneado (junta, tubos y puño) suma unos 400 vértices.
    assert.ok(position.count<7800&&geo.index.count<44500)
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
  assert.equal(meshes.size,ids.length)
  crew.dispose()
  assert.equal(boat.children.length,0)
})

test('Gaspar a bordo · las aletas alcanzan la caña y la rueda sin deformar el cuerpo',()=>{
  const file=readFileSync(new URL('../public/gaspar/gaspar.bin',import.meta.url))
  const model=parseGaspar(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
  const {skin,speaker}=gasparSkin(model),{matrices,solve}=gasparSolver(model.header.hinge)
  const {position,skinIndex,skinWeight}=skin.attributes
  assert.equal(skin.drawRange.count+speaker.drawRange.count,skin.index.count)
  for(let i=0;i<position.count;i++){
    close(skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i),1)
    for(let k=0;k<4;k++)assert.ok(16*skinIndex.getComponent(i,k)<matrices.length)
  }
  const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Vector3()
  const at=i=>{
    q.set(0,0,0)
    for(let k=0;k<4;k++){
      const w=skinWeight.getComponent(i,k)
      if(w)q.addScaledVector(v.fromBufferAttribute(position,i).applyMatrix4(m.fromArray(matrices,16*skinIndex.getComponent(i,k))),w)
    }
    return q
  }
  for(const boat of boats)for(const boom of [-60,-25,25,60]){
    const s=Object.assign(start(boat),{boom,heel:-Math.sign(boom)*12,time:3.7})
    const {frames}=skipperPose(s,.2,true)
    solve(frames)
    assert.ok(matrices.every(Number.isFinite))
    const near=[1,1],box=new T.Box3()
    for(let i=0;i<position.count;i+=3){
      const p=at(i)
      box.expandByPoint(p)
      for(const k of [0,1])near[k]=Math.min(near[k],p.distanceTo(new T.Vector3(...frames[k?10:4].p)))
    }
    const size=box.getSize(new T.Vector3())
    assert.ok(size.length()<2.5&&size.y>.5)
    assert.ok(Math.min(...near)<.09,boat+' '+boom+' '+near)
  }
})

test('Gaspar a bordo · la cola descansa en los cuatro barcos y cambia de banda sin saltos',()=>{
  const file=readFileSync(new URL('../public/gaspar/gaspar.bin',import.meta.url))
  const model=parseGaspar(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
  const {matrices,solve}=gasparSolver(model.header.hinge),m=new T.Matrix4()
  const spine=[.41,.55,.7,.85,1,1.15,1.29],bone=z=>[0,.13,.27,.41,.55,.7,.85,1,1.15,1.29].indexOf(z)
  for(const boat of [...boats,'cat16']){
    let before
    for(let boom=-60;boom<=60;boom+=.5){
      const s=Object.assign(start(boat),{boom,heel:-boom*.35,time:3})
      if(boat==='cat16')Object.assign(s,{crewSide:-Math.max(-1,Math.min(1,boom/18)),settle:0})
      const {frames}=boat==='cat16'?catPose(s,0,true):skipperPose(s,0,true),{height}=grounds[boat]
      solve(frames,undefined,grounds[boat])
      const points=spine.map(z=>new T.Vector3(0,0,z).applyMatrix4(m.fromArray(matrices,16*bone(z))))
      const gaps=points.map(p=>p.y-height(p.x,p.z))
      // Nothing sinks into the boat, and he stays close to it even while crossing.
      assert.ok(Math.min(...gaps)>-.01,boat+' '+boom+' '+gaps.map(g=>g.toFixed(2)))
      assert.ok(Math.min(...gaps)<(Math.abs(boom)>30?.2:.35),boat+' '+boom+' '+gaps.map(g=>g.toFixed(2)))
      // Settled on a side, the flukes lie on the sole.
      if(Math.abs(boom)>40&&boat!=='cat16')assert.ok(gaps.at(-1)<.12,boat+' '+boom+' '+gaps.at(-1))
      const tail=points.at(-1)
      if(before)assert.ok(tail.distanceTo(before)<.45,boat+' '+boom+' '+tail.distanceTo(before))
      before=tail
    }
  }
})

test('J/80 · el palo de la caña nunca atraviesa el tronco ni la cabeza del patrón',()=>{
  const line=new T.Line3(),p=new T.Vector3(),q=new T.Vector3(),v=a=>new T.Vector3(...a)
  for(const helm of [-.85,-.4,0,.4,.85])for(let i=0;i<=80;i++){
    const post=-1+i/40
    const {frames:f,base}=skipperPose({boat:'j80',heel:-8*post,time:3+i/30,boom:-12*post,post},helm)
    const tip=v(f[14].p).add(v(f[14].y))
    for(const [a,b,room] of [[v(f[0].p),v(f[1].p),.19],[v(f[1].p),v(f[1].p).addScaledVector(v(f[1].y),.2),.14]]){
      line.set(a,b)
      for(let j=0;j<=30;j++){
        p.lerpVectors(v(base),tip,j/30)
        line.closestPointToPoint(p,true,q)
        assert.ok(p.distanceTo(q)>room,`caña ${helm}, banda ${post.toFixed(2)}: a ${p.distanceTo(q).toFixed(2)} m`)
      }
    }
  }
})
