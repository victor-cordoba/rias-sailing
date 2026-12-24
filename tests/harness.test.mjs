import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import * as T from 'three/webgpu'
import {crewSolver,parseBody} from '../src/crew-body.ts'
import {harnessGeometry} from '../src/harness.ts'
import {catPose} from '../src/cat-pose.ts'
import {start} from '../src/sim.ts'

test('Arnés del Cat 16 · a la medida de cada tripulante y con el gancho junto al cable',()=>{
  for(const id of ['nemo','gabi','infiesta','patoso','pirata','capitan','sito']){
    const file=readFileSync(new URL(`../public/tripulacion/${id}.bin`,import.meta.url))
    const body=parseBody(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
    const fit=harnessGeometry(body),{position:p,skinIndex:b,skinWeight:w,polish}=fit.attributes
    assert.ok(fit.index.count/3<6000,id+' '+fit.index.count/3)
    assert.ok([...p.array,...fit.attributes.normal.array].every(Number.isFinite),id)
    fit.computeBoundingBox()
    const size=fit.boundingBox.getSize(new T.Vector3()),middle=fit.boundingBox.getCenter(new T.Vector3())
    assert.ok(size.x>.32&&size.x<.62&&size.y>.2&&size.y<.42&&size.z<.52,id+' '+size.toArray())
    assert.ok(Math.abs(middle.x)<.03,id)
    for(let i=0;i<p.count;i++)
      assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-4,id)
    // Hanging from the wire, the steel hook meets the end of the cable.
    const {matrices,solve}=crewSolver(body.header),m=new T.Matrix4(),v=new T.Vector3(),q=new T.Vector3()
    for(const steering of [false,true])for(const side of [-1,1]){
      const s=Object.assign(start('cat16'),{crewSide:side,settle:0,wire:2,boom:-20*side,time:3})
      const {frames,hook}=catPose(s,0,steering)
      solve(frames)
      let near=Infinity
      for(let i=0;i<p.count;i++)if(polish.getX(i)){
        q.set(0,0,0)
        for(let k=0;k<4;k++)q.addScaledVector(v.fromBufferAttribute(p,i).applyMatrix4(m.fromArray(matrices,16*b.getComponent(i,k))),w.getComponent(i,k))
        near=Math.min(near,q.distanceTo(v.fromArray(hook)))
      }
      assert.ok(near<.025,id+' '+near)
    }
  }
})

test('Cat 16 · sentados, los puños quedan fuera de las piernas',()=>{
  const p=new T.Vector3(),q=new T.Vector3(),line=new T.Line3()
  for(const side of [-1,1])for(const steering of [false,true])for(const time of [0,.7,1.5,2.2]){
    const s=Object.assign(start('cat16'),{crewSide:side,settle:0,wire:0,boom:-20*side,time}),{frames}=catPose(s,0,steering)
    for(const hand of [4,10])for(const leg of [5,6,11,12]){
      const {p:from,y}=frames[leg]
      line.start.fromArray(from)
      line.end.fromArray(from.map((v,i)=>v+y[i]))
      p.fromArray(frames[hand].p)
      const gap=line.closestPointToPoint(p,true,q).distanceTo(p)
      assert.ok(gap>.08,[side,steering,time,hand,leg,gap].join(' '))
    }
  }
})
