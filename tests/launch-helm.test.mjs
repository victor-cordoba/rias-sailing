import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Matrix4,Quaternion,Vector3} from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {parseBody} from '../src/crew-body.ts'
import {parseFingers} from '../src/crew-fingers.ts'
import {afloat} from '../src/express-craft.ts'
import {pilotPose,pilotScale} from '../src/express-crew.ts'
import {drive,launched} from '../src/launch.ts'
import {launchHands,launchHelm} from '../src/launch-helm.ts'
import {start} from '../src/sim.ts'
import {tipStudy} from '../scripts/qa/voadora-apoyo.mjs'

function bytes(path){
  const b=readFileSync(new URL('../public/'+path,import.meta.url))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes('modelos/planeadora.glb'),'')
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' ≠ '+y)
const wheelName='Volante · A Voadora',size=pilotScale(false)
const pilot=(steer,speed=0)=>pilotPose({jet:false,steer,speed,landing:0,phase:'run'},.4)
const afloatBefore=afloat[0]
test.before(()=>{afloat[0]=true})
test.after(()=>{afloat[0]=afloatBefore})

function boat(){
  const hull=new Group(),model=scene.clone()
  model.rotation.y=Math.PI
  hull.add(model)
  let shell
  hull.traverse(o=>{if(o.material?.name==='Shiny_Black_Metal')shell=o})
  return {hull,shell}
}

test('La consola no gira ni se desarma la otra copia del GLB, ni siquiera tras mover la lancha',()=>{
  const farina=boat(),{hull,shell}=boat()
  const source=farina.shell.geometry,indices=source.index.array.slice()
  assert.equal(shell.geometry,source)
  hull.position.set(-2000,.35,2870)
  hull.rotation.set(.23,-2.15,.16)
  hull.updateMatrixWorld(true)
  const mounted=shell.matrixWorld.clone()
  launchHelm(hull,-1,size)
  launchHelm(hull,1,size)
  hull.updateMatrixWorld(true)
  const wheels=hull.getObjectsByProperty('name',wheelName)
  assert.equal(wheels.length,1)
  const wheel=wheels[0]
  assert.equal(farina.hull.getObjectByName(wheelName),undefined)
  assert.equal(farina.shell.geometry,source)
  assert.deepEqual(source.index.array,indices)
  assert.deepEqual(shell.matrixWorld,mounted)
  assert.equal(shell.geometry.attributes.position,source.attributes.position)
  assert.equal(source.index.count-shell.geometry.index.count,672*3)
  assert.ok(wheel.geometry.index.count/3<=2600)
  assert.equal(Array.isArray(wheel.material),false)
  const {position,finish}=wheel.geometry.attributes
  let rubber=0,tips=0
  for(let i=0;i<position.count;i++){
    const r=Math.hypot(position.getX(i),position.getY(i))
    if(r<.13)continue
    const tube=Math.hypot(r-.1543,position.getZ(i))
    if(finish.getY(i)<.05){
      near(tube,.016)
      rubber++
    }else if(r>.15){
      assert.ok(tube<.01,'Un extremo de radio quedó sin engastar')
      tips++
    }
  }
  assert.ok(rubber>750&&tips>=6*12)
})

test('Un casco distinto mantiene su montaje original y Gaspar conserva la pose de las aletas',()=>{
  const {hull,shell}=boat(),original=shell.geometry
  shell.position.y+=2
  const pose=pilot(-1),expected=structuredClone(pose)
  launchHelm(hull,-1,size,pose,'capitan')
  assert.equal(shell.geometry,original)
  assert.equal(hull.getObjectByName(wheelName),undefined)
  assert.deepEqual(pose,expected)
  launchHelm(boat().hull,-1,size,pose,'gaspar')
  assert.deepEqual(pose,expected)
})

test('La dirección filtrada mueve el aro y los dos agarres de tope a tope y al soltar',()=>{
  const {hull}=boat(),s=start(),l=launched()
  l.lever=.9
  let high=-1,low=1
  for(let i=0;i<220;i++){
    l.wheel=i<60?1:i<150?-1:0
    drive(s,l,1/60)
    const pose=pilot(l.steer,1.3*s.speed)
    launchHelm(hull,l.steer,size,pose,'capitan')
    const wheel=hull.getObjectByName(wheelName)
    wheel.updateWorldMatrix(true,false)
    near(wheel.rotation.z,-.42*l.steer)
    if(!i)assert.ok(Math.abs(wheel.rotation.z)<.05)
    high=Math.max(high,wheel.rotation.z)
    low=Math.min(low,wheel.rotation.z)
    const local=wheel.matrixWorld.clone().invert()
    for(const side of [0,1]){
      const p=new Vector3(...pose.frames[4+6*side].p).multiplyScalar(size).applyMatrix4(local)
      const tangent=new Vector3(...pose.shafts[side]).transformDirection(local)
      near(p.z,0)
      near(p.length(),.1543)
      near(Math.atan2(p.y,p.x),Math.PI/2+(side?-.93:.93))
      near(p.dot(tangent),0)
      near(tangent.z,0)
    }
  }
  assert.ok(high>.419&&low<-.419&&Math.abs(l.steer)<.001)
})

