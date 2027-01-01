import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {dryTub,seaOrder} from '../src/dry-well.ts'
import {cockpit} from '../src/j80-cockpit.ts'
import {station} from '../src/lines-plan.ts'
import {buildTender} from '../src/tender.ts'

function checkLid(boat){
  const lid=boat.getObjectByName('Bañera · tapa del agua')
  assert.equal(lid.material.colorWrite,false)
  assert.ok(lid.material.depthTest&&lid.material.depthWrite)
  assert.equal(lid.renderOrder,seaOrder-1)
  assert.ok(!lid.castShadow&&!lid.receiveShadow)
  const {position,normal}=lid.geometry.attributes
  assert.ok(normal,'Three necesita las normales incluso al escribir solo profundidad')
  assert.equal(normal.count,position.count)
  const axis=new T.Vector3()
  for(let i=0;i<normal.count;i++){
    axis.fromBufferAttribute(normal,i)
    assert.ok(Math.abs(axis.length()-1)<1e-6&&axis.y>0,'Normal inválida en '+i)
  }
  // Un dedo sobre la bañera debe seguir alcanzando la cubierta y sus mandos.
  const z=(position.getZ(0)+position.getZ(position.count-1))/2
  const ray=new T.Raycaster(new T.Vector3(0,3,z),new T.Vector3(0,-1,0))
  assert.deepEqual(ray.intersectObject(lid),[])
  return lid.geometry
}

test('J/80 · la tapa de la bañera conserva el perfil y escribe solo profundidad antes del mar',()=>{
  const boat=new T.Group()
  const rim=Array.from({length:13},(_,i)=>{
    const z=cockpit.front+.03+(cockpit.aft-cockpit.front-.06)*i/12
    return [z,.63,station(z).sheer-.004]
  })
  dryTub(boat,rim)
  const {attributes:{position,normal},index}=checkLid(boat)
  assert.equal(position.count,26)
  assert.equal(index.count,72)
  assert.ok(normal.array.some((v,i)=>i%3===2&&Math.abs(v)>.001),'La normal sigue la pendiente de la regala')
  for(const [i,[z,x,y]] of rim.entries())for(const k of [0,1]){
    const point=new T.Vector3().fromBufferAttribute(position,2*i+k)
    assert.ok(point.distanceTo(new T.Vector3(k?x:-x,y,z))<1e-6)
  }
})

test('Auxiliar hinchable · la tapa sigue la curva de los flotadores sin interceptar pulsaciones',()=>{
  checkLid(buildTender().group)
})
