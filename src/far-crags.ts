import * as T from 'three/webgpu'
import {fwidth,materialColor,max,mix,normalLocal,positionLocal,positionView,smoothstep,texture,vec2,vec3} from 'three/tsl'
import {landCover,landTile} from './land-cover.ts'
import {graniteColour} from './martino-land.ts'
import {stamped} from './assets.ts'
import {geodata} from './world.ts'
import type {Grid} from './height-field.ts'

// Bare rock from relief of 2 m (scripts/mapas/creus_norte.py) in squares of
// 256 m: whole near by, one sample in two or four far off. Every square hangs
// a skirt, so that neighbours of different detail leave no gap. Collisions
// read the same samples.
const side=128

function rock(map:T.Texture,built:boolean,beach:boolean,datum:ReturnType<typeof import('three/tsl')['uniform']>){
  const m=new T.MeshStandardNodeMaterial({map,roughness:1}),q=positionLocal
  const photo=materialColor.rgb,cover=landCover(photo),light=photo.dot(vec3(.3,.6,.1))
  const broad=texture(landTile('roca'),q.xz.div(61)).b,fine=texture(landTile('roca'),q.xz.div(13)).b
  const rise=normalLocal.y.oneMinus(),distance=positionView.length()
  const green=smoothstep(-.004,.022,photo.g.sub(max(photo.r,photo.b)))
  // The same tone as the hills around (far-land.ts), with a little more
  // contrast between the dark schist and the pale veins of pegmatite.
  const tone=mix(vec3(light),photo,.84).mul(vec3(.98,1.0,.94)).max(.004).mul(mix(.60,1.02,smoothstep(.16,.52,light)))
  // Cracks from a scan of real rock, only where a pixel can show them.
  const scan=graniteColour(false).colour.dot(vec3(.33)).mul(4.6).clamp(.35,1.9)
  const close=smoothstep(1100,160,distance).mul(green.mul(.55).oneMinus())
  // Right under the cliff the photograph is a blur: foliated schist, in two
  // upright projections leaning with the strata, takes over.
  const side=smoothstep(.35,.65,normalLocal.x.abs().div(normalLocal.x.abs().add(normalLocal.z.abs()).add(.001)))
  const leaf=(size:number)=>mix(texture(landTile('roca'),vec2(q.x.add(q.y.mul(.7)),q.y.mul(1.9)).div(size)),texture(landTile('roca'),vec2(q.z.sub(q.y.mul(.7)),q.y.mul(1.9)).div(size)),side).b
  const beds=smoothstep(.22,.74,leaf(9)).mul(.95).add(.5).mul(smoothstep(.2,.75,leaf(2.7)).mul(.85).add(.55))
  const under=smoothstep(330,60,distance).mul(smoothstep(.05,.22,rise))
  const joints=fine.mul(.9).add(.55).mul(broad.mul(.5).add(.75))
  const sharp=smoothstep(.5,2.2,fwidth(q.x).add(fwidth(q.z))).oneMinus()
  const stone=tone.mul(mix(1,scan,close.mul(.62))).mul(mix(1,joints,sharp.mul(.6))).mul(mix(1,beds,under.mul(.85)))
  // Faces are seen from the boat, not from the plane: warmer and darker.
  const face=mix(vec3(1),vec3(.80,.755,.70),smoothstep(.12,.45,rise).mul(green.oneMinus()))
  // Quays and streets of a harbour keep their flat photograph.
  if(built){
    m.colorNode=tone.mul(mix(1,fine.mul(.3).add(.85),sharp))
    return m
  }
  const edge=broad.sub(.5).mul(.9)
  const splash=smoothstep(.5,2.6,q.y.sub(datum).add(edge)).oneMinus()
  const damp=smoothstep(.05,.7,q.y.sub(datum).add(edge.mul(.4))).oneMinus()
  m.colorNode=stone.mul(face).mul(mix(vec3(1),vec3(.66,.63,.58),splash)).mul(mix(vec3(1),vec3(.48,.46,.38),damp))
  if(beach){
    // Shingle of schist and quartz: grey and tan, wet only where the swell
    // reaches. Gentle and low; the ledges around it stay rock.
    const strand=smoothstep(.016,.05,rise).oneMinus().mul(smoothstep(3.2,5,q.y).oneMinus()).mul(smoothstep(.16,.30,light))
    const stones=mix(1,fine.mul(.8).add(.6),sharp).mul(broad.mul(.35).add(.82))
    const pebble=mix(vec3(.335,.285,.225),photo,.25).mul(stones).mul(mix(vec3(1),vec3(.5,.47,.43),damp))
    m.colorNode=mix(m.colorNode as typeof pebble,pebble,strand)
  }
  m.normalNode=cover.normal
  m.roughnessNode=damp.mul(.55).oneMinus()
  return m
}

