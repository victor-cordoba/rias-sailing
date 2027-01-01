// Modelos de terceros aligerados con scripts/modelos. Cada uno viene en
// metros, apoyado en y=0, centrado y con el morro o la proa hacia +Z.
// Autor y licencia de cada pieza, en ASSETS.md y en public/FUENTES.txt.
import * as T from 'three/webgpu'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {stamped} from './assets.ts'
import {PhotoLoader,packModel} from './photo-pack.ts'

const loaded=new Map<string,Promise<T.Group>>()
const skins=new Map<string,T.Texture>()

// The original stays in the cache. Every caller gets its own node tree
// over the shared geometry, materials and textures.
export function model(name:string):Promise<T.Group>{
  let wait=loaded.get(name)
  if(!wait){
    wait=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(stamped('./modelos/'+name+'.glb')).then(async file=>{
        const scene=file.scene as unknown as T.Group
        await packModel(scene)
        return scene
      })
    wait.catch(()=>loaded.delete(name))
    loaded.set(name,wait)
  }
  return wait.then(scene=>scene.clone())
}

// A second paint job: the same material with another colour map.
export function repaint(copy:T.Object3D,material:string,skin:string){
  let map=skins.get(skin)
  if(!map){
    map=new PhotoLoader({flip:false}).load(stamped('./modelos/'+skin+'.webp'))
    map.colorSpace=T.SRGBColorSpace
    skins.set(skin,map)
  }
  const done=new Map<T.Material,T.Material>()
  copy.traverse(o=>{
    const mesh=o as T.Mesh,old=mesh.material as T.MeshStandardMaterial
    if(!mesh.isMesh||old.name!==material)return
    if(!done.has(old)){
      const next=old.clone()
      next.map=map
      done.set(old,next)
    }
    mesh.material=done.get(old)!
  })
}
