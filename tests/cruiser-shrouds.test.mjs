import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {cruiserRig,cruiserWires,cruiserBoomLimit,cruiserBoom,cruiserMainGuard} from '../src/cruiser-shrouds.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {cuts} from '../src/player-boat.ts'

test('La botavara del Oceanis se para en los obenques y la mayor se apoya en ellos sin atravesarlos',()=>{
  // The boom stops short of the first wire at its own height.
  assert.ok(cruiserBoomLimit>50&&cruiserBoomLimit<62)
  assert.equal(cruiserBoom(88),cruiserBoomLimit)
  assert.equal(cruiserBoom(-88),-cruiserBoomLimit)
  assert.equal(cruiserBoom(20),20)
  const g=new T.PlaneGeometry(1,1,sailColumns-1,sailRows-1),p=g.attributes.position
  const boom=new T.Group(),guard=cruiserMainGuard(),point=new T.Vector3()
  const [y,z,height,foot]=cuts.oceanis.main
  boom.position.set(0,y,z)
  for(const side of [-1,1])for(const load of [.1,.8]){
    const angle=side*cruiserBoomLimit
    boom.rotation.y=angle*Math.PI/180
    // Slack cloth twists open aloft, well past the boom.
    shapeCloth(p,height,foot,0,angle,load,2,0,sailColumns,sailRows)
    guard(p,boom)
    for(let i=0;i<p.count;i++){
      if(i%sailColumns<2)continue
      point.fromBufferAttribute(p,i).applyQuaternion(boom.quaternion).add(boom.position)
      const aft=point.z-cruiserRig.mastZ,reach=Math.hypot(point.x,aft),bearing=Math.atan2(side*point.x,aft)
      for(const [a,b] of cruiserWires){
        if(point.y<a[1]||point.y>b[1])continue
        const t=(point.y-a[1])/(b[1]-a[1])
        const wx=a[0]+(b[0]-a[0])*t,wz=a[2]+(b[2]-a[2])*t-cruiserRig.mastZ
        // Cloth that reaches as far out as the wire stays inboard of it.
        if(reach>Math.max(.15,Math.hypot(wx,wz)))assert.ok(bearing<Math.atan2(wx,wz),`vértice ${i} pasa el obenque a ${angle.toFixed(0)}°`)
      }
    }
  }
})
