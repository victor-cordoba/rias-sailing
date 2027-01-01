import {outlines,type WaterShape} from './hull-contact.ts'
import {world} from './world.ts'

// How deep the water is anywhere in the ría, for keels. Same map that colours
// the bottom: EMODnet, with an estimated beach or rock slope by the shore, see
// scripts/mar/fondo.py. A game estimate, never a sounding.
export const chartArea={x:world.bounds.x,z:world.bounds.z,cell:16,columns:world.bounds.width/16,rows:world.bounds.depth/16}
const side=64,room=96
/** Fills a square of side² pixels, two bytes each: root of the depth, sand. */
export type Sounder=(column:number,row:number,side:number)=>Uint8Array|undefined
type Quay={polygon:Float64Array,x0:number,z0:number,x1:number,z1:number}
let sounder:Sounder|undefined,quays:Quay[]=[]
const tiles=new Map<number,Uint8Array>()
let last=-1,held:Uint8Array|undefined

export function useSounder(read?:Sounder){
  sounder=read
  tiles.clear()
  last=-1
}
// A berth is dredged. The map only knows the shore, so it would leave the
// foot of every quay without water for a yacht.
const basin=3.4,reach=26,basinByte=Math.ceil(255*Math.sqrt(basin/40))
export function dredge(objects:readonly {hull?:WaterShape}[]){
  const seen=new Set<WaterShape>()
  quays=[]
  for(const {hull} of objects){
    if(!hull||seen.has(hull))continue
    seen.add(hull)
    for(const polygon of outlines(hull)){
      const q={polygon,x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity}
      for(let i=0;i<polygon.length;i+=2){
        q.x0=Math.min(q.x0,polygon[i]-reach);q.x1=Math.max(q.x1,polygon[i]+reach)
        q.z0=Math.min(q.z0,polygon[i+1]-reach);q.z1=Math.max(q.z1,polygon[i+1]+reach)
      }
      quays.push(q)
    }
  }
  tiles.clear()
  last=-1
}
function beside({polygon}:Quay,x:number,z:number){
  let inside=false
  for(let i=0,j=polygon.length-2;i<polygon.length;j=i,i+=2){
    const ax=polygon[j],az=polygon[j+1],dx=polygon[i]-ax,dz=polygon[i+1]-az,u=x-ax,v=z-az
    const t=Math.min(1,Math.max(0,(u*dx+v*dz)/(dx*dx+dz*dz||1)))
    if((u-t*dx)**2+(v-t*dz)**2<=reach*reach)return true
    if((az>z)!==(polygon[i+1]>z)&&u<dx*v/dz)inside=!inside
  }
  return inside
}

function tile(i:number,j:number){
  const {x,z,cell,columns}=chartArea,key=j*Math.ceil(columns/side)+i
  if(key===last)return held
  let data=tiles.get(key)
  if(!data){
    data=sounder?.(i*side,j*side,side)
    if(!data)return
    const west=x+i*side*cell,north=z+j*side*cell,wide=side*cell
    for(const q of quays){
      if(q.x0>west+wide||q.x1<west||q.z0>north+wide||q.z1<north)continue
      for(let b=0;b<side;b++)for(let a=0;a<side;a++){
        const k=2*(b*side+a)
        if(data[k]<basinByte&&beside(q,west+(a+.5)*cell,north+(b+.5)*cell))data[k]=basinByte
      }
    }
    if(tiles.size>=room)tiles.delete(tiles.keys().next().value!)
    tiles.set(key,data)
  }
  last=key
  return held=data
}
const clamp=(v:number,top:number)=>v<0?0:v>top?top:v
function sample(x:number,z:number,band:0|1){
  const u=(x-chartArea.x)/chartArea.cell-.5,v=(z-chartArea.z)/chartArea.cell-.5
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  let sum=0
  for(let n=0;n<4;n++){
    const c=clamp(i+(n&1),chartArea.columns-1),r=clamp(j+(n>>1),chartArea.rows-1)
    const data=tile(c>>6,r>>6)
    if(!data)return
    sum+=data[2*((r&63)*side+(c&63))+band]*(n&1?a:1-a)*(n>>1?b:1-b)
  }
  return sum/255
}
/** Metres of water at low tide. Without the map, open sea. */
export function depthAt(x:number,z:number){
  const root=sounder&&sample(x,z,0)
  return root===undefined?Infinity:root*root*40
}
/** Share of sand on the bottom, 0 on rock. */
export const sandAt=(x:number,z:number)=>sounder&&sample(x,z,1)||0
