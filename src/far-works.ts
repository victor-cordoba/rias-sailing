import {berthFrames} from './hull.ts'
import type {Obstacle} from './navigation.ts'
import type {WaterShape} from './hull-contact.ts'

// Piers and breakwaters over the water, from OpenStreetMap, and the boats
// that lie along them or at a buoy. Plans only: far-coast.ts draws them and
// the boats of the player collide with them.
type Height=(x:number,z:number)=>number
export type Work={c:'pantalan'|'muelle'|'dique'|'muralla',f:0|1,w:number,a:0|1,p:number[]}
export type Leg={x:number,z:number,dx:number,dz:number,length:number,width:number,floating:boolean,stone:boolean}
export type Moored={x:number,z:number,dx:number,dz:number,size:number,tone:number,sail:boolean}
export type Anchorage={x:number,z:number,r:number,n:number}
const hash=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1

/** Straight stretches of every open work. */
export function legsOf(works:readonly Work[]):Leg[]{
  return works.flatMap(({c,f,w,a,p})=>{
    const legs:Leg[]=[]
    if(a||c==='muralla')return legs
    for(let i=2;i<p.length;i+=2){
      const ax=p[i-2],az=p[i-1],length=Math.hypot(p[i]-ax,p[i+1]-az)
      if(length<.8)continue
      const dx=(p[i]-ax)/length,dz=(p[i+1]-az)/length
      // The timber of a pier overlaps at its bends.
      legs.push({x:(ax+p[i])/2,z:(az+p[i+1])/2,dx,dz,length:length+w*.5,width:w,floating:!!f,stone:c!=='pantalan'})
    }
    return legs
  })
}
const shape=(x:number,z:number,dx:number,dz:number,length:number,width:number):WaterShape=>
  ({x,z,dx,dz,reach:Math.hypot(length,width)/2,sections:[[-length/2,width/2,0],[length/2,width/2,0]]})
/** One contour shared by a chain of discs, like the quays of the port. */
function chain(hull:WaterShape,length:number,width:number):Obstacle[]{
  const count=Math.max(1,Math.ceil(length/width)),out:Obstacle[]=[]
  for(let i=0;i<count;i++){
    const u=count===1?0:(i/(count-1)-.5)*Math.max(0,length-width)
    out.push({x:hull.x+hull.dx*u,z:hull.z+hull.dz*u,radius:width/2,hull})
  }
  return out
}
export const legObstacles=(legs:readonly Leg[])=>legs.flatMap(l=>chain(shape(l.x,l.z,l.dx,l.dz,l.length,l.width),l.length,l.width))
/** Closed works stop a hull along their edge. */
export const edgeObstacles=(works:readonly Work[])=>works.filter(w=>w.a&&w.c!=='muralla').flatMap(({p})=>
  legObstacles(legsOf([{c:'dique',f:0,w:2.4,a:0,p}])))

const boatShape=(b:Moored):WaterShape=>({x:b.x,z:b.z,dx:b.dx,dz:b.dz,reach:b.size*.56,
  sections:berthFrames.map(([z,w])=>[z*b.size,w*b.size*.36,.86] as const)})
export const mooredObstacles=(fleet:readonly Moored[])=>fleet.flatMap(b=>chain(boatShape(b),b.size,b.size*.36))

/** Boats on both sides of the long piers, and at buoys head to wind. */
export function moor(legs:readonly Leg[],anchorages:readonly Anchorage[],height:Height,wind:number,keep:readonly {x:number,z:number}[],small:readonly {x:number,z:number,r:number}[]=[]):Moored[]{
  const fleet:Moored[]=[],near=new Map<string,Moored[]>()
  const cell=(x:number,z:number)=>Math.floor(x/16)+','+Math.floor(z/16)
  function free(b:Moored,room:number){
    // Departures stay clear, with water to leave under sail.
    if(keep.some(k=>Math.hypot(k.x-b.x,k.z-b.z)<62))return false
    for(const u of [-.55,0,.55])if(height(b.x+b.dx*b.size*u,b.z+b.dz*b.size*u)!==0)return false
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of near.get(cell(b.x+16*i,b.z+16*j))??[])
      if(Math.hypot(o.x-b.x,o.z-b.z)<(Math.abs(o.dx*b.dx+o.dz*b.dz)>.9?room:(o.size+b.size)*.5+1))return false
    return true
  }
  const add=(b:Moored)=>{fleet.push(b);const k=cell(b.x,b.z);near.has(k)?near.get(k)!.push(b):near.set(k,[b])}
  const crosses=(x:number,z:number,own:Leg)=>legs.some(l=>{
    if(l===own)return false
    const ux=x-l.x,uz=z-l.z
    return Math.abs(ux*l.dx+uz*l.dz)<l.length/2+1.6&&Math.abs(ux*l.dz-uz*l.dx)<l.width/2+1.6
  })
  for(const l of legs){
    if(l.stone||l.length<17)continue
    for(let d=4;d<l.length-3;d+=4.3)for(const side of [-1,1]){
      const u=d-l.length/2,h=hash(l.x+d*side,l.z+d)
      if(h<.24)continue
      const open=small.some(q=>Math.hypot(q.x-l.x,q.z-l.z)<q.r),size=open?4.4+1.8*((h*37)%1):6.4+4.4*((h*37)%1),out=l.width/2+.9+size/2
      const nx=-l.dz*side,nz=l.dx*side,x=l.x+l.dx*u+nx*out,z=l.z+l.dz*u+nz*out
      // Bow away from the pier, as boats lie in the Mediterranean.
      const b={x,z,dx:nx,dz:nz,size,tone:Math.floor(h*997),sail:!open&&(h*91)%1<.5}
      if(crosses(x,z,l)||crosses(x+nx*size*.5,z+nz*size*.5,l)||!free(b,size*.37+.5))continue
      add(b)
    }
  }
  const a=wind*Math.PI/180,bx=Math.sin(a),bz=-Math.cos(a)
  for(const p of anchorages)for(let i=0,n=0;n<p.n&&i<p.n*9;i++){
    const r=p.r*Math.sqrt(hash(i+p.x,p.z)),t=2*Math.PI*hash(p.x,i+p.z),h=hash(p.x+i*3.1,p.z-i*1.7),turn=(h-.5)*.5
    const c=Math.cos(turn),s=Math.sin(turn)
    const b={x:p.x+r*Math.cos(t),z:p.z+r*Math.sin(t),dx:bx*c-bz*s,dz:bz*c+bx*s,size:4.8+5.6*h*h,tone:Math.floor(h*997),sail:h>.55}
    if(crosses(b.x,b.z,legs[0])||!free(b,17))continue
    add(b)
    n++
  }
  return fleet
}
