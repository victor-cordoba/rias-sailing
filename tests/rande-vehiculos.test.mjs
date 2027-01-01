import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {approach} from '../src/approach.ts'
import {rande} from '../src/navigation.ts'
import {buildRande} from '../src/rande.ts'
import {randeField} from '../src/rande-audio.ts'
import {buildVehicles} from '../src/rande-vehiculos.ts'
import {roadTraffic,roadY,trafficX} from '../src/rande-traffic.ts'
import {sound} from '../src/storm.ts'

function setup(){
  const bridge=new T.Group(),tick=buildVehicles(bridge)
  const [bodies]=bridge.children,[cabs]=bodies.children
  return {tick,bodies,cabs}
}
const matrix=(mesh,i)=>{
  const m=new T.Matrix4()
  mesh.getMatrixAt(i,m)
  return m
}
const close=(a,b,epsilon=.0001)=>assert.ok(Math.abs(a-b)<epsilon,a+' frente a '+b)

test('Dos lotes para 50 vehículos y menos de 2464 triángulos en total',()=>{
  const {bodies,cabs}=setup()
  const totals=[]
  bodies.traverse(o=>{
    assert.ok(o.isInstancedMesh)
    assert.equal(o.instanceMatrix.usage,T.DynamicDrawUsage)
    assert.equal(o.material,bodies.material)
    totals.push(o.geometry.index.count*o.count/3)
  })
  assert.equal(totals.length,2)
  assert.equal(bodies.count,100)
  assert.equal(cabs.count,10)
  assert.ok(totals[0]+totals[1]<2464)
})

test('Las siluetas apoyan en la calzada y las cabinas encajan delante de las cajas',()=>{
  const {tick,bodies,cabs}=setup(),sample=new T.Mesh(bodies.geometry,bodies.material)
  const roofTypes=new Set()
  let cab=0
  tick(28.21234)
  roadTraffic.forEach(({truck,start,speed},i)=>{
    const x=trafficX(start,speed,28.21234),visible=Math.abs(x)<330
    function bounds(slot){
      bodies.getMorphAt(slot,sample)
      const box=new T.Box3(),p=new T.Vector3(),m=matrix(bodies,slot)
      for(let v=0;v<sample.geometry.attributes.position.count;v++){
        sample.getVertexPosition(v,p)
        box.expandByPoint(p.applyMatrix4(m))
      }
      return box
    }
    const lower=bounds(2*i),upper=bounds(2*i+1)
    roofTypes.add(sample.morphTargetInfluences.join())
    if(visible){
      close(lower.min.y,roadY)
      close(upper.max.y-roadY,truck?3.82:1.555)
      close(lower.max.x-lower.min.x,truck?10:4.5)
      assert.ok(upper.min.y<=lower.max.y)
    }
    if(!truck)return
    const cabin=new T.Box3().setFromBufferAttribute(cabs.geometry.attributes.position)
      .applyMatrix4(matrix(cabs,cab++))
    if(visible){
      assert.ok(cabin.intersectsBox(lower))
      assert.ok(cabin.max.y<upper.max.y)
      const gap=speed>0?cabin.min.x-upper.max.x:upper.min.x-cabin.max.x
      close(gap,.05)
    }
  })
  assert.equal(roofTypes.size,3)
})

test('Los morros siguen la pendiente y el sentido de marcha sin avanzar durante la pausa',()=>{
  const {tick,bodies,cabs}=setup()
  const version=()=>[bodies.instanceMatrix.version,cabs.instanceMatrix.version]
  for(const t of [0,1/60,26.75,27.5,72,12345.6,0]){
    tick(t)
    const recorded=version()
    tick(t)
    assert.deepEqual(version(),recorded)
    let cab=0
    roadTraffic.forEach(({start,speed,z,truck},i)=>{
      const q=approach(trafficX(start,speed,t),z)
      const forward=new T.Vector3(1,0,0).applyEuler(new T.Euler(0,q.yaw,q.pitch,'YXZ'))
        .multiplyScalar(Math.sign(speed))
      const parts=[matrix(bodies,2*i),matrix(bodies,2*i+1)]
      if(truck)parts.push(matrix(cabs,cab++))
      for(const m of parts)close(new T.Vector3(1,0,0).transformDirection(m).dot(forward),1)
      if(truck){
        const offset=new T.Vector3().setFromMatrixPosition(parts[2])
          .sub(new T.Vector3(q.x,roadY+q.rise+2.56,q.z))
        close(offset.distanceTo(forward.multiplyScalar(3.96)),0)
      }
    })
  }
})

test('Los dos camiones cruzan la vertical antes de que el sonido llegue a cubierta',()=>{
  const {tick,bodies}=setup(),ear={x:rande.x,y:2.05,z:rande.z}
  for(const [i,lane,time] of [[34,4,26.755789619],[44,5,27.490122756]]){
    tick(time)
    const p=new T.Vector3().setFromMatrixPosition(matrix(bodies,2*i))
    close(p.x,0)
    close(p.z,roadTraffic[i].z)
    const lag=Math.hypot(p.z,roadY-ear.y)/sound
    const pan=dt=>randeField(time+dt,rande.bearing-90,ear).voices[lane].pan
    assert.ok(pan(0)<-.04)
    close(pan(lag),0,.01)
    assert.ok(pan(2*lag)>.04)
  }
})

test('El tablero oculta los faros bajos desde el mar y deja ver los pilotos altos de la caja',()=>{
  const scene=new T.Scene(),tick=buildRande(scene,[]),bridge=tick.structure
  tick(28.21234)
  scene.updateMatrixWorld()
  const bodies=bridge.getObjectByName('Rande · carrocerías y techos')
  const structure=bridge.children.filter(o=>o!==bodies)
  const world=p=>bridge.localToWorld(new T.Vector3(...p))
  function exposed(eye,slot,local){
    const p=world(eye)
    const lamp=new T.Vector3(...local).applyMatrix4(matrix(bodies,slot)).applyMatrix4(bodies.matrixWorld)
    const ray=new T.Raycaster(p,lamp.clone().sub(p).normalize(),0,lamp.distanceTo(p)-.01)
    return !ray.intersectObjects(structure,true).length
  }
  for(const side of [-1,1]){
    const front=[.497,-.094,.37*side]
    assert.equal(exposed([75,2.3,152],88,front),false)
    assert.equal(exposed([24,55.6,33],88,front),true)
    assert.equal(exposed([-85,2.35,188],89,[-.5,.456,.453*side]),true)
  }
})
