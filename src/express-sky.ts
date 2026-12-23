import * as T from 'three/webgpu'
import {cloudBanks} from './marine-sky.ts'
import {noise} from './noise.ts'

// Direction shared with the specular streak, in world space.
export const moonRay=new T.Vector3(-205,143,-1230).normalize()
const clamp=(a:number)=>Math.min(1,Math.max(0,a))
function smooth(t:number){const a=clamp(t);return a*a*(3-2*a)}
function texture(data:Uint8Array,w:number,h:number){
  const t=new T.DataTexture(data,w,h)
  t.colorSpace=T.SRGBColorSpace
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}

// Bake the cloud field just once at the start of the scene. The sphere
// extends below the horizon so there is no flat strip during a jump.
export function nightVault(){
  const w=1536,h=384,angle=Math.PI*.5+.075
  const rgba=new Uint8Array(w*h*4),cover=new Uint8Array(w*h)
  const ex=Float32Array.from({length:w},(_,i)=>-Math.cos((i+.5)*Math.PI*2/w))
  const sz=Float32Array.from({length:w},(_,i)=>Math.sin((i+.5)*Math.PI*2/w))
  for(let j=0;j<h;j++){
    const theta=angle*(1-(j+.5)/h),r=Math.sin(theta),y=Math.cos(theta)
    for(let i=0;i<w;i++){
      const {low,high}=cloudBanks(ex[i]*r,Math.max(0,y),sz[i]*r)
      cover[j*w+i]=Math.round(255*(.8*low+.2*high))
    }
  }
  for(let j=0;j<h;j++){
    const theta=angle*(1-(j+.5)/h),r=Math.sin(theta),y=Math.cos(theta)
    const air=Math.exp(-Math.max(0,y)*4.45),dust=Math.exp(-Math.max(0,y)*15)
    for(let i=0;i<w;i++){
      const dot=ex[i]*r*moonRay.x+y*moonRay.y+sz[i]*r*moonRay.z
      const k=j*w+i,c=cover[k]/255
      const next=cover[Math.min(h-1,j+2)*w+(i+2)%w]/255
      const q=Math.max(0,2*(1-dot))
      const aureole=1/(1+q*56),bloom=1/(1+q*470)
      const density=smooth((c-.407)*4.6)*smooth((y+.001)*26)*smooth((q-.00024)*1180)
      const edge=clamp((c-next)*6)*(.3+.7*density)
      const city=dust*(.5+.5*noise(5*ex[i],5*sz[i]))
      const lit=(aureole*55+bloom*90)*(1-.74*density)+edge*(10+57*aureole)
      const bank=air*(1-.62*density)
      const dither=noise(i*1.9,j*2.17)*1.9-1
      const stars=c<.5&&y>.13&&dither>.91&&noise(i,j)>.96?51:0
      const grain=dither+stars+7*density
      rgba[k*4]=Math.min(255,5+bank*40+city*106+lit*.86+grain)
      rgba[k*4+1]=Math.min(255,12+bank*59+city*49+lit*1.03+grain)
      rgba[k*4+2]=Math.min(255,28+bank*83+city*13+lit*1.1+grain)
      rgba[k*4+3]=255
    }
  }
  const map=texture(rgba,w,h)
  map.wrapS=T.RepeatWrapping
  const dome=new T.SphereGeometry(2100,112,48,0,Math.PI*2,0,angle)
  const skyMat=new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,depthWrite:false})
  skyMat.addEventListener('dispose',()=>map.dispose())
  return {dome,skyMat}
}

// A soft terminator, dark basalt plains, an uneven limb and fine relief
// on a separate billboard, preserving detail at narrow fields of view.
export function nightMoon(){
  const n=192,rgba=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)/n*2.1-1.05,y=(j+.5)/n*2.1-1.05
    const z=Math.sqrt(Math.max(0,1-x*x-y*y))
    const u=x*(1.38-.38*z),v=y*(1.38-.38*z)
    const plain=.54*noise(2.5*u+1.7,2.4*v)+.28*noise(5*u,6*v)+.18*noise(17*u,17*v)
    const maria=smooth((plain-.41)*8)*.78+.22*noise(41*x,41*y)
    const daylight=smooth((z+.27*x-.11*y)*1.65)
    const value=(149+daylight*113-78*maria+noise(i,j)*10)
    const k=(j*n+i)*4
    rgba[k]=Math.min(255,value*.97)
    rgba[k+1]=Math.min(255,value*1.016)
    rgba[k+2]=Math.min(255,value*1.061)
    rgba[k+3]=Math.round(255*smooth((1-x*x-y*y)*22))
  }
  const map=texture(rgba,n,n)
  const mat=new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false})
  mat.addEventListener('dispose',()=>map.dispose())
  const moon=new T.Sprite(mat)
  moon.scale.setScalar(55)
  moon.renderOrder=-1
  return moon
}

export function lampBloom(){
  const rgba=new Uint8Array(64*64*4)
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
    const x=(i-31.5)/32,y=(j-31.5)/32,d=Math.hypot(x,y)
    const core=.39*Math.exp(-d*5)+.77*Math.exp(-d*19)
    const flare=.23*Math.exp(-(x*x*4+y*y*370))
    const k=(j*64+i)*4
    rgba[k]=rgba[k+1]=rgba[k+2]=255
    rgba[k+3]=Math.round(255*clamp((core+flare)*clamp(1-d*d)))
  }
  return texture(rgba,64,64)
}

// Night light for steel, wet rubber and skin: the same clouds, the disc of
// the moon and a black sea underneath, prefiltered just once.
export function nightStudio(renderer:T.WebGPURenderer,vault:T.Mesh){
  const studio=new T.Scene(),dome=new T.Mesh(vault.geometry,vault.material)
  dome.scale.setScalar(.01)
  const floor=new T.Mesh(new T.CircleGeometry(30,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x04090e,fog:false}))
  floor.position.y=-.7
  const disc=new T.Mesh(new T.SphereGeometry(.62,20,12),new T.MeshBasicMaterial({color:new T.Color(26,30,36),fog:false}))
  disc.position.copy(moonRay).multiplyScalar(15)
  studio.add(dome,floor,disc)
  const filter=new T.PMREMGenerator(renderer),target=filter.fromScene(studio,.02,.1,100)
  for(const m of [floor,disc]){m.geometry.dispose();m.material.dispose()}
  filter.dispose()
  return {texture:target.texture,dispose:()=>target.dispose()}
}