test('Las falanges acompañan el aro sin cruzarse ni tocar los radios en los seis patrones humanos',()=>{
  const {hull}=boat(),p=new Vector3()
  launchHelm(hull,0,size)
  const wheel=hull.getObjectByName(wheelName),{position,finish}=wheel.geometry.attributes
  let edge=0
  for(let i=0;i<position.count;i++){
    if(finish.getY(i)<.5||Math.hypot(position.getX(i),position.getY(i))<.058)continue
    edge=Math.max(edge,position.getY(i))
  }
  assert.ok(edge>.019&&edge<.021)
  for(const id of ['capitan','gabi','nemo','pirata','patoso','infiesta']){
    const body=parseBody(bytes('tripulacion/'+id+'.bin'))
    const f=parseFingers(bytes('tripulacion/'+id+'-dedos.bin'))
    const source=body.geo.attributes,original=source.position.array.slice()
    const hands=launchHands(id,body,f),a=hands.geo.attributes
    assert.notEqual(a.position,source.position)
    assert.notEqual(a.normal.data,source.normal.data)
    assert.equal(a.normal.data,a.weft.data)
    assert.equal(a.skinWeight,source.skinWeight)
    const list=[[],[]],bones=[]
    for(const side of [0,1]){
      const bone=body.header.bones.indexOf(side?'hand.R':'hand.L')
      bones.push(bone)
      for(let i=side?f.left:0;i<(side?f.vertices:f.left);i++){
        const v=f.index[i]
        if(a.skinIndex.getX(v)===bone&&a.skinWeight.getX(v)>.98)list[side].push([v,f.finger[f.bone[4*i]]-1])
      }
    }
    const last=[]
    let clear=1,between=1,min=1,max=-1,contact=-1,jump=0
    for(const speed of [0,110])for(let i=0;i<=40;i++){
      const steer=(i-20)/20,pose=pilot(steer,speed)
      launchHelm(hull,steer,size,pose,id)
      hands.hold(steer)
      const matrix=hands.solve(pose.frames,pose.shafts)
      wheel.updateWorldMatrix(true,false)
      const local=wheel.matrixWorld.clone().invert().multiply(new Matrix4().makeScale(size,size,size))
      let space=0
      for(const side of [0,1]){
        const wrist=new Matrix4().fromArray(matrix,16*bones[side])
        const q=new Quaternion().setFromRotationMatrix(wrist)
        if(i)jump=Math.max(jump,q.angleTo(last[side]))
        last[side]=q
        const m=local.clone().multiply(wrist),gap=[1,1,1,1,1]
        let inner=1
        // Distancia firmada a la sección de goma. El eje X gira con el aro.
        for(const [v,digit] of list[side]){
          const {x,y,z}=p.fromBufferAttribute(a.position,v).applyMatrix4(m)
          const r=Math.hypot(x,y)
          gap[digit]=Math.min(gap[digit],Math.hypot(r-.1543,z)-.016)
          inner=Math.min(inner,side?x:-x)
          if(r>.058&&r<.176&&Math.abs(z)<.04)clear=Math.min(clear,y-edge)
        }
        space+=inner
        const closest=Math.min(...gap)
        min=Math.min(min,closest)
        contact=Math.max(contact,closest)
        max=Math.max(max,...gap)
      }
      between=Math.min(between,space)
    }
    assert.ok(jump<.03&&between>.03&&clear>.015,id+' cambia de lado o toca un radio')
    assert.ok(min>-.002&&max<.006&&contact<.001,id+' pierde el contacto o atraviesa el aro')
    const revision=a.position.version
    hands.hold(1)
    assert.equal(a.position.version,revision)
    assert.ok(a.position.updateRanges[0].count<19000)
    assert.deepEqual(source.position.array,original)
    if(process.env.MEDIR_VOLANTE){
      const mm=x=>(1000*x).toFixed(2)
      console.log(id,'mm',...[min,contact,max,between,clear].map(mm),'grados',(jump*180/Math.PI).toFixed(2))
    }
  }
})

test('Las dos yemas del índice siguen los triángulos del aro durante el giro y al volver al centro',()=>{
  const {hull}=boat()
  launchHelm(hull,0,size)
  const body=parseBody(bytes('tripulacion/capitan.bin'))
  const digits=parseFingers(bytes('tripulacion/capitan-dedos.bin'))
  const contacts=tipStudy(hull,hull.getObjectByName(wheelName),body,digits)
  assert.equal(contacts.length,216)
  for(const [i,hands] of contacts.entries())for(const mm of hands){
    assert.ok(mm>=-1&&mm<=1.25,'Índice a '+mm+' mm en el fotograma '+i)
  }
})

test('Las falanges distales de los dos meñiques se acercan al aro y dejan libres los radios',()=>{
  const {hull}=boat()
  launchHelm(hull,0,size)
  const body=parseBody(bytes('tripulacion/capitan.bin'))
  const digits=parseFingers(bytes('tripulacion/capitan-dedos.bin'))
  // La base del meñique toca la goma incluso si la yema queda a 13 mm.
  // Medir solo la última falange. La prueba de toda la mano vigila los radios.
  const tips=tipStudy(hull,hull.getObjectByName(wheelName),body,digits,undefined,5)
  assert.equal(tips.length,216)
  for(const [i,pair] of tips.entries())for(const mm of pair){
    assert.ok(mm>=-1&&mm<9,'Meñique a '+mm+' mm en el fotograma '+i)
  }
})
