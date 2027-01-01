import * as T from 'three/webgpu'
import {heft,roller,tackle,anchors,type Anchor} from './anchor.ts'
import type {State} from './sim.ts'

// The visible part of each rode: from the bow roller down to the water, with
// the curve that its load gives it. The rest hides under the surface. Chain
// shows its links; rope is a pale three-strand line.
function strand(scene:T.Scene,rope:boolean){
  const count=rope?120:220,step=rope?.09:.044
  const piece=rope?new T.CylinderGeometry(.011,.011,step*1.08,6).rotateZ(Math.PI/2):new T.TorusGeometry(.021,.0062,6,12).scale(1.45,1,1)
  const mesh=new T.InstancedMesh(piece,new T.MeshStandardMaterial(rope?{color:0xe9e4d4,roughness:.9}:{color:0x9aa3a6,metalness:.75,roughness:.42}),count)
  mesh.name=rope?'Cabo del ancla':'Cadena del ancla'
  mesh.frustumCulled=false
  mesh.visible=false
  scene.add(mesh)
  const from=new T.Vector3(),pose=new T.Object3D(),along=new T.Vector3(),x=new T.Vector3(1,0,0)
  const twist=new T.Quaternion(),lay=new T.Quaternion()
  return (s:State,a:Anchor|undefined,boat:T.Object3D,level:number,side:number)=>{
    mesh.visible=!!a&&anchors(s.boat)&&boat.visible
    if(!mesh.visible||!a||!anchors(s.boat))return
    const kit=tackle[s.boat]
    boat.updateMatrixWorld()
    from.set(side,a.astern?kit.rise-.2:kit.rise,a.astern?kit.stern:-kit.bow).applyMatrix4(boat.matrixWorld)
    const bow=roller(s,a.astern),range=Math.hypot(a.x-bow.x,a.z-bow.z)
    // Left over from another moment of the replay.
    if(range>a.out+6){mesh.visible=false;return}
    const ux=range>.05?(a.x-bow.x)/range:0,uz=range>.05?(a.z-bow.z)/range:0
    const load=Math.max(40,a.load),height=a.depth+kit.rise,curve=heft(a.rode,a.out,kit)/(2*load)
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
      const run=step/Math.hypot(1,slope)
      d+=run;y-=slope*run
      slope=Math.max(0,slope-2*curve*run)
    }
    mesh.count=n
    mesh.instanceMatrix.needsUpdate=true
  }
}
export function anchorView(scene:T.Scene){
  const chain=strand(scene,false),rope=strand(scene,true),second=strand(scene,true)
  return (s:State,boat:T.Object3D,level:number)=>{
    const a=s.anchor,roped=a?.rode==='rope'
    chain(s,roped?undefined:a,boat,level,0)
    rope(s,roped?a:undefined,boat,level,0)
    // The second rode leaves the bow by the other fairlead, or the stern by a quarter.
    second(s,a?.second,boat,level,a?.second?.astern?.6:.16)
  }
}
