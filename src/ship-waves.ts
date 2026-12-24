import * as T from 'three/webgpu'
import type {Flow} from './shader-node.ts'
import {If,float,positionLocal,smoothstep,texture,uniform,vec2} from 'three/tsl'

// The V of waves that every hull drags behind it. Kelvin's pattern has one
// shape for all ships: only its size changes, with the square of the speed.
// It is solved once, as a sum of plane waves that stand still for the ship,
// and laid behind each boat. Lengths of the map are in units of v²/g.
const g=9.81
const span={back:72,side:27},size={back:256,side:96}
export type Ship={x:number,z:number,dx:number,dz:number,speed:number,length:number,bend:number}

export function kelvin(){
  const {back:w,side:h}=size,rows=180,limit=1.24
  const height=new Float32Array(w*h),along=new Float32Array(w*h),across=new Float32Array(w*h)
  const cu=new Float32Array(w),su=new Float32Array(w)
  for(let r=0;r<rows;r++){
    // Steep angles make the short diverging waves, the hull blurs them.
    const theta=limit*(r+.5)/rows,k=1/Math.cos(theta)**2,a=k*Math.cos(theta),b=k*Math.sin(theta)
    const power=k**1.5*Math.exp(-.5*(.62*k)**2)*limit/rows
    for(let i=0;i<w;i++){
      const u=i/(w-1)*span.back
      cu[i]=Math.cos(a*u);su[i]=Math.sin(a*u)
    }
    for(let j=0;j<h;j++){
      const v=j/(h-1)*span.side,cv=power*Math.cos(b*v),sv=power*Math.sin(b*v)
      for(let i=0;i<w;i++){
        const n=i+j*w
        height[n]+=su[i]*cv;along[n]+=a*cu[i]*cv;across[n]-=b*su[i]*sv
      }
    }
  }
  let top=0
  for(let i=20;i<60;i++)for(let j=0;j<h;j++)top=Math.max(top,Math.abs(height[i+j*w]))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const n=i+j*w,u=i/(w-1),v=j/(h-1),ease=(q:number)=>q<=0?0:q>=1?1:q*q*(3-2*q)
    const fade=ease(u*22)*ease((1-u)*2.4)*ease((1-v)*9)*(1-.55*u)/top
    height[n]*=fade;along[n]*=fade;across[n]*=fade
  }
  return {height,along,across}
}

let solved:ReturnType<typeof kelvin>|undefined
const pattern=()=>solved??=kelvin()

// Metres of the first crests, and waves per metre. Slow hulls barely mark
// the water. The height is chosen by eye from regatta footage.
export function wakeSize({speed,length}:{speed:number,length:number}){
  const v=Math.max(0,speed),f=Math.min(1,Math.max(0,(v/Math.sqrt(g*length)-.13)/.27))
  return {height:.0135*length*f*f*(3-2*f),k:g/Math.max(1.2,v)**2}
}
// The boat has turned: its waves stay along the track it followed.
const turned=(bend:number,b:number)=>1-T.MathUtils.smoothstep(Math.abs(bend)*b,.5,1.15)

export function shipHeight(s:Ship,x:number,z:number){
  const px=x-s.x-.35*s.length*s.dx,pz=z-s.z-.35*s.length*s.dz,b=-(px*s.dx+pz*s.dz)
  if(b<=0)return 0
  const {height,k}=wakeSize(s)
  if(!height)return 0
  const a=Math.abs(-px*s.dz+pz*s.dx-.5*s.bend*b*b)
  const u=b*k/span.back*(size.back-1),v=a*k/span.side*(size.side-1),i=Math.floor(u),j=Math.floor(v)
  if(i>=size.back-1||j>=size.side-1)return 0
  const p=pattern().height,n=i+j*size.back,f=u-i,q=v-j
  return height*turned(s.bend,b)*((1-q)*((1-f)*p[n]+f*p[n+1])+q*((1-f)*p[n+size.back]+f*p[n+size.back+1]))
}

function chart(){
  const {height,along,across}=pattern(),n=height.length,data=new Uint8Array(n*4)
  const pack=(v:number)=>Math.round(255*Math.min(1,Math.max(0,.5+v/4)))
  for(let i=0;i<n;i++){
    data[4*i]=pack(along[i]);data[4*i+1]=pack(across[i]);data[4*i+2]=pack(height[i]);data[4*i+3]=255
  }
  const map=new T.DataTexture(data,size.back,size.side)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export const mostShips=4
export function shipWaves(){
  const place=Array.from({length:mostShips},()=>uniform(new T.Vector4()))
  const shape=Array.from({length:mostShips},()=>uniform(new T.Vector4()))
  const map=chart()
  let ships:Ship[]=[]
  // To be used inside Fn(): adds the slope of every wake to a variable.
  function add(slope:Flow,smear:Flow,count=mostShips){
    for(let i=0;i<count;i++){
      const at=place[i],{x:k,y:height,z:bend,w:reach}=shape[i] as unknown as Record<string,Flow>
      const d=vec2(at.z,at.w),n=vec2(at.w.negate(),at.z),p=vec2(positionLocal.xz).sub(at.xy)
      const b=p.dot(d).negate().toVar(),a=p.dot(n).sub(bend.mul(b).mul(b).mul(.5)).toVar()
      If(b.greaterThan(0).and(b.lessThan(reach)).and(a.abs().lessThan(reach.mul(span.side/span.back))),()=>{
        const uv=vec2(b.div(reach),a.abs().div(reach.mul(span.side/span.back)))
        const read=texture(map,uv).level(smear.mul(k).mul(size.back/span.back).max(1).log2()).xy.sub(128/255).mul(4)
        const fade=smoothstep(.5,1.15,bend.abs().mul(b)).oneMinus()
        const side=read.y.mul(a.sign())
        slope.addAssign(d.mul(side.mul(bend).mul(b).sub(read.x)).add(n.mul(side)).mul(height).mul(k).mul(fade))
      })
    }
  }
  // The first ship is the player. The rest, by how much they stand out.
  function update(all:Ship[],cx:number,cz:number){
    const [own,...rest]=all
    const strength=(s:Ship)=>wakeSize(s).height/(30+Math.hypot(s.x-cx,s.z-cz))
    ships=own?[own,...rest.filter(s=>wakeSize(s).height>0).sort((a,b)=>strength(b)-strength(a)).slice(0,mostShips-1)]:[]
    for(let i=0;i<mostShips;i++){
      const s=ships[i]
      if(!s){shape[i].value.set(1,0,0,0);continue}
      const {height,k}=wakeSize(s)
      place[i].value.set(s.x+.35*s.length*s.dx-cx,s.z+.35*s.length*s.dz-cz,s.dx,s.dz)
      shape[i].value.set(k,height,s.bend,height?span.back/k:0)
    }
  }
  // Without its own wake for a hull that asks what it floats on.
  function height(x:number,z:number,but?:Ship){
    let y=0
    for(const s of ships)if(s!==but)y+=shipHeight(s,x,z)
    return y
  }
  return {add,update,height,get ships(){return ships}}
}
