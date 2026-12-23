import * as T from 'three/webgpu'
import {attribute,normalMap,texture,vec3} from 'three/tsl'

// Gaspar, modelled and painted offline by scripts/gaspar. Metres, -Z to the
// beak, in the frame of the procedural dolphin that stands in for him.
type Range=[number,number]
type Header={vertices:number,indices:number,body:number,box:[number[],number[]],gape:number,hinge:[number,number],
  arrays:{position:Range,normal:Range,uv:Range,trait:Range,index:Range}}
export type GasparModel={header:Header,geo:T.BufferGeometry,material?:T.Material}

export function parseGaspar(data:ArrayBuffer):GasparModel{
  const view=new DataView(data)
  if(view.getUint32(0,true)!==0x31464c44)throw new Error('Gaspar ilegible')
  const size=view.getUint32(4,true),start=8+size
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,size))) as Header
  const {arrays:a,box:[lo,hi]}=header,cut=([o,n]:Range)=>data.slice(start+o,start+o+n)
  const packed=new Uint16Array(cut(a.position)),p=new Float32Array(packed.length)
  for(let i=0;i<p.length;i++)p[i]=lo[i%3]+(hi[i%3]-lo[i%3])*packed[i]/65535
  const bytes=new Int8Array(cut(a.normal)),n=new Float32Array(p.length)
  for(let i=0;i<n.length;i++)n[i]=bytes[i+Math.floor(i/3)]/127
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('normal',new T.BufferAttribute(n,3))
  geo.setAttribute('uv',new T.BufferAttribute(new Uint16Array(cut(a.uv)),2,true))
  // Share of the neck, share of the lower jaw, metal, and the speaker.
  geo.setAttribute('trait',new T.BufferAttribute(new Uint8Array(cut(a.trait)),4,true))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(cut(a.index)),1))
  return {header,geo}
}

function paint(colour:T.Texture,relief:T.Texture){
  colour.colorSpace=T.SRGBColorSpace
  for(const map of [colour,relief]){
    map.anisotropy=8
    map.needsUpdate=true
  }
  const material=new T.MeshStandardNodeMaterial({map:colour})
  // Red and green carry the tangent-space slope, blue the roughness.
  const packed=texture(relief),slope=packed.rg.mul(2).sub(1)
  const z=slope.dot(slope).oneMinus().max(.04).sqrt()
  material.normalNode=normalMap(vec3(packed.r,packed.g,z.mul(.5).add(.5)))
  material.roughnessNode=packed.b
  material.metalnessNode=attribute('trait','vec4').z
  material.name='Gaspar'
  return material
}

let model:Promise<GasparModel|undefined>|undefined
// One download for every scene. Without it the procedural dolphin remains.
export function gasparModel(){
  return model??=typeof document==='undefined'?Promise.resolve(undefined):load()
}
async function load(){
  const base='./gaspar/gaspar',loader=new T.TextureLoader()
  try{
    const [data,colour,relief]=await Promise.all([
      fetch(base+'.bin').then(r=>{
        if(!r.ok)throw new Error('Gaspar '+r.status)
        return r.arrayBuffer()
      }),
      loader.loadAsync(base+'-color.webp'),loader.loadAsync(base+'-relief.webp')
    ])
    return {...parseGaspar(data),material:paint(colour,relief)}
  }catch{
    model=undefined
    return undefined
  }
}

// Where the neck bends and where it is already part of the shoulders.
export const nape={y:-.13,z:-.47}
const ramp=T.MathUtils.smoothstep

