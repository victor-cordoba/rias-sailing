import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {expressCraft,patrolCraft} from '../src/express-power.ts'

test('Los cascos comparten texturas y conservan los márgenes de carga, giro y luces',()=>{
  const boats=[false,true,false,true].map((variant,i)=>{
    const group=new T.Group()
    if(i<2)expressCraft(group,variant)
    else patrolCraft(group,variant)
    group.updateMatrixWorld(true)
    return group
  })
  const skins=boats.map(b=>b.children.find(m=>m.material.map))
  for(const [i,boat] of boats.entries()){
    assert.equal(boat.children.length,2)
    assert.equal(skins[i].material.map,skins[0].material.map)
    assert.ok(skins[i].geometry.attributes.uv.array.every(n=>n>=0&&n<=1))
    assert.ok(boat.children.reduce((n,m)=>n+m.geometry.index.count,0)<60000)
    if(i>=2)continue
    // Use the actual hull scale in express-view and the full steering yaw.
    const sx=i?.53:1.42,sz=i?.45:1.23,limit=i?1.85:3.53
    for(const {geometry} of boat.children){
      const p=geometry.attributes.position
      for(let k=0;k<p.count;k++){
        const x=Math.abs(p.getX(k))*sx,z=Math.abs(p.getZ(k))*sz
        assert.ok(x*Math.cos(.22)+z*Math.sin(.22)<limit)
      }
    }
    for(const side of [-1,1])for(let row=0;row<3;row++){
      const start=new T.Vector3(side*(i?.53:.55),2,(i?2.25:1.885)+row*.742)
      const ray=new T.Raycaster(start,new T.Vector3(0,-1,0),0,2)
      const hit=ray.intersectObjects(boat.children,false)[0]
      assert.ok(hit&&Math.abs(hit.point.y-(i?.945:1.013))<.002)
    }
  }
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.522
    const ray=new T.Raycaster(new T.Vector3(x,1.319,6),new T.Vector3(0,0,-1),0,2)
    const hit=ray.intersectObjects(boats[0].children,false)[0]
    assert.ok(hit&&hit.point.z<4.95&&hit.point.z>4.88)
  }
  const cleared=[]
  const {map,bumpMap,emissiveMap}=skins[0].material
  for(const tex of [map,bumpMap,emissiveMap])tex.addEventListener('dispose',()=>cleared.push(tex))
  for(const boat of boats){
    assert.equal(cleared.length,0)
    for(const mesh of boat.children){
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  assert.equal(cleared.length,3)
})
