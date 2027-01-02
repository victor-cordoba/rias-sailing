import * as T from 'three/webgpu'
import {attribute,fwidth,materialColor,max,mix,normalLocal,positionLocal,smoothstep,texture,vec3} from 'three/tsl'
import {landTile} from './land-cover.ts'
import {bentNormal,rockFace} from './rock-face.ts'
import {stamped} from './assets.ts'
import {release,slim} from './slim.ts'
import {far,geodata} from './world.ts'
import {harbourFloor,pavedAt} from './harbour-floor.ts'
import type {Grid} from './height-field.ts'

// Bare rock from relief of 2 m (scripts/mapas/creus_norte.py) in squares of
// 256 m: whole near by, one sample in two or four far off. Every square hangs
// a skirt, so that neighbours of different detail leave no gap. Collisions
// read the same samples.
const side=128

function rock(map:T.Texture,built:boolean,beach:boolean,hill:boolean,datum:ReturnType<typeof import('three/tsl')['uniform']>,paved=false){
  const m=new T.MeshStandardNodeMaterial({map,roughness:1}),q=positionLocal
  const photo=materialColor.rgb,light=photo.dot(vec3(.3,.6,.1))
  const rise=normalLocal.y.oneMinus()
  const green=smoothstep(-.004,.022,photo.g.sub(max(photo.r,photo.b)))
  // The same tone as the hills around (far-land.ts), with a little more
  // contrast between the dark schist and the pale veins of pegmatite.
  const tone=mix(vec3(light),photo,.84).mul(vec3(.98,1.0,.94)).max(.004).mul(mix(.60,1.02,smoothstep(.16,.52,light)))
  // Quays and streets of a harbour keep their flat photograph.
  if(built){
    const fine=texture(landTile('roca'),q.xz.div(13)).b,sharp=smoothstep(.5,2.2,fwidth(q.x).add(fwidth(q.z))).oneMinus()
    const plain=tone.mul(mix(1,fine.mul(.3).add(.85),sharp))
    m.colorNode=paved?harbourFloor(plain,light,green,rise,sharp,attribute('paved','float')):plain
    return m
  }
  // Foliated schist, photographed: thin beds that dip with the cape.
  const {tint,bend,mass,blotch}=rockFace('esquisto',{broad:23,fine:5.2,dip:.62})
  const bare=green.mul(.7).oneMinus()
  // From above the photograph sees heath and light; the faces seen from the
  // boat are blackish brown, rusty in patches and pale along the veins.
  const face=smoothstep(.05,.34,rise).mul(bare)
  const schist=mix(vec3(.058,.053,.050),vec3(.128,.110,.092),smoothstep(.34,.62,mass))
  const rust=smoothstep(.60,.78,blotch.add(mass.sub(.5).mul(.5)))
  const vein=smoothstep(.42,.64,light)
  const wall=mix(mix(schist,vec3(.33,.185,.085),rust.mul(.52)),vec3(.37,.31,.235),vein.mul(.6))
  // At its foot the photograph is a violet smear of surf.
  const low=smoothstep(11,4,q.y).mul(smoothstep(.015,.08,rise))
  // A hillside of heath goes on beyond the square: up there, its earth is
  // the one of the land around and not the schist of the cliff.
  const cliff=hill?mix(wall,mix(tone,mix(vec3(.19,.17,.118),vec3(.26,.19,.115),rust),.62),smoothstep(12,30,q.y).mul(smoothstep(.34,.20,rise))):wall
  const stone=mix(tone,cliff,face.mul(.82).max(low)).mul(mix(vec3(1),tint,bare))
  const edge=blotch.sub(.5).mul(.9)
  const splash=smoothstep(.5,2.6,q.y.sub(datum).add(edge)).oneMinus()
  const damp=smoothstep(.05,.7,q.y.sub(datum).add(edge.mul(.4))).oneMinus()
  m.colorNode=stone.mul(mix(vec3(1),vec3(.70,.67,.62),splash)).mul(mix(vec3(1),vec3(.48,.46,.38),damp))
  if(beach){
    const broad=texture(landTile('roca'),q.xz.div(61)).b,fine=texture(landTile('roca'),q.xz.div(13)).b
    const sharp=smoothstep(.5,2.2,fwidth(q.x).add(fwidth(q.z))).oneMinus()
    // Shingle of schist and quartz: grey and tan, wet only where the swell
    // reaches. Gentle and low; the ledges around it stay rock.
    const strand=smoothstep(.016,.05,rise).oneMinus().mul(smoothstep(3.2,5,q.y).oneMinus()).mul(smoothstep(.16,.30,light))
    const stones=mix(1,fine.mul(.8).add(.6),sharp).mul(broad.mul(.35).add(.82))
    const pebble=mix(vec3(.335,.285,.225),photo,.25).mul(stones).mul(mix(vec3(1),vec3(.5,.47,.43),damp))
    m.colorNode=mix(m.colorNode as typeof pebble,pebble,strand)
  }
  m.normalNode=bentNormal(bend.mul(bare))
  m.roughnessNode=damp.mul(.55).oneMinus()
  return m
}

