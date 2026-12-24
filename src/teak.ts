import {cockpit} from './j80-cockpit.ts'
import * as T from 'three/webgpu'

// Photographed stock, cut and rebated offline (scripts/blender/sole.mjs).
// Start these alongside the terrain, before attaching the first material.
// A missing texture should leave a matte brown deck, not a black sampler.
let sole:Promise<void>|undefined
let timber:T.MeshStandardMaterial|undefined
export function prepareSole(){
  if(sole)return sole
  if(!teakSole)return sole=Promise.resolve()
  const loader=new T.TextureLoader()
  async function read(channel:string,fallback:string){
    try{
      const map=await loader.loadAsync('./j80/sole-'+channel+'.webp')
      map.anisotropy=4
      return map
    }catch{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=2
      const c=canvas.getContext('2d')!
      c.fillStyle=fallback
      c.fillRect(0,0,2,2)
      return new T.CanvasTexture(canvas)
    }
  }
  sole=Promise.all([read('color','#977257'),read('rough','#a0a0a0'),read('normal','#8080ff')])
    .then(([map,roughnessMap,normalMap])=>{
      map.colorSpace=T.SRGBColorSpace
      timber=new T.MeshStandardMaterial({map,roughness:1,roughnessMap,normalMap})
    })
  return sole
}

export const teakSole=false
// 8 mm diamonds, 250 to the metre across and along.
function tread(){
  const size=32,data=new Uint8Array(size*size*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    // One stud on each corner and one in the middle of the tile.
    const u=i/size,v=j/size,k=4*(j*size+i)
    const d=Math.min(Math.hypot(u-.5,v-.5),Math.hypot(Math.min(u,1-u),Math.min(v,1-v)))
    data[k]=data[k+1]=data[k+2]=Math.round(255*T.MathUtils.smoothstep(.34-d,0,.2))
    data[k+3]=255
  }
  const bumpMap=new T.DataTexture(data,size,size)
  bumpMap.wrapS=bumpMap.wrapT=T.RepeatWrapping
  bumpMap.magFilter=T.LinearFilter
  bumpMap.minFilter=T.LinearMipmapLinearFilter
  bumpMap.generateMipmaps=true
  bumpMap.repeat.set(1.204/.016,(cockpit.aft-cockpit.front-.08)/.016)
  bumpMap.anisotropy=4
  bumpMap.needsUpdate=true
  return new T.MeshStandardMaterial({color:0xc3cbc9,roughness:.78,metalness:0,bumpMap,bumpScale:.6})
}

export function cockpitSole(boat:T.Group,tiller:T.Group){
  // The class boats have a moulded sole: pale grey gelcoat with a raised
  // diamond tread, as on the Baiona fleet. The teak stays as an option.
  const wood=new T.Mesh(new T.PlaneGeometry(1.204,cockpit.aft-cockpit.front-.08),
    teakSole?timber?.clone()??new T.MeshStandardMaterial({color:0x977257,roughness:.64}):tread())
  wood.name=teakSole?'Bañera · catorce tablas':'Bañera · antideslizante'
  wood.rotation.x=-Math.PI/2
  wood.position.set(0,cockpit.sole,(cockpit.front+cockpit.aft)/2)
  boat.add(wood)

  // Soft contact beneath the tiller follows its real pivot. This is
  // local ambient darkening, independent of sunlight and wind direction.
  const shade=document.createElement('canvas')
  shade.width=64;shade.height=128
  const ctx=shade.getContext('2d')!
  const falloff=ctx.createLinearGradient(0,0,64,0)
  for(const [t,a] of [[0,0],[.25,.19],[.5,.43],[.75,.19],[1,0]])
    falloff.addColorStop(t,'rgba(27,16,11,'+a+')')
  ctx.fillStyle=falloff;ctx.fillRect(0,0,64,128)
  ctx.globalCompositeOperation='destination-in'
  const tail=ctx.createLinearGradient(0,0,0,128)
  tail.addColorStop(0,'transparent');tail.addColorStop(.16,'#ffffff77')
  tail.addColorStop(.85,'#fff');tail.addColorStop(1,'transparent')
  ctx.fillStyle=tail;ctx.fillRect(0,0,64,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(.22,1.02),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  // The tiller now lies over the aft deck, not over the sole.
  shadow.position.set(0,.664-tiller.position.y,-.64)
  tiller.add(shadow)
}

// Quarter-sawn teak, a 384 mm × 2.56 m field. R stores reflectance,
// G a shallow cross-grain slope, B the more open pores. UVs vary per cut.
let grain:T.DataTexture|undefined
export function grainTexture(){
  if(grain)return grain
  const w=256,h=512,values=new Float32Array(w*h),data=new Uint8Array(w*h*4)
  let seed=165
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  // All intervals tile at the edges, including the slow bend of the fibres.
  const lattice=Float32Array.from({length:w*64},()=>random()-.5)
  const smooth=(x:number)=>x*x*(3-2*x)
  function field(u:number,v:number,cols:number,rows:number){
    const x=u*cols,y=v*rows,a=Math.floor(x),b=Math.floor(y)
    const left=a&(cols-1),right=(a+1)&(cols-1),t=smooth(x-a)
    const low=w*(b&(rows-1)),high=w*((b+1)&(rows-1)),s=smooth(y-b)
    const m=lattice[low+left]*(1-t)+lattice[low+right]*t
    const n=lattice[high+left]*(1-t)+lattice[high+right]*t
    return m+(n-m)*s
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w,z=j/h,k=j*w+i
    const u=x+.028*field(x,z,8,4)+.005*field(x,z,32,8)
    const bands=field(u,z,32,4),fibre=field(u,z,128,16)
    const pore=T.MathUtils.smoothstep(field(u,z,256,64),.21,.46)
    values[k]=.5+.25*bands+.34*fibre-.2*pore+.052*(random()-.5)
    data[4*k+2]=Math.round(pore*255)
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i
    const slope=values[j*w+(i+w-1)%w]-values[j*w+(i+1)%w]
    data[4*k]=Math.round(T.MathUtils.clamp(values[k],0,1)*255)
    data[4*k+1]=Math.round(128+120*slope)
    data[4*k+3]=255
  }
  grain=new T.DataTexture(data,w,h)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.magFilter=T.LinearFilter
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.generateMipmaps=true
  grain.anisotropy=4
  grain.needsUpdate=true
  return grain
}
