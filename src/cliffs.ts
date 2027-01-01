import * as T from 'three/webgpu'
import {clefts,limestone,type FinePlace} from './far-fine.ts'
import {stamped} from './assets.ts'
import {release} from './slim.ts'
import {geodata} from './world.ts'
import type {Grid} from './height-field.ts'

// High limestone coasts in relief of 2 m (scripts/mapas/sur.py), in squares of
// 256 m: whole near by, one sample in two or four far off, and from afar the
// whole coast in one piece with one in eight. Each is built the first time it
// is seen, and hangs a skirt so that neighbours of different detail leave no
// gap. Collisions read the same samples.
const side=128
type Samples=Pick<Grid,'x0'|'z0'|'width'|'rows'|'step'|'surface'>

function slope({width:w,rows:h,step,surface:y}:Samples,i:number,j:number){
  // Flat ground is stored in decimetres: a wider look hides its steps.
  const k=j*w+i,far=i>2&&j>2&&i<w-3&&j<h-3
  if(far){const dx=(y[k+3]-y[k-3])/(6*step),dz=(y[k+3*w]-y[k-3*w])/(6*step);if(Math.hypot(dx,dz)<.14)return [dx,dz] as const}
  const e=Math.min(w-1,i+1),o=Math.max(0,i-1),u=Math.max(0,j-1),d=Math.min(h-1,j+1)
  return [(y[j*w+e]-y[j*w+o])/(step*(e-o)),(y[d*w+i]-y[u*w+i])/(step*(d-u))] as const
}
/** One sample in how many, by distance to the boat in metres. */
export const detail=(away:number)=>away<400?1:away<1150?2:4

export type CliffWay={
  /** Only the cells it says, by the sample at their middle. */
  drawn?:(i:number,j:number)=>boolean,
  /** Another photograph: where a point of the map falls on it. */
  uv?:(x:number,z:number)=>[number,number]}
/** Each level carries only the samples it draws: most squares are far. */
export function cliffGeometry(g:Samples,{a,b,w:wide,h:deep}:{a:number,b:number,w:number,h:number},d:number,crack?:ReturnType<typeof clefts>,{drawn,uv:at}:CliffWay={}){
  const {surface:y,width:W,rows:R,x0,z0,step}=g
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
    uv.set(at?at(x0+step*i,z0+step*j):[i/(W-1),1-j/(R-1)],2*k)
    if(crack)cleft[k]=crack(i,j,l)
  }
  const list:number[]=[],up=(k:number)=>pos[3*k+1]
  const tri=(a:number,b:number,c:number)=>{if(up(a)>0||up(b)>0||up(c)>0)list.push(a,b,c)}
  for(let j=1;j<h;j++)for(let i=1;i<w;i++){
    if(drawn&&!drawn(a+(us[i-1]+us[i])/2,b+(vs[j-1]+vs[j])/2))continue
    const p=(j-1)*w+i-1,q=p+1,c=p+w,e=c+1
    // The shorter diagonal keeps the edges of the rock from sawing.
    if(Math.abs(up(p)-up(e))<Math.abs(up(q)-up(c))){tri(p,c,e);tri(p,e,q)}else{tri(p,c,q);tri(q,c,e)}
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

export function cliffMeshes(scene:T.Scene,g:Grid,name:string,stone:Pick<FinePlace,'pale'|'warm'|'sand'|'wood'>,sky:T.Color,loader:T.TextureLoader,small=false){
  type Square={a:number,b:number,w:number,h:number,x:number,z:number,meshes:Map<number,T.Mesh>,shown:number}
  const {surface:y,width:W,rows:R,x0,z0,step}=g,squares:Square[]=[]
  for(let b=0;b<R-1;b+=side)for(let a=0;a<W-1;a+=side){
    const w=Math.min(side,W-1-a)+1,h=Math.min(side,R-1-b)+1
    let dry=false
    for(let j=0;j<h&&!dry;j++)for(let i=0;i<w;i++)if(y[(b+j)*W+a+i]>0){dry=true;break}
    if(dry)squares.push({a,b,w,h,x:x0+step*(a+(w-1)/2),z:z0+step*(b+(h-1)/2),meshes:new Map(),shown:0})
  }
  const all:Square={a:0,b:0,w:W,h:R,x:(g.x0+g.east)/2,z:(g.z0+g.south)/2,meshes:new Map(),shown:0}
  let crack:ReturnType<typeof clefts>|undefined
  const materials=new Map<string,T.Material>()
  /** Beyond 4 km a small copy of the photograph does, where there is one. */
  function skin(file:string){
    if(!materials.has(file)){
      const map=loader.load(stamped(geodata+file+'.webp'))
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=8
      // The scans of the rock stay out of the card until it is near.
      materials.set(file,file===name?limestone(map,stone,sky):new T.MeshStandardMaterial({map,roughness:1,color:0xd6d2ca}))
    }
    return materials.get(file)!
  }
  const build=(s:Square,d:number)=>cliffGeometry(g,s,d,small&&s===all?undefined:crack??=clefts(g))
  function show(s:Square,d:number){
    if(s.shown===d)return
    if(d&&!s.meshes.has(d)){
      const mesh=new T.Mesh(build(s,d),skin(s===all&&small?name+'-lejos':name))
      mesh.name='Acantilado '+name+' · '+step*d+' m'
      mesh.receiveShadow=true
      scene.add(mesh)
      s.meshes.set(d,mesh)
    }
    for(const [key,mesh] of s.meshes)mesh.visible=key===d&&mesh.geometry.index!.count>0
    s.shown=d
  }
  return (x:number,z:number)=>{
    const away=Math.hypot(Math.max(x0-x,x-g.east,0),Math.max(z0-z,z-g.south,0)),whole=away>4200
    show(all,whole?8:0)
    for(const s of squares){
      const d=Math.max(0,Math.hypot(s.x-x,s.z-z)-128)
      show(s,whole?0:detail(d))
      if(s.meshes.size)release(scene,s.meshes,level=>away>5200||level===1&&d>1500)
    }
    // Its table weighs four times the relief, and is soon made again.
    if(away>5200)crack=undefined
  }
}
