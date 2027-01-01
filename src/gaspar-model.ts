import {stamped} from './assets.ts'
import * as T from 'three/webgpu'
import {attribute,cos,float,Fn,normalGeometry,normalLocal,normalMap,positionGeometry,sin,smoothstep,step,texture,uniform,vec3} from 'three/tsl'
import {PhotoLoader} from './photo-pack.ts'

// Gaspar, modelled and painted offline by scripts/gaspar. Metres, -Z to the
// beak, in the frame of the procedural dolphin that stands in for him.
type Range=[number,number]
type Header={vertices:number,indices:number,body:number,box:[number[],number[]],gape:number,hinge:[number,number],
  arrays:{position:Range,normal:Range,uv:Range,trait:Range,index:Range}}
export type GasparModel={header:Header,geo:T.BufferGeometry,material?:T.Material,
  swimming?:(pose:Pose)=>T.Material}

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
  geo.setAttribute('feature',new T.BufferAttribute(new Uint8Array(cut(a.trait)),4,true))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(cut(a.index)),1))
  return {header,geo}
}

// How he is bent right now. The graphics card moves the vertices, so a frame
// costs four numbers and no upload, which a phone notices.
export const gasparPose=()=>({sway:uniform(0),fluke:uniform(0),bow:uniform(0),shut:uniform(0)})
type Pose=ReturnType<typeof gasparPose>

function bent({sway,fluke,bow,shut}:Pose,hinge:[number,number]){
  return Fn(()=>{
    const p=positionGeometry.toVar(),n=normalGeometry.toVar(),trait=attribute('feature','vec4')
    // Travelling wave of the tail, with its own angle of attack on the flukes.
    const own=trait.w.oneMinus(),front=step(p.z,.024).toVar(),w=smoothstep(.024,1.42,p.z).mul(own),t=smoothstep(1.14,1.32,p.z).mul(own)
    const slope=w.sqrt().mul(w.sqrt().oneMinus()).mul(4.29).mul(sway).add(t.mul(fluke))
    p.y.addAssign(w.mul(sway).add(t.mul(fluke).mul(p.z.sub(1.21))))
    n.z.subAssign(slope.mul(n.y))
    // The file has the mouth open. Closing turns the jaw back on its hinge,
    // and then the whole head bows about the nape.
    const turn=(angle:ReturnType<typeof float>,y:number,z:number)=>{
      const c=cos(angle).toVar(),s=sin(angle).toVar(),dy=p.y.sub(y).toVar(),dz=p.z.sub(z).toVar(),v=n.y.toVar(),d=n.z.toVar()
      p.y.assign(dy.mul(c).sub(dz.mul(s)).add(y))
      p.z.assign(dy.mul(s).add(dz.mul(c)).add(z))
      n.y.assign(v.mul(c).sub(d.mul(s)))
      n.z.assign(v.mul(s).add(d.mul(c)))
    }
    turn(shut.mul(trait.y).mul(front) as never,...hinge)
    turn(bow.mul(trait.x).mul(front).negate() as never,nape.y,nape.z)
    normalLocal.assign(n.normalize())
    return p
  })()
}

function paint(colour:T.Texture,relief:T.Texture,pose?:Pose,hinge:[number,number]=[0,0]){
  const material=new T.MeshStandardNodeMaterial({map:colour})
  // Red and green carry the tangent-space slope, blue the roughness.
  const packed=texture(relief),slope=packed.rg.mul(2).sub(1)
  const z=slope.dot(slope).oneMinus().max(.04).sqrt()
  if(pose)material.positionNode=bent(pose,hinge)
  material.normalNode=normalMap(vec3(packed.r,packed.g,z.mul(.5).add(.5)))
  material.roughnessNode=packed.b
  material.metalnessNode=attribute('feature','vec4').z
  material.name='Gaspar'
  return material
}

let model:Promise<GasparModel|undefined>|undefined
// One download for every scene. Without it the procedural dolphin remains.
export function gasparModel(){
  return model??=typeof document==='undefined'?Promise.resolve(undefined):load()
}
async function load(){
  const base='./gaspar/gaspar',photos=new PhotoLoader(),slopes=new PhotoLoader({colour:false})
  try{
    const [data,colour,relief]=await Promise.all([
      fetch(stamped(base+'.bin')).then(r=>{
        if(!r.ok)throw new Error('Gaspar '+r.status)
        return r.arrayBuffer()
      }),
      photos.loadAsync(base+'-color.webp'),slopes.loadAsync(base+'-relief.webp')
    ])
    colour.colorSpace=T.SRGBColorSpace
    for(const map of [colour,relief]){
      map.anisotropy=8
      map.needsUpdate=true
    }
    const model=parseGaspar(data)
    return {...model,material:paint(colour,relief),swimming:(pose:Pose)=>paint(colour,relief,pose,model.header.hinge)}
  }catch{
    model=undefined
    return undefined
  }
}

// Where the neck bends and where it is already part of the shoulders.
export const nape={y:-.13,z:-.47}

// A posable Gaspar over the shared rest shape: tail, neck and jaw.
export function gasparRig({header,geo}:GasparModel){
  const shape=new T.BufferGeometry(),speaker=new T.BufferGeometry(),pose=gasparPose()
  for(const g of [shape,speaker]){
    for(const name of ['position','normal','uv','feature'])g.setAttribute(name,geo.getAttribute(name))
    g.setIndex(geo.getIndex())
    g.boundingSphere=new T.Sphere(new T.Vector3(),1.75)
  }
  shape.setDrawRange(0,header.body)
  speaker.setDrawRange(header.body,header.indices-header.body)
  return {shape,speaker,pose,
    flex(phase:number,power=1){
      pose.sway.value=Math.sin(phase)*.215*power
      pose.fluke.value=Math.cos(phase)*.255*power
    },
    gesture(nod:number,mouth:number){
      pose.bow.value=nod
      pose.shut.value=(1-mouth)*header.gape
    }
  }
}