export function cragMeshes(scene:T.Scene,g:Grid,{name,built=false,beach=false}:{name:string,built?:boolean,beach?:boolean},datum:Parameters<typeof rock>[3],loader:T.TextureLoader){
  type Square={x:number,z:number,geometry:T.BufferGeometry,width:number,rows:number,meshes:Map<number,T.Mesh>,shown:number}
  const squares:Square[]=[],{surface:y,width:W,rows:R,x0,z0}=g
  // Until its photograph arrives, the rock takes the colour of the schist.
  const plain=new T.DataTexture(new Uint8Array([118,101,84,255]),1,1)
  plain.colorSpace=T.SRGBColorSpace
  plain.needsUpdate=true
  let material:T.Material=rock(plain,built,beach,datum),asked=false
  for(let b=0;b<R-1;b+=side)for(let a=0;a<W-1;a+=side){
    const w=Math.min(side,W-1-a)+1,h=Math.min(side,R-1-b)+1,n=w*h
    let dry=false
    for(let j=0;j<h&&!dry;j++)for(let i=0;i<w;i++)if(y[(b+j)*W+a+i]>0){dry=true;break}
    if(!dry)continue
    // The ring of the skirt follows the grid: north, south, west, east.
    const rim:number[]=[]
    for(let i=0;i<w;i++)rim.push(i)
    for(let i=0;i<w;i++)rim.push((h-1)*w+i)
    for(let j=0;j<h;j++)rim.push(j*w)
    for(let j=0;j<h;j++)rim.push(j*w+w-1)
    const count=n+rim.length,pos=new Float32Array(3*count),nor=new Float32Array(3*count),uv=new Float32Array(2*count)
    for(let k=0;k<count;k++){
      const s=k<n?k:rim[k-n],i=a+s%w,j=b+Math.floor(s/w),c=j*W+i
      const e=Math.min(W-1,i+1),o=Math.max(0,i-1),u=Math.max(0,j-1),d=Math.min(R-1,j+1)
      const dx=(y[j*W+e]-y[j*W+o])/(2*(e-o)),dz=(y[d*W+i]-y[u*W+i])/(2*(d-u)),l=Math.hypot(dx,1,dz)
      pos.set([x0+2*i,y[c]-(k<n?0:5),z0+2*j],3*k)
      nor.set([-dx/l,1/l,-dz/l],3*k)
      uv.set([i/(W-1),1-j/(R-1)],2*k)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(pos,3))
    geometry.setAttribute('normal',new T.BufferAttribute(nor,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    squares.push({x:x0+2*a+w-1,z:z0+2*b+h-1,geometry,width:w,rows:h,meshes:new Map(),shown:0})
  }
  function indices({geometry,width:w,rows:h}:Square,d:number){
    const p=geometry.getAttribute('position'),n=w*h,list:number[]=[]
    const tri=(a:number,b:number,c:number)=>{if(p.getY(a)>0||p.getY(b)>0||p.getY(c)>0)list.push(a,b,c)}
    for(let j=0;j<h-1;j+=d)for(let i=0;i<w-1;i+=d){
      const a=j*w+i,b=a+d,c=a+d*w,e=c+d
      tri(a,c,b);tri(b,c,e)
    }
    const hem=(from:number,start:number,stride:number,length:number,flip:boolean)=>{
      for(let i=0;i<length-1;i+=d){
        const a=start+i*stride,b=a+d*stride,c=from+i,e=c+d
        if(flip){tri(a,b,c);tri(b,e,c)}else{tri(a,c,b);tri(b,c,e)}
      }
    }
    hem(n,0,1,w,true);hem(n+w,(h-1)*w,1,w,false);hem(n+2*w,0,w,h,false);hem(n+2*w+h,w-1,w,h,true)
    return new T.Uint16BufferAttribute(list,1)
  }
  function show(s:Square,d:number){
    if(s.shown===d)return
    if(d&&!s.meshes.has(d)){
      const geometry=new T.BufferGeometry()
      for(const [key,attribute] of Object.entries(s.geometry.attributes))geometry.setAttribute(key,attribute)
      geometry.setIndex(indices(s,d))
      const mesh=new T.Mesh(geometry,material)
      mesh.name='Roca '+name+' · '+2*d+' m'
      mesh.receiveShadow=true
      scene.add(mesh)
      s.meshes.set(d,mesh)
    }
    for(const [key,mesh] of s.meshes)mesh.visible=key===d
    s.shown=d
  }
  const cx=(g.x0+g.east)/2,cz=(g.z0+g.south)/2
  return (x:number,z:number)=>{
    const away=Math.hypot(cx-x,cz-z)
    if(!asked&&away<4200){
      asked=true
      void loader.loadAsync(stamped(geodata+name+'.webp')).then(map=>{
        map.colorSpace=T.SRGBColorSpace
        map.anisotropy=8
        material=rock(map,built,beach,datum)
        for(const s of squares)for(const mesh of s.meshes.values())mesh.material=material
      },()=>console.warn('Sin foto de la roca en '+name))
    }
    for(const s of squares){
      const d=Math.hypot(s.x-x,s.z-z)
      show(s,away>9500?0:d<520?1:d<1500?2:4)
    }
  }
}
