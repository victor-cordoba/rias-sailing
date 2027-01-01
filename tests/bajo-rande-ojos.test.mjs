import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {parseBody} from '../src/crew-body.ts'
import {fromCollar} from '../src/crew-visor.ts'
import {wheelEyes} from '../src/cameras.ts'
import {skipperPose,crewOrder} from '../src/skipper.ts'

const state={boat:'oceanis',heel:-8.7,time:27,boom:-30,post:1}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))

test('A la rueda se conservan el apoyo de los pies y el contacto de cada mano en ambas bandas',()=>{
  for(const post of [-1,1])for(const helm of [-1,-.51,0,.27,1]){
    const s={...state,post},before=skipperPose(s,helm).frames,after=skipperPose(s,helm,false,true).frames
    for(const i of [4,10,7,13])assert.ok(distance(before[i].p,after[i].p)<1e-6)
    for(const i of [4,10]){
      const [x,y,z]=after[i].p
      assert.ok(Math.abs(Math.hypot(x-post*.99,y-1.7)-.435)<1e-6)
      assert.equal(z,3.82)
    }
  }
})

test('El ojo se mueve con el puesto ocupado incluso sin velas y sigue el cuello al cruzar',()=>{
  let last
  for(let i=-60;i<=60;i++){
    const s={...state,post:i/60,boom:0,rig:{main:false,jib:false}}
    const neck=skipperPose(s,0,false,true).frames[1].p
    const {eye}=wheelEyes(neck,16/9)
    if(last)assert.ok(distance(eye,last)<.04)
    if(Math.abs(i)===60)assert.equal(Math.sign(eye[0]),Math.sign(i))
    last=eye
  }
})

test('Campo, altura, giro y profundidad de la mirada desde la rueda',()=>{
  const frames=skipperPose(state,0,false,true).frames,neck=frames[1].p
  for(const aspect of [16/9,1.33,.46,21/9]){
    const {eye,pitch,fov,near}=wheelEyes(neck,aspect)
    const half=fov*Math.PI/360
    assert.ok(eye[1]>2.64&&eye[1]<2.76&&eye[2]>3.95)
    assert.ok(pitch+half>20*Math.PI/180)
    for(const i of [4,10]){
      const [x,y,z]=frames[i].p
      const depth=(eye[2]-z)*Math.cos(pitch)+(y-eye[1])*Math.sin(pitch)
      assert.ok(depth>near)
      assert.ok(Math.abs(Math.atan2(y-eye[1],eye[2]-z)-pitch)<half)
      assert.ok(Math.abs(x-eye[0])<depth*aspect*Math.tan(half))
    }
    assert.ok(wheelEyes(neck,aspect,Math.PI).eye[2]>neck[2])
    assert.ok(wheelEyes(neck,aspect,0,-.4).eye[2]<eye[2])
    assert.ok(Math.abs(wheelEyes(neck,aspect,0,0,1.68).eye[1]-eye[1]-.07)<1e-6)
  }
})

test('Se oculta la cabeza propia con el mismo esqueleto, posiciones y material, sin duplicar las sombras',()=>{
  for(const id of crewOrder.filter(id=>id!=='gaspar')){
    const file=readFileSync(new URL('../public/tripulacion/'+id+'.bin',import.meta.url))
    const {geo,header}=parseBody(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
    const whole=new T.SkinnedMesh(geo)
    whole.bind(new T.Skeleton(header.bones.map(()=>new T.Bone())),new T.Matrix4())
    whole.castShadow=true
    const view=fromCollar(whole,header)
    assert.equal(whole.castShadow,true)
    assert.equal(view.castShadow,false)
    assert.equal(view.skeleton,whole.skeleton)
    assert.equal(view.material,whole.material)
    assert.equal(view.geometry.attributes.position,geo.attributes.position)
    assert.ok(view.geometry.index.count>0&&view.geometry.index.count<geo.index.count)
    const drawn=new Set(view.geometry.index.array)
    const fingers=new Set()
    for(const i of drawn){
      const joint=header.bones[geo.attributes.skinIndex.getX(i)]
      if(geo.attributes.skinWeight.getX(i)>.8){
        assert.notEqual(joint,'head')
        if(joint.startsWith('hand.'))fingers.add(joint)
      }
    }
    assert.equal(fingers.size,2,id)
    view.geometry.dispose();geo.dispose();whole.material.dispose()
  }
})
