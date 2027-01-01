import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import * as T from 'three/webgpu'
import {wheelEyes} from '../src/cameras.ts'
import {parseBody} from '../src/crew-body.ts'
import {onFeet,parseHands} from '../src/crew-stand.ts'
import {crewShadowLayer} from '../src/crew-visor.ts'
import {crewOrder,skipperPose} from '../src/skipper.ts'

const rad=Math.PI/180,aspects=[.462,4/3,16/9],heights=[1.51,1.61,1.76]
const atWheel=post=>({boat:'oceanis',time:27,post,heel:-post*8.7,boom:-post*39})

function sight(camera,s,frames,aspect,height,yaw,tilt){
  const lens=wheelEyes(frames[1].p,aspect,yaw,tilt,height)
  camera.position.set(...lens.eye)
  camera.aspect=aspect
  camera.fov=lens.fov
  camera.near=lens.near
  // In hull coordinates half of the steady heel is taken out of the view.
  camera.rotation.set(0,0,s.heel*rad*.5,'ZXY')
  camera.rotateY(-yaw)
  camera.rotateX(T.MathUtils.clamp(lens.pitch+tilt,-1.45,1.45))
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

test('Las dos manos quedan dentro del encuadre de gobierno en los tres formatos y alturas',()=>{
  const camera=new T.PerspectiveCamera()
  for(const post of [-1,1])for(const aspect of aspects)for(const height of heights){
    const s=atWheel(post),{frames}=skipperPose(s,0,false,true)
    sight(camera,s,frames,aspect,height,0,0)
    for(const i of [4,10]){
      const palm=new T.Vector3(...frames[i].p).project(camera)
      assert.ok(Math.abs(palm.x)<.96&&Math.abs(palm.y)<.96&&Math.abs(palm.z)<1)
    }
  }
})

test('La mirada gira sin saltos en popa y el ojo frena al terminar de agacharse',()=>{
  const collar=skipperPose(atWheel(1),0,false,true).frames[1].p
  for(const height of heights)for(const aspect of aspects)for(const yaw of [-Math.PI,-Math.PI/2,0,Math.PI/2,Math.PI]){
    const at=(yaw,pitch)=>new T.Vector3(...wheelEyes(collar,aspect,yaw,pitch,height).eye)
    assert.ok(at(yaw,0).distanceTo(at(yaw+2*Math.PI,0))<1e-8)
    for(const end of [-.83,0])assert.ok(at(yaw,end-.001).distanceTo(at(yaw,end+.001))<.00001)
    assert.ok(Math.abs(at(yaw,-.83).y-at(yaw,1.46).y)<1e-8)
  }
})

function binary(name){
  const bytes=readFileSync(new URL('../public/tripulacion/'+name+'.bin',import.meta.url))
  return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}

// The character shader uses a custom matrix palette. Read that palette
// instead of Bone.matrixWorld, which only holds the rest pose here.
function skinned(mesh,index){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const matrices=mesh.skeleton.boneMatrices
  const point=new T.Vector3(),q=new T.Vector3(),bone=new T.Matrix4()
  for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(index,j)
    if(!w)continue
    bone.fromArray(matrices,16*skinIndex.getComponent(index,j))
    point.addScaledVector(q.fromBufferAttribute(position,index).applyMatrix4(bone),w)
  }
  return point
}

// One edge of each dropped triangle can still be on the rendered torso.
// Looking through these new boundaries revealed the inside of the jacket.
function boundaries(original,trimmed){
  const used=new Set(trimmed.index.array),cut=new Set(),index=original.index.array
  for(let i=0;i<index.length;i+=3){
    if(used.has(index[i])&&used.has(index[i+1])&&used.has(index[i+2]))continue
    for(let j=0;j<3;j++)if(used.has(index[i+j]))cut.add(index[i+j])
  }
  return [...cut]
}

for(const id of crewOrder.filter(id=>id!=='gaspar'))test(id+' · el corte del cuello queda fuera de la vista de las manos',t=>{
  const body=parseBody(binary(id)),mat=new T.MeshStandardMaterial({side:T.DoubleSide})
  const actor=onFeet(id,{...body,material:()=>mat},parseHands(binary(id+'-manos')),true)
  const whole=actor.group.getObjectByName('De pie · '+id)
  const before=whole.geometry.index.array.slice()
  actor.firstPerson(true)
  const visor=actor.group.getObjectByName('A la rueda')
  const edge=boundaries(whole.geometry,visor.geometry),v=new T.Vector3()
  const camera=new T.PerspectiveCamera()
  assert.ok(edge.length)
  assert.equal(whole.layers.isEnabled(crewShadowLayer),true)
  assert.equal(whole.layers.isEnabled(0),false)
  assert.equal(visor.geometry.attributes.position,whole.geometry.attributes.position)
  assert.equal(visor.skeleton,whole.skeleton)
  let count=0,inFrame=0,bottom=0,landscape=0
  for(const post of [-1,1]){
    const s=atWheel(post),pose=skipperPose(s,0,false,true)
    actor.solve(pose.frames,pose.shafts)
    const seam=edge.map(i=>skinned(visor,i))
    for(const aspect of aspects)for(const height of heights)for(const yaw of [0,66,-56,180,90,-90])for(const tilt of [0,-32*rad,-.83,1.46]){
      sight(camera,s,pose.frames,aspect,height,yaw*rad,tilt)
      let top=-1
      for(const point of seam){
        v.copy(point).project(camera)
        if(Math.abs(v.z)>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue
        top=Math.max(top,v.y)
      }
      count++
      if(top>=-.85)inFrame++
      else if(top>-1)bottom++
      if(top>-1&&aspect>=1)landscape++
    }
  }
  actor.firstPerson(false)
  assert.equal(visor.visible,false)
  assert.equal(whole.layers.isEnabled(0),true)
  assert.deepEqual(whole.geometry.index.array,before)
  actor.firstPerson(true)
  assert.equal(actor.group.getObjectByName('A la rueda'),visor)
  actor.dispose()
  body.geo.dispose()
  mat.dispose()
  // A portrait lens can include a few points along its bottom edge.
  t.diagnostic(JSON.stringify({id,count,inFrame,bottom,landscape}))
  assert.equal(inFrame,0)
  assert.equal(landscape,0)
})
