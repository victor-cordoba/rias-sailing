import * as T from 'three/webgpu'
import {crewShadowLayer,fromCollar} from './crew-visor.ts'
import type {Body} from './crew-body.ts'

export type WheelTarget={x:number,y:number,diameter:number}
type Skipper={mesh:T.Object3D,header?:Body['header']}

// The pilot is already skinned and has a working grip on the moving wheel.
// Keep the whole figure for the sun. Inside the collar share its skeleton,
// material and attributes, including the animated fingers of the launch.
export function pilotVisor(craft:T.Group){
  const sleeves=new WeakMap<T.Object3D,{mesh:T.SkinnedMesh,source:T.BufferGeometry}>()
  let previous:Skipper|undefined,visible:T.SkinnedMesh|undefined
  return (person?:Skipper)=>{
    if(previous&&person!==previous)previous.mesh.layers.set(0)
    if(visible)visible.visible=false
    previous=person
    if(!person)return
    const {mesh,header}=person
    mesh.layers.set(crewShadowLayer)
    // Gaspar keeps his own anatomy, including his dorsal fin and his shadow.
    if(!header||!(mesh instanceof T.SkinnedMesh))return
    let shirt=sleeves.get(mesh)
    if(!shirt||shirt.source!==mesh.geometry){
      // The fingers can arrive after the first frame aboard.
      if(shirt)craft.remove(shirt.mesh)
      shirt={mesh:fromCollar(mesh,header),source:mesh.geometry}
      sleeves.set(mesh,shirt)
      craft.add(shirt.mesh)
    }
    visible=shirt.mesh
    // clone(false) inherits the shadow layer of the complete figure.
    visible.layers.set(0)
    visible.name='Patrón · A Voadora'
    visible.scale.copy(mesh.scale)
    visible.visible=true
  }
}

// Metres in the launch. Keep the eyes above and just ahead of the root
// of the head. Suppress most of the shoulders' sideways sway when turning.
export function pilotView(){
  const eye=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3(),point=new T.Vector3()
  const target:WheelTarget={x:0,y:0,diameter:0}
  const basis=new T.Quaternion(),rotation=new T.Euler()
  function place(camera:T.PerspectiveCamera,boat:T.Group,craft:T.Group,head:T.Vector3,yaw:number,pitch:number){
    eye.copy(head)
    eye.x=-.27007+.38*(eye.x+.29)
    eye.y+=.063
    eye.z-=.085
    camera.position.copy(eye).applyMatrix4(craft.matrix).applyQuaternion(boat.quaternion).add(boat.position)
    // Pitch about the transom is already in the eye position. The inner
    // ear stabilises part of the roll and the fastest bow movements.
    const attitude=.68*(craft.rotation.x+boat.rotation.x)
    basis.setFromEuler(rotation.set(attitude,boat.rotation.y,boat.rotation.z*.36,'YXZ'))
    up.set(0,1,0).applyQuaternion(basis)
    const down=T.MathUtils.clamp(.425-pitch,-1.38,1.4)
    look.set(Math.sin(yaw)*Math.cos(down),-Math.sin(down),-Math.cos(yaw)*Math.cos(down))
    camera.up.copy(up)
    camera.lookAt(look.applyQuaternion(basis).add(camera.position))
  }
  // NDC converted to fractions of the CSS viewport. Project the physical
  // hub after rendering. Use the centred fallback when looking elsewhere.
  function hit(camera:T.PerspectiveCamera,wheel:T.Object3D):WheelTarget|undefined{
    point.setFromMatrixPosition(wheel.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    if(point.z>=-.16)return
    const d=.1543*camera.projectionMatrix.elements[5]/-point.z
    point.applyMatrix4(camera.projectionMatrix)
    const x=(1+point.x)*.5,y=(1-point.y)*.5
    if(x<.16||x>.84||y<.25||y>.945||d<.105||d>.48)return
    target.x=x;target.y=y;target.diameter=d
    return target
  }
  return {place,hit}
}

export const pilotField=(aspect:number)=>T.MathUtils.clamp(82+(1.2-aspect)*12,78,95)
