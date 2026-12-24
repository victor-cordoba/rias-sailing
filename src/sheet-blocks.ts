import * as T from 'three/webgpu'
import {bracket,leadEye,leadTrack,sheaveRadius,type sheetRoute} from './sheet-route.ts'
import type {batch} from './deck.ts'
import {roofAt} from './deck-hardware.ts'
import {sheaves,shells,turnOf} from './sheaves.ts'

type Parts=ReturnType<typeof batch>
type Block=ReturnType<typeof sheetRoute>['car']
const inox=0xc4ced3,graphite=0x1a252c,alloy=0x677482

// Track, car and eye of the J/80 lead block. The track follows the camber
// of the roof and shows the holes that the plunger of the car drops into.
function leadCar(metal:Parts,side:number){
  const [x,eye,z]=leadEye(side),{fore,aft}=leadTrack,pieces=16,step=(aft-fore)/pieces
  for(let i=0;i<pieces;i++){
    const v=fore+(i+.5)*step
    metal.box(x,roofAt(x,v)+.0055,v,.025,.013,step+.002,graphite)
  }
  for(let v=fore+.03;v<aft-.02;v+=.05)if(Math.abs(v-z)>.06)metal.disc(x,roofAt(x,v)+.012,v,.0045,.001,0x0b0f12)
  for(const v of [fore,aft])metal.box(x,roofAt(x,v)+.008,v,.03,.016,.022,graphite)
  const top=roofAt(x,z)+.012
  metal.box(x,top+.011,z,.044,.022,.096,alloy)
  // Plunger pin with its knob, forward of the eye.
  metal.disc(x,top+.022,z-.03,.006,.012,inox)
  metal.disc(x,top+.034,z-.03,.009,.007,graphite)
  metal.disc(x,top+.022,z+.004,.0085,eye-top-.022,inox)
}

export function blockFeet(metal:Parts,cruiser:boolean,side:number){
  if(!cruiser)leadCar(metal,side)
  for(const lower of [false,true]){
    const {x,y,z,foot,postX:u,postZ:v}=bracket(cruiser,side,lower)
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

// The hubs share a single draw and the wheels another. The axis
// follows the two tangents of the rope.
export function sheetBlocks(group:T.Group,blocks=4){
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
  const mesh=new T.InstancedMesh(geometry,material,blocks)
  mesh.name='Poleas de las escotas'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  group.add(mesh)
  const wheels=sheaves(group,blocks,'Roldanas de las escotas')
  // Side plates of the two lead blocks that hang from a car.
  const cases=shells(group,2,'Motones de las escotas'),head=new T.Vector3()
  const pose=new T.Object3D(),up=new T.Vector3(0,1,0)
  /** `run` is the length of sheet between the clew and this block. A block
   * that hangs by its head from an `eye` gets its side plates. */
  return (i:number,{hub,axis}:Block,run:number,eye?:T.Vector3)=>{
    wheels.set(i,hub,axis,sheaveRadius,turnOf(run,sheaveRadius),.019)
    if(eye)cases.set(i?1:0,hub,axis,head.subVectors(eye,hub),sheaveRadius,.019)
    pose.position.copy(hub)
    pose.quaternion.setFromUnitVectors(up,axis)
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    if(i===blocks-1)mesh.instanceMatrix.needsUpdate=true
  }
}
