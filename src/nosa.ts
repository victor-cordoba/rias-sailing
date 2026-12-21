import {noise} from './noise.ts'
import type {Cover} from './rodas-cover.ts'

// Praia de Nosa Señora, southern edge of Illa do Faro. Extents read
// from PNOA and edge resolved against the same surface as the hull.
// The wash and colour describe the material, not the depth of water.
export const cove={left:-14408,right:-14272,step:4}
export const carracido={x:-14664,z:3334,dx:56,dz:26,width:4.5}
export function pierPoint(t:number){
  const {x,z,dx,dz}=carracido
  return {x:x+t*dx,z:z+t*dz}
}

function smooth(t:number){
  const a=Math.max(0,Math.min(1,t))
  return a*a*(3-2*a)
}

export function nosaSenora(height:(x:number,z:number)=>number){
  const {left,right,step}=cove
  const line:{x:number,z:number,fade:number}[]=[]
  for(let x=left;x<=right;x+=step){
    let z=3170
    while(z>3040&&height(x,z)===0)z-=.5
    if(!(height(x,z)>0))throw Error('Perfil de Nosa Señora sin costa en '+x)
    line.push({x,z,fade:smooth(Math.min(x-left,right-x)/21)})
  }
  const dry=line.map(p=>p.z)
  function tint(x:number,z:number,profile=dry){
    if(x<left-64||x>right+64||z<3040||z>3376)return 0
    const t=Math.min(line.length-1,Math.max(0,(x-left)/step))
    const i=Math.min(Math.floor(t),line.length-2)
    const edge=profile[i]+(t-i)*(profile[i+1]-profile[i])
    const d=z-edge
    if(d<0)return 0
    const span=187+19*Math.cos(x*.064)+12*Math.sin(x*.15)
    const breadth=Math.min(64,d*.61)
    const ends=smooth((Math.min(x-left,right-x)+breadth)/(27+breadth))
    return ends*(1-smooth(d/span))
  }
  return {line,tint}
}

// Keep the sand open. Boulder and shrub placement is deterministic and
// restricted to land on the shoulders of the cove and above Carracido.
export function coveCover(height:(x:number,z:number)=>number){
  const rocks:Cover[]=[],scrub:Cover[]=[]
  let seed=4578
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  for(let u=-14648;u< -14128;u+=3.8)for(let v=3000;v<3320;v+=3.8){
    const x=u+random()*3.8,z=v+random()*3.8
    const y=height(x,z)
    if(!(y>1.35&&y<26)||x>cove.left-2&&x<cove.right+2&&z>3068)continue
    const patch=noise(x/21,z/17)
    if(random()>.24+.55*patch)continue
    const rock=y<5||patch<.39
    const w=rock?1.9+random()*3.8:3.8+random()*4
    const r=w*.55
    if([[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>!(height(x+a,z+b)>0)))continue
    const h=rock?w*(.45+random()*.44):.85+random()*1.79
    const tint=rock?(y<3?0x6f695e:patch<.25?0x978e7c:0xb7ac9a):
      (patch<.52?0x958750:patch<.67?0x748044:0x687448)
    const sites=rock?rocks:scrub
    sites.push({x,y,z,w,h,tint,yaw:random()*Math.PI})
  }
  return {rocks,scrub}
}
