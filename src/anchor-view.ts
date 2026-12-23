import * as T from 'three/webgpu'
import {roller,tackle,anchors} from './anchor.ts'
import type {State} from './sim.ts'

// The visible part of the chain: from the bow roller down to the water, with
// the curve that its load gives it. The rest hides under the surface.
export function anchorView(scene:T.Scene){
  const count=220,link=new T.TorusGeometry(.021,.0062,6,12).scale(1.45,1,1)
  const mesh=new T.InstancedMesh(link,new T.MeshStandardMaterial({color:0x9aa3a6,metalness:.75,roughness:.42}),count)
  mesh.name='Cadena del ancla'
  mesh.frustumCulled=false
  scene.add(mesh)
  const from=new T.Vector3(),pose=new T.Object3D(),along=new T.Vector3(),x=new T.Vector3(1,0,0)
  const twist=new T.Quaternion(),lay=new T.Quaternion()
  return (s:State,boat:T.Object3D,level:number)=>{
    const a=s.anchor
    mesh.visible=!!a&&anchors(s.boat)&&boat.visible
    if(!mesh.visible||!a||!anchors(s.boat))return
    const kit=tackle[s.boat]
    boat.updateMatrixWorld()
    from.set(0,kit.rise,-kit.bow).applyMatrix4(boat.matrixWorld)
    const bow=roller(s),range=Math.hypot(a.x-bow.x,a.z-bow.z)
    // Left over from another moment of the replay.
    if(range>a.out+6){mesh.visible=false;return}
    const ux=range>.05?(a.x-bow.x)/range:0,uz=range>.05?(a.z-bow.z)/range:0
    const load=Math.max(40,a.load),height=a.depth+kit.rise,curve=12/(2*load)
    const span=Math.max(.05,Math.min(range,Math.sqrt(height/curve)))
    let slope=height/span+curve*span,d=0,y=0,n=0
    while(n<count&&from.y+y>level-.7){
      along.set(ux,-slope,uz).normalize()
      lay.setFromUnitVectors(x,along)
      twist.setFromAxisAngle(x,n%2*Math.PI/2)
      pose.position.set(from.x+ux*d,from.y+y,from.z+uz*d)
      pose.quaternion.copy(lay).multiply(twist)
      pose.updateMatrix()
      mesh.setMatrixAt(n++,pose.matrix)
      const step=.044/Math.hypot(1,slope)
      d+=step;y-=slope*step
      slope=Math.max(0,slope-2*curve*step)
    }
    mesh.count=n
    mesh.instanceMatrix.needsUpdate=true
  }
}