export function cragMeshes(scene:T.Scene,g:Grid,{name,built=false,beach=false,hill=false}:{name:string,built?:boolean,beach?:boolean,hill?:boolean},datum:Parameters<typeof rock>[4],loader:T.TextureLoader){
  type Square={a:number,b:number,x:number,z:number,width:number,rows:number,meshes:Map<number,T.Mesh>,shown:number}
  const squares:Square[]=[],{surface:y,width:W,rows:R,x0,z0}=g
  // Until its photograph arrives, the rock takes the colour of the schist.
  const plain=new T.DataTexture(new Uint8Array([118,101,84,255]),1,1)
  plain.colorSpace=T.SRGBColorSpace
  plain.needsUpdate=true
  const paving=built&&far?.water!==undefined?pavedAt(g,far.id):undefined
  let material:T.Material=rock(plain,built,beach,hill,datum,!!paving),asked=false
  for(let b=0;b<R-1;b+=side)for(let a=0;a<W-1;a+=side){
    const w=Math.min(side,W-1-a)+1,h=Math.min(side,R-1-b)+1
    let dry=false
    for(let j=0;j<h&&!dry;j++)for(let i=0;i<w;i++)if(y[(b+j)*W+a+i]>0){dry=true;break}
    if(!dry)continue
    squares.push({a,b,x:x0+2*a+w-1,z:z0+2*b+h-1,width:w,rows:h,meshes:new Map(),shown:0})
  }
  /** Every sample of a square and its skirt. Only while a level is made. */
  function vertices({a,b,width:w,rows:h}:Square){
    const n=w*h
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
    if(paving){
      const floor=new Float32Array(count)
      for(let k=0;k<count;k++){const s=k<n?k:rim[k-n];floor[k]=paving[(b+Math.floor(s/w))*W+a+s%w]/255}
      geometry.setAttribute('paved',new T.BufferAttribute(floor,1))
    }
    geometry.setAttribute('position',new T.BufferAttribute(pos,3))
    geometry.setAttribute('normal',new T.BufferAttribute(nor,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    return geometry
  }
  function indices({width:w,rows:h}:Square,geometry:T.BufferGeometry,d:number){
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
    return list
  }
  function show(s:Square,d:number){
    if(s.shown===d)return
    if(d&&!s.meshes.has(d)){
      const all=vertices(s),geometry=slim(all,indices(s,all,d))
      const mesh=new T.Mesh(geometry,material)
      mesh.name='Roca '+name+' · '+2*d+' m'
      mesh.receiveShadow=true
      scene.add(mesh)
      s.meshes.set(d,mesh)
    }
    for(const [key,mesh] of s.meshes)mesh.visible=key===d&&mesh.geometry.index!.count>0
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
        material=rock(map,built,beach,hill,datum,!!paving)
        for(const s of squares)for(const mesh of s.meshes.values())mesh.material=material
      },()=>console.warn('Sin foto de la roca en '+name))
    }
    for(const s of squares){
      const d=Math.hypot(s.x-x,s.z-z)
      show(s,away>9500?0:d<520?1:d<1500?2:4)
      if(s.meshes.size)release(scene,s.meshes,level=>away>10500||level===1&&d>1900)
    }
  }
}
