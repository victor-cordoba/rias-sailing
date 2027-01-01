import type {Woodlot} from './woodlots.ts'
import {world} from './world.ts'

// Crowns read from the LiDAR heights and the photograph of the Xunta
// (scripts/costa/relieve/arboles.py): 6 bytes for each group of them.
const span=4096,{x:west,z:north}=world.bounds
export function readTrees(data:ArrayBuffer,key:string,height:(x:number,z:number)=>number):Woodlot[]{
  const view=new DataView(data),n=view.getUint32(4,true)
  if(view.getUint32(0)!==0x41524231||view.byteLength!==8+6*n)throw Error('Arbolado de la tesela '+key)
  const [col,row]=key.split('-').map(Number),x0=west+span*col,z0=north+span*row
  const sites:Woodlot[]=[]
  for(let i=0;i<n;i++){
    const o=8+6*i,x=x0+view.getUint16(o,true)/10,z=z0+view.getUint16(o+2,true)/10
    const y=height(x,z),kind=view.getUint8(o+5),grove=kind>>4&1,full=kind>>5&1
    if(!(y>1.2))continue
    // The flight sorts heights in classes: spread them again inside each.
    const vary=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1
    const h=Math.max(3.2,view.getUint8(o+4)/4*(.92+.3*vary)),dark=(kind&15)/15
    const w=grove?Math.max(26,h*2)*(.95+.35*vary):Math.max(full?10:5.5,h*(full?1.25:.95))*(.9+.35*vary)
    const reach=w*.35
    const low=Math.min(y,height(x+reach,z),height(x-reach,z),height(x,z-reach),height(x,z+reach))
    if(!(low>.4))continue
    sites.push({x,z,y:Math.max(low,y-h*.35),h,w,yaw:0,tint:shade(dark)})
  }
  return sites
}
// Pines and eucalyptus are the dark crowns; orchards and lawns the light.
function shade(light:number){
  const mix=(a:number,b:number)=>Math.round(a+(b-a)*light)
  return mix(0x8c,0xcb)<<16|mix(0xa4,0xc6)<<8|mix(0x96,0x9e)
}
