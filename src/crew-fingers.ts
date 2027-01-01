import {stamped} from './assets.ts'
import {arrivals} from './arrivals.ts'
import * as T from 'three/webgpu'
import type {Role} from './crew-greet.ts'

// Fingers with joints. The file on board has both fists closed and its
// skeleton stops at the hand; `<id>-dedos.bin` brings the bones of every
// finger, a few poses as turns of each bone on its parent, and what each
// vertex of the hands needs to follow them. See scripts/tripulacion/dedos.py.
// Poses blend by turning the bones, so a finger bends at its knuckles and
// keeps its length on the way.
// `palm` points out of each palm, port hand first, in the bound pose of the body.
export type Fingers={vertices:number,left:number,body:number,bones:string[],parent:number[],finger:number[],palm:[number,number,number][],poses:string[],
  index:Uint16Array,rest:Float32Array,still:Float32Array,normal:Int8Array,bone:Uint8Array,weight:Uint8Array,
  pivot:Float32Array,turns:Float32Array}
export type PoseName='puño'|'suelta'|'cerrada'|'peineta'

export function parseFingers(data:ArrayBuffer):Fingers{
  const view=new DataView(data)
  if(view.getUint32(0,true)!==0x31444544)throw new Error('Dedos ilegibles')
  const size=view.getUint32(4,true)
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,size))) as Pick<Fingers,'vertices'|'left'|'body'|'bones'|'parent'|'finger'|'palm'|'poses'>
  let o=8+size
  const take=(bytes:number)=>{const from=o;o+=Math.ceil(bytes/4)*4;return data.slice(from,from+bytes)}
  const n=head.vertices,b=head.bones.length
  return {...head,index:new Uint16Array(take(2*n)),rest:new Float32Array(take(12*n)),still:new Float32Array(take(12*n)),
    normal:new Int8Array(take(4*n)),bone:new Uint8Array(take(4*n)),weight:new Uint8Array(take(4*n)),
    pivot:new Float32Array(take(12*b)),turns:new Float32Array(take(16*b*head.poses.length))}
}

// One download per person taking the wheel or making a gesture.
const stores=new Map<Role,{fingers?:Fingers}>()
export function fingersFor(id:Role):Fingers|undefined{
  const known=stores.get(id)
  if(known)return known.fingers
  const store:{fingers?:Fingers}={}
  stores.set(id,store)
  if(typeof document!=='undefined')void fetch(stamped('./tripulacion/'+id+'-dedos.bin')).then(r=>{
    if(!r.ok)throw new Error('Dedos '+r.status)
    return r.arrayBuffer()
  }).then(data=>{store.fingers=parseFingers(data);arrivals.count++}).catch(()=>{setTimeout(()=>stores.delete(id),2500)})
}

/** Where each finger is between two poses: thumb, index, middle, ring, little. */
export type Blend=readonly [number,number,number,number,number]
// A short finger can reach over a rim only by bending at the knuckle
// differently from the two joints at its tip.
export type Little=readonly [number,number,number]

// World turn and shift of every bone of one hand for a blend of two poses.
// Returns nine numbers of rotation and three of translation per bone.
export function fingerBones(f:Fingers,side:0|1,from:PoseName,to:PoseName,blend:Blend,out=new Float32Array(12*f.bones.length),little?:Little){
  const half=f.bones.length/2,first=side*half,a=4*f.bones.length*f.poses.indexOf(from),b=4*f.bones.length*f.poses.indexOf(to)
  if(a<0||b<0)throw new Error('Postura de mano desconocida')
  for(let i=first;i<first+half;i++){
    // Shortest turn between the two poses of this bone.
    const name=f.bones[i],q=f.turns
    const t=little&&name.startsWith('finger5-')?little[Number(name[8])-1]:blend[f.finger[i]-1]
    let x=q[a+4*i],y=q[a+4*i+1],z=q[a+4*i+2],w=q[a+4*i+3]
    let X=q[b+4*i],Y=q[b+4*i+1],Z=q[b+4*i+2],W=q[b+4*i+3],c=x*X+y*Y+z*Z+w*W
    if(c<0){X=-X;Y=-Y;Z=-Z;W=-W;c=-c}
    let k=1-t,l=t
    if(c<.9995){
      const angle=Math.acos(c),s=Math.sin(angle)
      k=Math.sin((1-t)*angle)/s;l=Math.sin(t*angle)/s
    }
    x=k*x+l*X;y=k*y+l*Y;z=k*z+l*Z;w=k*w+l*W
    const d=1/Math.hypot(x,y,z,w)
    x*=d;y*=d;z*=d;w*=d
    // Rows of the turn on its parent.
    const m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]
    const p=f.parent[i],o=12*i,px=f.pivot[3*i],py=f.pivot[3*i+1],pz=f.pivot[3*i+2]
    let tx=0,ty=0,tz=0
    if(p<0)for(let j=0;j<9;j++)out[o+j]=m[j]
    else{
      const u=12*p
      for(let r=0;r<3;r++)for(let c=0;c<3;c++)out[o+3*r+c]=out[u+3*r]*m[c]+out[u+3*r+1]*m[3+c]+out[u+3*r+2]*m[6+c]
      tx=out[u]*px+out[u+1]*py+out[u+2]*pz+out[u+9]
      ty=out[u+3]*px+out[u+4]*py+out[u+5]*pz+out[u+10]
      tz=out[u+6]*px+out[u+7]*py+out[u+8]*pz+out[u+11]
    }
    // The joint stays where its parent leaves it.
    out[o+9]=(p<0?px:tx)-(out[o]*px+out[o+1]*py+out[o+2]*pz)
    out[o+10]=(p<0?py:ty)-(out[o+3]*px+out[o+4]*py+out[o+5]*pz)
    out[o+11]=(p<0?pz:tz)-(out[o+6]*px+out[o+7]*py+out[o+8]*pz)
  }
  return out
}

