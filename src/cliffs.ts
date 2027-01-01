import * as T from 'three/webgpu'
import {limestone,type FinePlace} from './far-fine.ts'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import type {Grid} from './height-field.ts'

// High limestone coasts in relief of 2 m (scripts/mapas/sur.py), in squares of
// 256 m: whole near by, one sample in two, four or eight far off. A square is
// built the first time it is seen, and hangs a skirt so that neighbours of
// different detail leave no gap. Collisions read the same samples.
const side=128

/** Ground lost in each cleft: -1 on an edge, 1 at the bottom of a crack. */
export function clefts(g:Grid){
  const {width:w,rows:h,surface:y}=g,sum=new Float64Array((w+1)*(h+1)),out=new Float32Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)sum[(j+1)*(w+1)+i+1]=y[j*w+i]+sum[j*(w+1)+i+1]+sum[(j+1)*(w+1)+i]-sum[j*(w+1)+i]
  const mean=(i:number,j:number,r:number)=>{
    const a=Math.max(0,i-r),b=Math.min(w,i+r+1),c=Math.max(0,j-r),d=Math.min(h,j+r+1)
    return (sum[d*(w+1)+b]-sum[c*(w+1)+b]-sum[d*(w+1)+a]+sum[c*(w+1)+a])/((b-a)*(d-c))
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,[dx,dz]=slope(g,i,j)
    out[k]=Math.max(-1,Math.min(1,((mean(i,j,2)-y[k])/3.2+(mean(i,j,6)-y[k])/9)/Math.hypot(dx,1,dz)*1.5))
  }
  return out
}
function slope({width:w,rows:h,step,surface:y}:Grid,i:number,j:number){
  // Flat ground is stored in decimetres: a wider look hides its steps.
  const k=j*w+i,far=i>2&&j>2&&i<w-3&&j<h-3
  if(far){const dx=(y[k+3]-y[k-3])/(6*step),dz=(y[k+3*w]-y[k-3*w])/(6*step);if(Math.hypot(dx,dz)<.14)return [dx,dz] as const}
  const e=Math.min(w-1,i+1),o=Math.max(0,i-1),u=Math.max(0,j-1),d=Math.min(h-1,j+1)
  return [(y[j*w+e]-y[j*w+o])/(step*(e-o)),(y[d*w+i]-y[u*w+i])/(step*(d-u))] as const
}
/** One sample in how many, by distance to the boat in metres. */
export const detail=(away:number)=>away<480?1:away<1400?2:away<4200?4:8

export function cliffMeshes(scene:T.Scene,g:Grid,name:string,stone:Pick<FinePlace,'pale'|'warm'|'sand'>,sky:T.Color,loader:T.TextureLoader){
  type Square={a:number,b:number,w:number,h:number,x:number,z:number,meshes:Map<number,T.Mesh>,shown:number}
  const {surface:y,width:W,rows:R,x0,z0,step}=g,squares:Square[]=[]
  for(let b=0;b<R-1;b+=side)for(let a=0;a<W-1;a+=side){
    const w=Math.min(side,W-1-a)+1,h=Math.min(side,R-1-b)+1
    let dry=false
    for(let j=0;j<h&&!dry;j++)for(let i=0;i<w;i++)if(y[(b+j)*W+a+i]>0){dry=true;break}
    if(dry)squares.push({a,b,w,h,x:x0+step*(a+(w-1)/2),z:z0+step*(b+(h-1)/2),meshes:new Map(),shown:0})
  }
  let crack:Float32Array|undefined,material:T.Material|undefined
  /** Each level carries only the samples it draws: most squares are far. */
  function build({a,b,w:wide,h:deep}:Square,d:number){
    crack??=clefts(g)
    // The last step falls short where a side is not a multiple of it.
    const stops=(n:number)=>{const s=[];for(let i=0;i<n-1;i+=d)s.push(i);s.push(n-1);return s}
    const us=stops(wide),vs=stops(deep),w=us.length,h=vs.length,n=w*h,rim:number[]=[]
    for(let i=0;i<w;i++)rim.push(i)
    for(let i=0;i<w;i++)rim.push((h-1)*w+i)
    for(let j=0;j<h;j++)rim.push(j*w)
    for(let j=0;j<h;j++)rim.push(j*w+w-1)
    const count=n+rim.length,pos=new Float32Array(3*count),nor=new Float32Array(3*count),uv=new Float32Array(2*count),cleft=new Float32Array(count)
    for(let k=0;k<count;k++){
      const s=k<n?k:rim[k-n],i=a+us[s%w],j=b+vs[Math.floor(s/w)],c=j*W+i,[dx,dz]=slope(g,i,j),l=Math.hypot(dx,1,dz)
      pos.set([x0+step*i,y[c]-(k<n?0:6),z0+step*j],3*k)
      nor.set([-dx/l,1/l,-dz/l],3*k)
      uv.set([i/(W-1),1-j/(R-1)],2*k)
      cleft[k]=crack[c]
    }
    const list:number[]=[],up=(k:number)=>pos[3*k+1]
    const tri=(a:number,b:number,c:number)=>{if(up(a)>0||up(b)>0||up(c)>0)list.push(a,b,c)}
    for(let j=1;j<h;j++)for(let i=1;i<w;i++){
      const a=(j-1)*w+i-1,b=a+1,c=a+w,e=c+1
      // The shorter diagonal keeps the edges of the rock from sawing.
      if(Math.abs(up(a)-up(e))<Math.abs(up(b)-up(c))){tri(a,c,e);tri(a,e,b)}else{tri(a,c,b);tri(b,c,e)}
    }
    const hem=(from:number,start:number,stride:number,n:number,flip:boolean)=>{
      for(let i=1;i<n;i++){
        const a=start+(i-1)*stride,b=a+stride,c=from+i-1,e=c+1
        if(flip){tri(a,b,c);tri(b,e,c)}else{tri(a,c,b);tri(b,c,e)}
      }
    }
    hem(n,0,1,w,true);hem(n+w,(h-1)*w,1,w,false);hem(n+2*w,0,w,h,false);hem(n+2*w+h,w-1,w,h,true)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(pos,3))
    geometry.setAttribute('normal',new T.BufferAttribute(nor,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    geometry.setAttribute('cleft',new T.BufferAttribute(cleft,1))
    geometry.setIndex(new T.Uint16BufferAttribute(list,1))
    return geometry
  }
  function show(s:Square,d:number){
    if(s.shown===d)return
    if(!s.meshes.has(d)){
      if(!material){
        const map=loader.load(stamped(geodata+name+'.webp'))
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=8
        material=limestone(map,stone,sky)
      }
      const mesh=new T.Mesh(build(s,d),material)
      mesh.name='Acantilado '+name+' · '+step*d+' m'
      mesh.receiveShadow=true
      scene.add(mesh)
      s.meshes.set(d,mesh)
    }
    for(const [key,mesh] of s.meshes)mesh.visible=key===d&&mesh.geometry.index!.count>0
    s.shown=d
  }
  return (x:number,z:number)=>{for(const s of squares)show(s,detail(Math.max(0,Math.hypot(s.x-x,s.z-z)-128)))}
}
