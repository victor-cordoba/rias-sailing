import * as T from 'three/webgpu'
import {bracket,leadEye,sheaveRadius,type sheetRoute} from './sheet-route.ts'
import type {batch} from './deck.ts'
import {sheaves,shells,turnOf} from './sheaves.ts'

type Parts=ReturnType<typeof batch>
type Block=ReturnType<typeof sheetRoute>['car']
const inox=0xc4ced3,graphite=0x1a252c,alloy=0x677482

export function blockFeet(metal:Parts,cruiser:boolean,side:number){
  for(const lower of [false,true]){
    const {x,y,z,foot,postX:u,postZ:v}=bracket(cruiser,side,lower)
    if(!lower&&!cruiser){
      metal.box(side*.652,1.026,z,.143,.019,.138,alloy)
      for(const t of [-1,1])metal.rod([side*.626,.976,z+t*.044],[x,1.031,z+t*.044],.009,inox)
    }
    if(lower&&cruiser){
      metal.disc(x,1.035,z,.034,foot-1.035,inox)
      metal.disc(x,1.077,z,.055,.018,alloy)
      metal.rod([x,1.45,z],[side*1.433,1.297,z],.016,alloy)
    }
    metal.box(u,foot+.006,v,.068,.012,.116,alloy)
    for(const sign of [-1,1]){
      metal.disc(u,foot+.012,v+sign*.044,.007,.004,inox)
      metal.box(u,foot+.016,v+sign*.044,.002,.0007,.009,graphite)
    }
    metal.disc(u,foot+.011,v,.019,.009,inox)
    if(!lower){
      // The lead block hangs from an eye on a short pillar, not from its axle.
      const eye=leadEye(cruiser,side)[1]
      metal.disc(u,foot+.02,v,.009,eye-foot-.02,alloy)
      if(x!==u||v!==z)metal.rod([u,eye-.004,v],[x,eye-.004,z],.007,alloy)
      metal.disc(x,eye-.007,z,.0075,.014,inox)
      continue
    }
    metal.disc(u,foot+.02,v,.009,y-foot-.02,alloy)
    if(x!==u||v!==z)metal.rod([u,y,v],[x,y,z],.009,alloy)
  }
}

// The four hubs share a single draw and the four wheels another. The axis
// follows the two tangents of the rope.
export function sheetBlocks(group:T.Group){
  // Hub caps, bushing and pivot pin. The wheel between them is drawn by
  // `sheaves`, which lets it turn with the rope and keeps its face in view.
  const half=[
    [0,.022,inox],[.005,.022,inox],[.005,.020,graphite],
    [.008,.020,graphite],[.009,.017,inox],[.014,.017,inox],
    [.016,.014,alloy],[.016,.0105,alloy],[.006,.0098,graphite],[.006,0,graphite]
  ]
  const profile=half.slice(0,-1).map(([r,h,c])=>[r,-h,c]).concat(half.slice().reverse())
  const geometry=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24)
  const count=geometry.attributes.position.count
  const colours=new T.BufferAttribute(new Float32Array(count*3),3)
  const tone=new T.Color()
  for(let i=0;i<count;i++){
    tone.setHex(profile[i%profile.length][2])
    colours.setXYZ(i,tone.r,tone.g,tone.b)
  }
  geometry.setAttribute('color',colours)
  const material=new T.MeshStandardMaterial({metalness:.45,roughness:.31,vertexColors:true})
  const mesh=new T.InstancedMesh(geometry,material,4)
  mesh.name='Poleas de las escotas'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  group.add(mesh)
  const wheels=sheaves(group,4,'Roldanas de las escotas')
  // Side plates of the two lead blocks, from the eye to beyond the wheel.
  const cases=shells(group,2,'Motones de las escotas'),head=new T.Vector3()
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0)
  /** `run` is the length of sheet between the clew and this block. A block
   * that hangs from an `eye` gets its plates. */
  return (i:number,{hub,axis}:Block,run:number,eye?:T.Vector3)=>{
    wheels.set(i,hub,axis,sheaveRadius,turnOf(run,sheaveRadius),.019)
    if(eye)cases.set(i>>1,hub,axis,head.subVectors(eye,hub),sheaveRadius,.019)
    pose.position.copy(hub)
    pose.quaternion.setFromUnitVectors(up,axis)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    if(i===3)mesh.instanceMatrix.needsUpdate=true
  }
}
