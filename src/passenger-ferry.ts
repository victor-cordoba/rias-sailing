// The passenger catamaran under way (scripts/modelos/amarrados, credit in
// ASSETS.md). The same file lies at the quays of La Savina, in
// moored-fleet.ts; these move, so each one carries its own three meshes.
// No line uses it yet: the owner wants the Vigo–Cangas ferry as drawn in
// catamaran.ts, closer to the real one, and this hull kept for other places.
// That drawing stands in until the file arrives.
import * as T from 'three/webgpu'
import {mix,texture,vec3} from 'three/tsl'
import {catamaran} from './catamaran.ts'
import {model} from './models.ts'
import {metres} from './moored-fleet.ts'

type Hull={levels:T.BufferGeometry[],map:T.Texture,finish:T.Texture}
// Where each mesh gives way to the next one, in metres.
const until=[0,140,780],call=6000
let file:Promise<Hull>|undefined

function load(){
  return file??=model('amarrados/catamaran-pasaje').then(scene=>{
    const found:T.Mesh[]=[]
    scene.updateMatrixWorld(true)
    scene.traverse(o=>{if((o as T.Mesh).isMesh)found.push(o as T.Mesh)})
    const {map,roughnessMap}=found[0].material as T.MeshStandardMaterial
    map!.anisotropy=4
    // The file points its bow to +Z and the traffic to -Z.
    const levels=['L0','L1','L2'].map(name=>metres(found.find(m=>m.name===name||m.parent?.name===name)!).rotateY(Math.PI))
    return {levels,map:map!,finish:roughnessMap!}
  }).catch(error=>{file=undefined;throw error})
}

/** A ferry with its band in `paint`, linear reflectance. Bow towards -Z. */
export function passengerFerry(name:string,paint:readonly [number,number,number]){
  const boat=new T.Group(),plain=catamaran()
  boat.name=name
  plain.name='Silueta del ferri'
  boat.add(plain)
  let asked=false
  const from=new T.Vector3()
  // Nobody fetches a ferry from the other end of the map.
  const ask=(_renderer:unknown,_scene:unknown,camera:T.Camera)=>{
    if(asked||from.setFromMatrixPosition(camera.matrixWorld).distanceTo(boat.position)>call)return
    asked=true
    load().then(({levels,map,finish})=>{
      const coat=new T.MeshStandardNodeMaterial({side:T.DoubleSide}),orm=texture(finish)
      coat.name='Catamarán de pasaje'
      coat.colorNode=texture(map).rgb.mul(mix(vec3(1),vec3(...paint),orm.r))
      coat.roughnessNode=orm.g
      coat.metalnessNode=orm.b
      const lod=new T.LOD()
      levels.forEach((geometry,i)=>lod.addLevel(new T.Mesh(geometry,coat),until[i],.04))
      boat.add(lod)
      plain.visible=false
    }).catch(()=>{})
  }
  plain.traverse(o=>{if((o as T.Mesh).isMesh)o.onBeforeRender=ask as typeof o.onBeforeRender})
  return boat
}
