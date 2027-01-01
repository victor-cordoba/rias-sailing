import * as T from 'three/webgpu'
import {species,stand} from './trees.ts'
import {stamped} from './assets.ts'
import {awayFromTile,tileCorner} from './sheets.ts'
import {geodata} from './world.ts'

// Lentisk, rosemary, heath and young pines on the slopes next to the sea,
// one by one where the LiDAR flight of the IGN measured something low and
// green, or where the photograph is darker than its surroundings
// (scripts/mapas/verde.py). Only the squares near the boat are planted.
export type Bush={x:number,z:number,w:number,h:number}
type Height=(x:number,z:number)=>number

export function readScrub(data:ArrayBuffer,key:string):Bush[]{
  const view=new DataView(data),n=view.getUint32(4,true)
  if(view.getUint32(0)!==0x4d415431||view.byteLength!==8+6*n)throw Error('Matas de la tesela '+key)
  const {x:x0,z:z0}=tileCorner(key)
  return Array.from({length:n},(_,i)=>{
    const o=8+6*i
    return {x:x0+view.getUint16(o,true)/16,z:z0+view.getUint16(o+2,true)/16,w:view.getUint8(o+4)/10,h:view.getUint8(o+5)/10}
  })
}

const cell=256,reach=1500
export function scrub(scene:T.Scene,height:Height,tiles:readonly string[],tints:readonly number[]){
  type Plot={x:number,z:number,list:Bush[],mesh?:T.InstancedMesh}
  const plots:Plot[]=[],asked=new Set<string>(),pose=new T.Object3D(),tint=new T.Color()
  async function load(key:string){
    asked.add(key)
    try{
      const r=await fetch(stamped(geodata+'matas-'+key+'.bin'))
      if(!r.ok)throw Error(String(r.status))
      const groups=new Map<string,Plot>()
      for(const b of readScrub(await r.arrayBuffer(),key)){
        const i=Math.floor(b.x/cell),j=Math.floor(b.z/cell),k=i+','+j
        let g=groups.get(k)
        if(!g)groups.set(k,g={x:(i+.5)*cell,z:(j+.5)*cell,list:[]})
        g.list.push(b)
      }
      plots.push(...groups.values())
    }catch{console.warn('Sin matas en la tesela '+key)}
  }
  function plant(p:Plot){
    // Broad ones first: a distant square keeps only those.
    const sites=p.list.map(b=>{
      const y=height(b.x,b.z),r=b.w*.3
      return {...b,y:Math.min(y,height(b.x+r,b.z),height(b.x-r,b.z),height(b.x,b.z+r),height(b.x,b.z-r)),own:y}
    }).filter(b=>b.own>1&&b.y>.5&&b.own-b.y<b.w).sort((a,b)=>b.w-a.w)
    p.list=[]
    if(!sites.length)return
    const {geometry,material}=stand(),mesh=new T.InstancedMesh(species(geometry,sites,()=>3),material,sites.length)
    sites.forEach((b,i)=>{
      const v=Math.abs(Math.sin(b.x*12.99+b.z*78.2)*43758)%1
      // The drawn crown fills two thirds of its plane and starts above the foot.
      pose.position.set(b.x,b.y-b.h*.28,b.z)
      pose.scale.set(b.w*1.4,b.h*2,b.w*1.4)
      pose.updateMatrix()
      mesh.setMatrixAt(i,pose.matrix)
      mesh.setColorAt(i,tint.setHex(tints[Math.floor(v*tints.length)]).multiplyScalar(.82+.3*(v*7%1)))
    })
    mesh.name='Matas'
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return mesh
  }
  return (x:number,z:number,magnified:boolean)=>{
    const far=magnified?reach*1.8:reach
    for(const key of tiles)if(!asked.has(key)&&awayFromTile(x,z,key)<far)void load(key)
    // One square for each frame, the nearest of those still bare.
    let next:Plot|undefined,nearest=far
    for(const p of plots){
      const d=Math.hypot(p.x-x,p.z-z)
      if(!p.mesh){
        if(d<nearest){nearest=d;next=p}
        continue
      }
      p.mesh.visible=d<far
      const all=p.mesh.instanceMatrix.count
      p.mesh.count=d<700||magnified?all:Math.ceil(all*.45)
    }
    if(next&&!(next.mesh=plant(next)))plots.splice(plots.indexOf(next),1)
  }
}
