import * as T from 'three/webgpu'
import {cliffGeometry,detail} from './cliffs.ts'
import {clefts,limestone} from './far-fine.ts'
import {packed,PhotoLoader,sheetOf,show as paint,takes} from './photo-pack.ts'
import {stamped} from './assets.ts'
import {geodata,world} from './world.ts'
import type {FinePlace} from './far-fine.ts'
import {rim,type Strip} from './poniente-land.ts'

// Draws the strips of coast. A piece further than three kilometres is a
// single mesh with one sample in eight, under the general photograph. On
// approach it opens in squares of 256 m with its own; left behind, it gives
// back its squares and lends its texture to the next, so that a passage along
// the whole coast weighs on an iPhone no more than one cove.
const side=128,near=3000
/** Blocks of grey limestone under Santa Agnès and from es Savinar to
 *  Llentrisca; between them, and at Es Cubells, flat beds of ochre marès. */
type Rock=Pick<FinePlace,'pale'|'warm'|'sand'|'beach'|'wood'>
function west({x0,z0}:{x0:number,z0:number}):Rock{
  if(z0< -11400)return {pale:[.43,.355,.27],warm:[.40,.255,.155]} as const
  if(z0>3800&&x0< -12500)return {pale:[.425,.345,.255],warm:[.395,.25,.145]} as const
  return {pale:[.445,.34,.23],warm:[.415,.24,.13],sand:true,wood:true} as const
}
/** Grey limestone on the high west and the capes; warmer and sandier on the low
 *  coast from Xarraca to Cala d’en Serra, and red earth at Sant Vicent. */
function north({x0,z0}:{x0:number,z0:number}):Rock{
  if(x0<6200)return {pale:[.43,.35,.26],warm:[.405,.25,.145],beach:true,wood:true}
  if(x0<11400)return {pale:[.445,.345,.24],warm:[.415,.245,.135],sand:true,wood:true}
  return {pale:[.435,.34,.245],warm:[.42,.24,.135],sand:z0> -18600,wood:true}
}
/** Ochre marl at Aigües Blanques and es Figueral, grey limestone in the capes
 *  of Campanitx and Cala Llonga, and flat beds of marès between them. */
function levante({x0,z0}:{x0:number,z0:number}):Rock{
  if(z0< -14000)return {pale:[.47,.375,.26],warm:[.42,.27,.155],sand:true,wood:true}
  if(x0>16800||x0<10800&&z0< -1500)return {pale:[.43,.35,.255],warm:[.40,.25,.145],sand:true,wood:true}
  return {pale:[.455,.35,.235],warm:[.415,.24,.13],sand:true,wood:true}
}
/** Red earth and marès from Porroig to sa Caleta; grey in the Cap des Falcó. */
function migjorn({x0,z0}:{x0:number,z0:number}):Rock{
  if(z0>7800)return {pale:[.43,.35,.26],warm:[.40,.255,.15],sand:true,wood:true}
  return x0> -8300?{pale:[.47,.335,.22],warm:[.43,.215,.105],sand:true,wood:true}:{pale:[.455,.345,.235],warm:[.42,.245,.13],sand:true,wood:true}
}
/** Rock of each strip, by the name of its file. */
const rocks:Record<string,(piece:{x0:number,z0:number})=>Rock>={
  poniente:west,
  tramuntana:north,
  levante,migjorn
}
export const rockOf=(g:{name:string,x0:number,z0:number})=>(rocks[g.name.split('-')[0]]??west)(g)
type Print={map:T.Texture,free:boolean}

export function stripView(scene:T.Scene,pieces:readonly Strip[],sky:T.Color,general:T.Material){
  const loader=new PhotoLoader(),prints:Print[]=[],{bounds}=world
  const atlas=(x:number,z:number):[number,number]=>[(x-bounds.x)/bounds.width,1-(z-bounds.z)/bounds.depth]
  const drawing=pieces.map(g=>{
    const {x0,z0,step,width,rows}=g,drawn=(i:number,j:number)=>g.covers(x0+i*step,z0+j*step)
    const squares:{a:number,b:number,w:number,h:number,x:number,z:number,shown:number,meshes:Map<number,T.Mesh>}[]=[]
    for(let b=rim;b<rows-1-rim;b+=side)for(let a=rim;a<width-1-rim;a+=side)
      if(drawn(a+side/2,b+side/2))squares.push({a,b,w:side+1,h:side+1,x:x0+step*(a+side/2),z:z0+step*(b+side/2),shown:0,meshes:new Map()})
    const far=g.rough
    const whole=new T.Mesh(cliffGeometry(far,{a:1,b:1,w:far.width-2,h:far.rows-2},1,undefined,{drawn:(i,j)=>g.covers(x0+i*far.step,z0+j*far.step),uv:atlas}),general)
    whole.name='Costa · '+g.name+' · 16 m'
    whole.receiveShadow=true
    scene.add(whole)
    let material:T.Material&{map:T.Texture|null}|undefined,image:HTMLImageElement|undefined,print:Print|undefined,asked=false,close=false
    function dress(map:T.Texture){
      // Until now the material did not exist: it is made with its first photograph.
      if(material)material.map=map
      else material=limestone(map,rockOf(g),sky) as unknown as NonNullable<typeof material>
    }
    async function photograph(){
      asked=true
      try{
        let own:T.Texture|undefined
        if(!image){
          own=await loader.loadAsync(stamped(geodata+g.name+'.webp'))
          own.colorSpace=T.SRGBColorSpace
          own.anisotropy=8
          image=sheetOf(own).picture as HTMLImageElement
        }
        const [sheet]=await Promise.all([own?sheetOf(own):packed(image),g.warm()])
        if(!close)return
        print=prints.find(p=>p.free&&takes(p.map,sheet))
        if(print)paint(print.map,sheet)
        else{
          if(!own){own=paint(new T.Texture(),sheet);own.colorSpace=T.SRGBColorSpace;own.anisotropy=8}
          prints.push(print={map:own,free:false})
        }
        print.free=false
        dress(print.map)
        update(lastX,lastZ)
      }catch{console.warn('Se conserva la foto general en '+g.name)}
      finally{asked=false}
    }
    let lastX=0,lastZ=0
    function update(x:number,z:number){
      lastX=x;lastZ=z
      const away=Math.hypot(Math.max(x0-x,x-g.east,0),Math.max(z0-z,z-g.south,0))
      close=away<near+(print?250:0)
      if(close&&!print&&!asked)void photograph()
      if(!close&&print){print.free=true;print=undefined}
      const open=close&&!!print
      whole.visible=!open&&whole.geometry.index!.count>0
      let crack:ReturnType<typeof clefts>|undefined
      for(const s of squares){
        const d=open?detail(Math.max(0,Math.hypot(s.x-x,s.z-z)-side)):0
        if(d!==s.shown&&d&&!s.meshes.has(d)){
          const mesh=new T.Mesh(cliffGeometry(g,s,d,crack??=clefts(g)),material)
          mesh.name='Costa · '+g.name+' · '+step*d+' m'
          mesh.receiveShadow=true
          scene.add(mesh)
          s.meshes.set(d,mesh)
        }
        for(const [key,mesh] of s.meshes){
          mesh.visible=key===d&&mesh.geometry.index!.count>0
          // Detail is made again on the way back: it is not worth keeping.
          if(!open){scene.remove(mesh);mesh.geometry.dispose();s.meshes.delete(key)}
        }
        s.shown=d
      }
    }
    return update
  })
  return (x:number,z:number)=>{for(const d of drawing)d(x,z)}
}
