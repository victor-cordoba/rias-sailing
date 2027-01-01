import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import * as T from 'three/webgpu'
import {buildCruiser} from '../src/cruiser.ts'
import {parseBody} from '../src/crew-body.ts'
import {parseFingers,articulate} from '../src/crew-fingers.ts'
import {parseHands,onFeet} from '../src/crew-stand.ts'
import {wheelHands} from '../src/crew-wheel-hands.ts'
import {skipperPose,crewOrder} from '../src/skipper.ts'

function file(id){
  const b=readFileSync(resolve('public/tripulacion',id+'.bin'))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}

// Un radio puede atravesar la segunda falange aunque las yemas toquen el cuero.
// Buscar cruces de aristas y caras en ambos sentidos, en el espacio del aro.
const ray=new T.Ray(),point=new T.Vector3()
function edge(a,b,c,d,e){
  ray.origin.copy(a)
  const len=ray.direction.subVectors(b,a).length()
  if(len<1e-10)return false
  ray.direction.divideScalar(len)
  return !!ray.intersectTriangle(c,d,e,false,point)&&point.distanceToSquared(a)<=len*len
}
function cross(a,b,c,d,e,f){
  return edge(a,b,d,e,f)||edge(b,c,d,e,f)||edge(c,a,d,e,f)
}

// Los seis extremos de la horquilla. Excluye el aro, la marca y el buje.
function branches(wheel){
  const geo=wheel.children.find(m=>m.isMesh&&m.name!=='Oceanis · Aro cosido').geometry
  const index=geo.index.array,triangles=[],ends=new Set()
  for(let i=0;i<index.length;i+=3){
    const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(geo.attributes.position,index[i+k]))
    const radii=v.map(p=>Math.hypot(p.x,p.y))
    if(Math.max(...radii)<.375||Math.min(...radii)>.412)continue
    for(let k=0;k<3;k++)if(radii[k]>.42)ends.add(index[i+k])
    const bounds=new T.Box3().setFromPoints(v)
    triangles.push({v,bounds})
  }
  // Evitar una falsa mejora si el radio se acorta hasta perder el aro.
  assert.equal(ends.size,6*8)
  for(const i of ends){
    const {x,y,z}=new T.Vector3().fromBufferAttribute(geo.attributes.position,i)
    const inset=.014-Math.hypot(Math.hypot(x,y)-.435,z)
    assert.ok(inset>.003,'La punta de la horquilla debe entrar en el cuero')
  }
  assert.ok(triangles.length>=6*16)
  return triangles
}

test('Oceanis · las falanges pasan junto a los radios al gobernar desde las dos ruedas',()=>{
  const boat=new T.Group(),helm=new T.Group(),boom=new T.Group()
  boat.add(helm,boom)
  boom.position.set(0,2.62,-1.1)
  const steer=buildCruiser(boat,helm,boom)
  const wheels=helm.children.filter(o=>o.position.y>1)
  assert.equal(wheels.length,2)
  const boxes=wheels.map(branches),bounds=new T.Box3()
  for(const id of crewOrder.filter(name=>name!=='gaspar')){
    const body=parseBody(file(id)),fingers=parseFingers(file(id+'-dedos'))
    const mat=new T.MeshStandardMaterial({side:T.DoubleSide})
    const actor=onFeet(id,{...body,material:()=>mat},parseHands(file(id+'-manos')),true)
    actor.firstPerson(true)
    const grip=wheelHands(id,body.header,actor,articulate(actor.geo,fingers,true))
    const {position,skinWeight,skinIndex}=actor.geo.attributes
    const matrices=actor.mesh.skeleton.boneMatrices
    const ids=new Set(fingers.index),vertices=new Map(),faces=[]
    const index=actor.group.getObjectByName('A la rueda').geometry.index.array
    for(let i=0;i<index.length;i+=3){
      const tri=[index[i],index[i+1],index[i+2]]
      if(!tri.some(v=>ids.has(v)))continue
      for(const v of tri)if(!vertices.has(v))vertices.set(v,new T.Vector3())
      faces.push(tri.map(v=>vertices.get(v)))
    }
    assert.ok(faces.length>0)
    const p=new T.Vector3(),m=new T.Matrix4(),inverse=new T.Matrix4()
    const positions=process.env.BARRIDO_RADIOS==='1'?Array.from({length:201},(_,i)=>i-100):[-89,-22,0,22,89]
    for(const [side,wheel] of wheels.entries())for(const i of positions){
      const post=Math.sign(wheel.position.x),input=i/100
      steer(input,.5)
      wheel.updateMatrix()
      inverse.copy(wheel.matrix).invert()
      const pose=skipperPose({boat:'oceanis',post,time:24,heel:-2,boom:-39},input,false,true)
      grip.solve(pose.frames,pose.shafts,wheel.rotation.z)
      for(const [v,at] of vertices){
        at.set(0,0,0)
        for(let k=0;k<4;k++){
          const weight=skinWeight.getComponent(v,k)
          if(!weight)continue
          m.fromArray(matrices,16*skinIndex.getComponent(v,k))
          at.addScaledVector(p.fromBufferAttribute(position,v).applyMatrix4(m),weight)
        }
        at.applyMatrix4(inverse)
      }
      for(const tri of faces){
        bounds.setFromPoints(tri)
        for(const spoke of boxes[side])if(bounds.intersectsBox(spoke.bounds)){
          assert.ok(!cross(...tri,...spoke.v)&&!cross(...spoke.v,...tri),[id,post,input].join(' · '))
        }
      }
    }
    actor.dispose()
    body.geo.dispose()
    mat.dispose()
  }
})
