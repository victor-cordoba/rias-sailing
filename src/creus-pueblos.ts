import * as T from 'three/webgpu'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import {Kit,kitMaterial} from './cadaques-kit.ts'
import {house,unpack,type House,type Packed} from './cadaques-houses.ts'
import {waterfronts} from './creus-paseos.ts'

// The towns between Grifeu and Cerbère, house by house as in Cadaqués: real
// plan and height, and on the fronts that face the water the colour they have
// in photographs. Windows, balconies and the other colours are scenery.
type Height=(x:number,z:number)=>number
const cell=200
type Front={x:number,z:number,fill:(kit:Kit)=>void}
export const creusPueblos=(scene:T.Scene,height:Height,sky:T.Color)=>townHouses(scene,height,sky,{file:'frontera.json',name:'Casas de la frontera',
  near:(x,z)=>Math.hypot(x+10300,Math.max(0,z+10600,-17600-z))<7500,fronts:waterfronts})
/** Houses of a list made by scripts/mapas/frontera_pueblos.py, and the fronts
 *  of each town. `near`: when to ask for the list. */
export function townHouses(scene:T.Scene,height:Height,sky:T.Color,{file,name,near,fronts,reach=6500,detail=1900}:{file:string,name:string,near:(x:number,z:number)=>boolean,fronts?:(height:Height)=>Front[],reach?:number,detail?:number}){
  const root=new T.Group()
  root.name=name
  scene.add(root)
  type Cell={x:number,z:number,fill:(kit:Kit)=>void,mesh?:T.Mesh,near:number,all:number,done:boolean}
  const cells:Cell[]=[]
  let material:T.Material|undefined,asked=false,last=0
  async function load(){
    asked=true
    try{
      const r=await fetch(stamped(geodata+file))
      if(!r.ok)throw Error(String(r.status))
      for(const list of Object.values(await r.json() as Record<string,Packed[]>)){
        const groups=new Map<string,House[]>()
        for(const h of list.map(unpack)){
          const k=Math.floor(h.plan[0][0]/cell)+','+Math.floor(h.plan[0][1]/cell)
          groups.has(k)?groups.get(k)!.push(h):groups.set(k,[h])
        }
        for(const [k,l] of groups){
          const [i,j]=k.split(',').map(Number)
          cells.push({x:(i+.5)*cell,z:(j+.5)*cell,near:0,all:0,done:false,fill:kit=>{for(const h of l)house(kit,h,height)}})
        }
      }
      for(const w of fronts?.(height)??[])cells.push({...w,near:0,all:0,done:false})
    }catch{console.warn('Sin las casas de '+file)}
  }
  return {update(x:number,z:number,magnified:boolean){
    const zoom=magnified?2:1
    if(!asked&&near(x,z))void load()
    // A quarter of each frame at most: the nearest block stands up first.
    let busy=false
    const start=performance.now(),budget=Math.max(6,Math.min(60,(start-last)*.25))
    last=start
    cells.sort((a,b)=>+a.done-+b.done||Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))
    for(const c of cells){
      const d=Math.hypot(c.x-x,c.z-z)
      if(!c.done&&!busy&&d<reach*zoom){
        c.done=true
        const kit=new Kit()
        c.fill(kit)
        if(kit.pos.length){
          c.near=kit.base.length;c.all=c.near+kit.fine.length
          c.mesh=kit.mesh(material??=kitMaterial(sky))
          c.mesh.name=name
          root.add(c.mesh)
        }
        busy=performance.now()-start>budget
      }else if(c.mesh&&d>(reach+3000)*zoom){root.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=undefined;c.done=false}
      if(!c.mesh)continue
      c.mesh.visible=d<reach*zoom
      c.mesh.geometry.setDrawRange(0,d<detail*zoom?c.all:c.near)
      c.mesh.castShadow=d<700
    }
  }}
}