// Gives a copy of somebody's geometry hands that move. `shape` poses one
// hand; `reset` puts back the fists of the file.
export function articulate(geo:T.BufferGeometry,f:Fingers,atWheel=false){
  const place=geo.getAttribute('position') as T.BufferAttribute,facing=geo.getAttribute('normal')
  if(f.body!==place.count)return
  const normals=facing instanceof T.InterleavedBufferAttribute?facing.data:facing as T.BufferAttribute
  const stride=normals instanceof T.InterleavedBuffer?normals.stride:3
  // DynamicDrawUsage forces an upload on every draw with this renderer.
  // At the wheel a long hold needs none. In a slide, send just the hands.
  const usage=atWheel?T.StaticDrawUsage:T.DynamicDrawUsage
  place.setUsage(usage)
  normals.setUsage(usage)
  const p=place.array as Float32Array,n=normals.array as Int8Array
  const keep=new Float32Array(3*f.vertices),keepNormal=new Int8Array(3*f.vertices)
  for(let i=0;i<f.vertices;i++)for(let k=0;k<3;k++){
    keep[3*i+k]=p[3*f.index[i]+k]
    keepNormal[3*i+k]=n[stride*f.index[i]+k]
  }
  const bones=new Float32Array(12*f.bones.length)
  // Each hand's own indices are sorted in dedos.py, left hand first.
  const first=Math.min(f.index[0],f.index[f.left]),last=Math.max(f.index[f.left-1],f.index[f.vertices-1])
  const flush=()=>{
    if(atWheel){
      place.clearUpdateRanges()
      normals.clearUpdateRanges()
      place.addUpdateRange(3*first,3*(last-first+1))
      normals.addUpdateRange(stride*first,stride*(last-first+1))
    }
    place.needsUpdate=normals.needsUpdate=true
  }
  function shape(side:0|1,from:PoseName,to:PoseName,blend:Blend,little?:Little){
    fingerBones(f,side,from,to,blend,bones,little)
    const start=side?f.left:0,end=side?f.vertices:f.left
    for(let i=start;i<end;i++){
      const rx=f.rest[3*i],ry=f.rest[3*i+1],rz=f.rest[3*i+2]
      const ax=f.normal[4*i],ay=f.normal[4*i+1],az=f.normal[4*i+2]
      let x=f.still[3*i],y=f.still[3*i+1],z=f.still[3*i+2],free=1,nx=0,ny=0,nz=0
      for(let k=0;k<4;k++){
        const w=f.weight[4*i+k]/255
        if(!w)continue
        const o=12*f.bone[4*i+k]
        free-=w
        x+=w*(bones[o]*rx+bones[o+1]*ry+bones[o+2]*rz+bones[o+9])
        y+=w*(bones[o+3]*rx+bones[o+4]*ry+bones[o+5]*rz+bones[o+10])
        z+=w*(bones[o+6]*rx+bones[o+7]*ry+bones[o+8]*rz+bones[o+11])
        nx+=w*(bones[o]*ax+bones[o+1]*ay+bones[o+2]*az)
        ny+=w*(bones[o+3]*ax+bones[o+4]*ay+bones[o+5]*az)
        nz+=w*(bones[o+6]*ax+bones[o+7]*ay+bones[o+8]*az)
      }
      free=Math.max(0,free)
      nx+=free*ax;ny+=free*ay;nz+=free*az
      const d=127/Math.max(1e-6,Math.hypot(nx,ny,nz)),q=f.index[i]
      p[3*q]=x;p[3*q+1]=y;p[3*q+2]=z
      n[stride*q]=nx*d;n[stride*q+1]=ny*d;n[stride*q+2]=nz*d
    }
    flush()
  }
  function reset(){
    for(let i=0;i<f.vertices;i++)for(let k=0;k<3;k++){
      p[3*f.index[i]+k]=keep[3*i+k]
      n[stride*f.index[i]+k]=keepNormal[3*i+k]
    }
    flush()
  }
  return {shape,reset}
}
export type Lively=NonNullable<ReturnType<typeof articulate>>