// A posable copy: tail, neck and jaw move over the shared rest shape.
export function gasparRig({header,geo}:GasparModel){
  const rest=geo.getAttribute('position').array as Float32Array,flat=geo.getAttribute('normal').array as Float32Array
  const trait=geo.getAttribute('trait').array as Uint8Array
  const shape=new T.BufferGeometry(),speaker=new T.BufferGeometry()
  const pos=new T.BufferAttribute(rest.slice(),3),normal=new T.BufferAttribute(flat.slice(),3)
  for(const g of [shape,speaker]){
    g.setAttribute('position',pos)
    g.setAttribute('normal',normal)
    g.setAttribute('uv',geo.getAttribute('uv'))
    g.setAttribute('trait',geo.getAttribute('trait'))
    g.setIndex(geo.getIndex())
    g.boundingSphere=new T.Sphere(new T.Vector3(),1.75)
  }
  shape.setDrawRange(0,header.body)
  speaker.setDrawRange(header.body,header.indices-header.body)
  const tail:number[]=[],wave:number[]=[],head:number[]=[]
  for(let i=0;i<header.vertices;i++){
    const z=rest[3*i+2]
    if(trait[4*i+3])continue
    if(z>.024){
      tail.push(i)
      wave.push(ramp(z,.024,1.42))
    }else if(trait[4*i]||trait[4*i+1])head.push(i)
  }
  function flex(phase:number,power=1){
    const a=Math.sin(phase)*.215*power,b=Math.cos(phase)*.255*power
    for(let j=0;j<tail.length;j++){
      const k=3*tail[j],w=wave[j],z=rest[k+2],t=ramp(z,1.14,1.32)
      pos.array[k+1]=rest[k+1]+w*a+b*t*(z-1.21)
      const slope=4.29*Math.sqrt(w)*(1-Math.sqrt(w))*a+t*b
      const x=flat[k],y=flat[k+1],d=flat[k+2]-slope*y,l=Math.hypot(x,y,d)||1
      normal.array[k]=x/l
      normal.array[k+1]=y/l
      normal.array[k+2]=d/l
    }
    pos.needsUpdate=normal.needsUpdate=true
  }
  // Flippers turn about the shoulder. Left is -X and right is +X. The share
  // grows from the root, so the skin there stretches instead of tearing.
  const paddles=[-1,1].map(side=>{
    const list:number[]=[],share:number[]=[],tip=new T.Vector3()
    for(const i of head){
      const x=side*rest[3*i],y=rest[3*i+1],z=rest[3*i+2]
      if(trait[4*i+2]||z<-.76)continue
      const w=ramp(x,.235,.33)*ramp(-y,.09,.13)
      if(!w)continue
      list.push(i)
      share.push(w)
      if(x>Math.abs(tip.x))tip.fromArray(rest,3*i)
    }
    return {list,share,tip,root:new T.Vector3(side*.215,-.135,-.5),aim:undefined as T.Vector3|undefined}
  })
  const [hy,hz]=header.hinge
  let bowed=0,open=1
  // The file has the mouth open. Closing turns the jaw back on its hinge.
  function bend(list:number[]){
    for(const i of list){
      const k=3*i,shut=(1-open)*header.gape*trait[4*i+1]/255,turn=bowed*trait[4*i]/255
      let y=rest[k+1],z=rest[k+2],v=flat[k+1],w=flat[k+2]
      if(shut){
        const c=Math.cos(shut),s=Math.sin(shut),dy=y-hy,dz=z-hz
        y=hy+dy*c-dz*s
        z=hz+dy*s+dz*c
        ;[v,w]=[v*c-w*s,v*s+w*c]
      }
      if(turn){
        const c=Math.cos(turn),s=Math.sin(turn),dy=y-nape.y,dz=z-nape.z
        y=nape.y+dy*c+dz*s
        z=nape.z-dy*s+dz*c
        ;[v,w]=[v*c+w*s,w*c-v*s]
      }
      pos.array[k]=rest[k]
      pos.array[k+1]=y
      pos.array[k+2]=z
      normal.array[k]=flat[k]
      normal.array[k+1]=v
      normal.array[k+2]=w
    }
  }
  const from=new T.Vector3(),to=new T.Vector3(),root=new T.Vector3(),axis=new T.Vector3(),p=new T.Vector3()
  // Shoulder and tip follow the little that the neck gives the flippers.
  const carried=(v:T.Vector3)=>{
    const a=.24*bowed,c=Math.cos(a),s=Math.sin(a),y=v.y-nape.y,z=v.z-nape.z
    return v.set(v.x,nape.y+y*c+z*s,nape.z-y*s+z*c)
  }
  function swing({list,share,tip,root:rooted,aim}:typeof paddles[number]){
    if(!aim)return
    carried(root.copy(rooted))
    carried(from.copy(tip)).sub(root).normalize()
    if(to.copy(aim).sub(root).lengthSq()<1e-6)return
    to.normalize()
    axis.crossVectors(from,to)
    const angle=Math.atan2(axis.length(),from.dot(to))
    if(axis.lengthSq()<1e-10)axis.set(0,1,0).addScaledVector(from,-from.y)
    axis.normalize()
    for(let j=0;j<list.length;j++){
      const k=3*list[j],a=angle*share[j]
      p.fromArray(pos.array,k).sub(root).applyAxisAngle(axis,a).add(root).toArray(pos.array,k)
      p.fromArray(normal.array,k).applyAxisAngle(axis,a).toArray(normal.array,k)
    }
  }
  function gesture(nod:number,mouth:number){
    if(nod===bowed&&mouth===open)return
    bowed=nod
    open=mouth
    bend(head)
    for(const paddle of paddles)swing(paddle)
    pos.needsUpdate=normal.needsUpdate=true
  }
  // Point each flipper at a place in the dolphin's own frame. Without one
  // it goes back to rest. Only the direction counts: the length is fixed.
  function fins(left?:T.Vector3Like,right?:T.Vector3Like){
    for(const [i,aim] of [left,right].entries()){
      const paddle=paddles[i],old=paddle.aim
      if(!aim&&!old||aim&&old&&aim.x===old.x&&aim.y===old.y&&aim.z===old.z)continue
      paddle.aim=aim&&new T.Vector3(aim.x,aim.y,aim.z)
      bend(paddle.list)
      swing(paddle)
      pos.needsUpdate=normal.needsUpdate=true
    }
  }
  return {shape,speaker,flex,gesture,fins}
}
