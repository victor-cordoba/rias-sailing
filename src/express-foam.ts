import * as T from 'three/webgpu'
import {moonRay} from './express-sky.ts'
import {Fn,attribute,cameraPosition,mix,output,positionWorld,reflectVector,
  smoothstep,texture,uniform,vec2,vec3,vec4} from 'three/tsl'

// One tile for the torn edges, the walls of adjacent bubbles and the
// shorter ripples that split a reflected light. Periodic at every scale.
export function foamTile(){
  const n=256,pixels=new Uint8Array(n*n*4)
  let seed=3781
  const field=Float32Array.from({length:n*n},()=>((seed=Math.imul(seed,16807)>>>0)/4294967296))
  function grain(u:number,v:number,period:number){
    const x=u*period,y=v*period,i=Math.floor(x),j=Math.floor(y)
    const left=i&(period-1),right=(i+1)&(period-1),a=(j&(period-1))*n,b=((j+1)&(period-1))*n
    return (field[a+left]*(1-x+i)+field[a+right]*(x-i))*(1-y+j)
      +(field[b+left]*(1-x+i)+field[b+right]*(x-i))*(y-j)
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(j*n+i),u=i/n,v=j/n
    const x=u+.079*grain(u,v,8)+.018*grain(v,u,32)
    const y=v+.057*grain(v,u,8)+.013*grain(u,v,32)
    const a=Math.floor(32*x),b=Math.floor(32*y)
    let first=4,second=4
    for(let r=b-1;r<=b+1;r++)for(let p=a-1;p<=a+1;p++){
      const id=(p&31)+n*(r&31)
      const dx=32*x-p-field[id],dy=32*y-r-field[id+64]
      const d=dx*dx+dy*dy
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    const froth=.51*grain(x,y,16)+.31*grain(x,y,64)+.18*field[k/4]
    pixels[k]=255*froth
    pixels[k+1]=255*(1-T.MathUtils.smoothstep(second-first,.016,.21))
    pixels[k+2]=255*(.65*grain(x,3*y,32)+.35*grain(x,y,128))
    pixels[k+3]=255
  }
  const map=new T.DataTexture(pixels,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Finish the existing water draw. The lunar reflection uses the eye of
// each shot, so a reverse view cannot keep the silver path behind the boat.
export function nightOptics(material:T.MeshPhongNodeMaterial){
  const map=foamTile(),clock=uniform(0)
  material.outputNode=Fn(()=>{
    const masks=attribute('wash','vec3')
    const uv=positionWorld.xz.mul(vec2(.163,.107)).add(vec2(clock.mul(.065),clock.mul(-.093)))
    const grain=texture(map,uv)
    const froth=texture(map,uv.yx.mul(vec2(2.31,-1.64)).add(grain.rb.mul(.092)))
    const view=positionWorld.sub(cameraPosition)
    const near=smoothstep(85,240,view.length()).oneMinus()
    const gleam=reflectVector.dot(vec3(moonRay.x,moonRay.y,moonRay.z)).max(0).pow(117)
    const moon=gleam.mul(grain.b.mul(.85).add(.23)).mul(masks.y).mul(near)
    const warm=grain.b.sub(.48).mul(masks.z).mul(near)
    const water=output.rgb.add(vec3(.40,.59,.84).mul(moon))
      .add(vec3(.93,.55,.22).mul(warm)).max(vec3(0))
    const lace=grain.r.mul(.65).add(froth.b.mul(.53)).add(grain.g.mul(.23)).add(.24)
    const cover=smoothstep(.12,.98,lace.mul(masks.x)).mul(near)
    const air=vec3(.52,.77,.89).mul(grain.g.mul(.18).add(froth.r.mul(.43)).add(grain.r.mul(.47)).add(.21))
    return vec4(mix(water,air,cover),output.a)
  })()
  return {map,clock}
}
