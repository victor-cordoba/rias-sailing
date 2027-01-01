import * as T from 'three/webgpu'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import {scannedRocks} from './martino-stone.ts'
import {Kit,kitMaterial,type P2} from './cadaques-kit.ts'
import {house,unpack,type House,type Packed} from './cadaques-houses.ts'
import {bastion,beached,church,cypressMesh,cypresses,daliHouse,grove,promenade,slates} from './cadaques-sights.ts'
import type {mooredFleet} from './moored-fleet.ts'
import type {Skyline} from './coast-light.ts'

// Cadaqués and Portlligat. Every house of this rectangle comes from its own
// list; the general houses of the map keep out of it.
export const quarter={x0:-1150,z0:-1700,x1:1100,z1:700}
export const inQuarter=(x:number,z:number)=>x>quarter.x0&&x<quarter.x1&&z>quarter.z0&&z<quarter.z1
type Height=(x:number,z:number)=>number
type Data={casas:Packed[],ribas:[top:number,deep:number,line:number[]][]}
const cell=220

export function cadaques(scene:T.Scene,height:Height,sky:T.Color,moored?:ReturnType<typeof mooredFleet>){
  const root=new T.Group()
  root.name='Cadaqués y Portlligat'
  for(const b of beached(height))moored?.add('playa',b.x,b.z,b.turn,b.size,b.tone,b.y)
  scene.add(root)
  const skyline:Skyline[]=[{x:-766,z:-341,top:50,radius:6,color:0xf1ecdd},{x:-650,z:-300,top:20,radius:22,color:0xf1eee6}]
  type Cell={x:number,z:number,build:()=>T.Mesh|undefined,mesh?:T.Mesh,near:number,all:number,done:boolean}
  const cells:Cell[]=[],extras:{mesh:T.Object3D,x:number,z:number,reach:number}[]=[]
  let material:T.Material|undefined,asked=false,last=0,details:(()=>void)|undefined
  const paint=()=>material??=kitMaterial(sky)
  const add=(x:number,z:number,name:string,fill:(kit:Kit)=>void)=>{
    const c:Cell={x,z,near:0,all:0,done:false,build:()=>{
      const kit=new Kit()
      fill(kit)
      if(!kit.pos.length)return
      c.near=kit.base.length;c.all=c.near+kit.fine.length
      const mesh=kit.mesh(paint())
      mesh.name=name
      return mesh
    }}
    cells.push(c)
  }
  async function load(){
    asked=true
    try{
      const r=await fetch(stamped(geodata+'cadaques.json'))
      if(!r.ok)throw Error(String(r.status))
      const data=await r.json() as Data,groups=new Map<string,House[]>()
      const list=data.casas.map(unpack)
      for(const h of list){
        const k=Math.floor(h.plan[0][0]/cell)+','+Math.floor(h.plan[0][1]/cell)
        groups.has(k)?groups.get(k)!.push(h):groups.set(k,[h])
      }
      for(const [k,l] of groups){
        const [i,j]=k.split(',').map(Number)
        add((i+.5)*cell,(j+.5)*cell,'Casas de Cadaqués · '+k,kit=>{for(const h of l)house(kit,h,height)})
      }
      add(-640,-290,'Santa Maria y paseos',kit=>{
        church(kit)
        bastion(kit)
        for(const [top,deep,p] of data.ribas.slice(0,-1))promenade(kit,Array.from({length:p.length/2},(_,i):P2=>[p[2*i]/10,p[2*i+1]/10]),height,top,deep)
      })
      add(90,-905,'Casa de Dalí',kit=>{
        daliHouse(kit,height)
        const [top,deep,p]=data.ribas[data.ribas.length-1]
        promenade(kit,Array.from({length:p.length/2},(_,i):P2=>[p[2*i]/10,p[2*i+1]/10]),height,top,deep)
      })
      const rocks=await scannedRocks().catch(()=>undefined)
      details=()=>{
        if(rocks)extras.push({mesh:slates(list,height,rocks.pieces,rocks.stone),x:-645,z:-300,reach:1600})
        extras.push({mesh:cypressMesh(cypresses,height),x:0,z:-600,reach:3200})
        for(const e of extras)if(!e.mesh.parent)root.add(e.mesh)
      }
    }catch{console.warn('Sin las casas de Cadaqués')}
    try{
      const r=await fetch(stamped(geodata+'cadaques-arboles.bin'))
      if(!r.ok)throw Error(String(r.status))
      const mesh=grove(await r.arrayBuffer(),height)
      extras.push({mesh,x:-200,z:-600,reach:4200})
      root.add(mesh)
    }catch{console.warn('Sin los olivos de Cadaqués')}
  }
  function update(x:number,z:number,magnified:boolean){
    const far=Math.hypot(x+200,z+600),zoom=magnified?2:1
    if(!asked&&far<7500)void load()
    if(details&&far<3000){details();details=undefined}
    // A quarter of each frame at most: the nearest quarter stands up first.
    let busy=false
    const start=performance.now(),budget=Math.max(6,Math.min(60,(start-last)*.25))
    last=start
    cells.sort((a,b)=>+a.done-+b.done||Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))
    for(const c of cells){
      const d=Math.hypot(c.x-x,c.z-z)
      if(!c.done&&!busy&&d<6500*zoom){
        c.done=true
        c.mesh=c.build()
        if(c.mesh)root.add(c.mesh)
        busy=performance.now()-start>budget
      }
      if(!c.mesh)continue
      c.mesh.visible=d<6500*zoom
      c.mesh.geometry.setDrawRange(0,d<1100*zoom?c.all:c.near)
      c.mesh.castShadow=d<700
    }
    for(const e of extras)e.mesh.visible=Math.hypot(e.x-x,e.z-z)<e.reach*zoom
  }
  return {skyline,update}
}
