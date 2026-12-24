import * as T from 'three/webgpu'
import {bracket,sheaveRadius,type sheetRoute} from './sheet-route.ts'
import type {batch} from './deck.ts'
import {roofAt} from './deck-hardware.ts'

type Parts=ReturnType<typeof batch>
type Block=ReturnType<typeof sheetRoute>['car']
const inox=0xc4ced3,graphite=0x1a252c,alloy=0x677482

export function blockFeet(metal:Parts,cruiser:boolean,side:number,mould?:Parts){
  for(const lower of [false,true]){
    const {x,y,z,foot,postX:u,postZ:v}=bracket(cruiser,side,lower)
    if(!lower&&!cruiser){
      // A moulded pod fairs the foot into the soft shoulder of the coachroof.
      const bed=(u:number)=>roofAt(u,z)-.012
      const pod:[number,number][]=[[.585,bed(.585)],[.6,1.03],[.612,1.036],[.722,1.036],[.732,1.024],
        [.728,1.0],[.69,.92],[.664,bed(.664)]]
      const ring=(v:number,k:number):[number,number,number][]=>{
        const r=pod.map(([u,h]):[number,number,number]=>[side*(.648+(u-.648)*k),.93+(h-.93)*k,z+v])
        return side>0?r:r.reverse()
      }
      ;(mould??metal).loft([[-.092,.02],[-.086,.6],[-.074,.9],[-.06,1],[.06,1],[.074,.9],[.086,.6],[.092,.02]]
        .map(([v,k])=>ring(v,k)),mould?0xf0f0e9:alloy)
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
    const crown=!lower&&cruiser ? .047 : 0
    metal.disc(u,foot+.02,v,.009,y+crown-foot-.02,alloy)
    if(x!==u||v!==z)metal.rod([u,y+crown,v],[x,y,z],.009,alloy)
  }
}

// The four sheaves, grooves, cheek plates, bushings and pivot pins
// share a single draw. The axis follows the two tangents of the rope.
export function sheetBlocks(group:T.Group){
  const half=[
    [0,.022,inox],[.005,.022,inox],[.005,.020,graphite],
    [.008,.020,graphite],[.009,.017,inox],[.022,.017,inox],
    [.036,.014,alloy],[.037,.012,alloy],[.036,.010,inox],
    [.025,.009,graphite],[.033,.008,graphite],[.032,.0068,graphite],
    [sheaveRadius,.0049,graphite],[sheaveRadius,0,graphite]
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
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0)
  return (i:number,{hub,axis}:Block)=>{
    pose.position.copy(hub)
    pose.quaternion.setFromUnitVectors(up,axis)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    if(i===3)mesh.instanceMatrix.needsUpdate=true
  }
}
