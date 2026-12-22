import * as T from 'three/webgpu'
import {positionLocal,texture,vec2} from 'three/tsl'
import {coruxoPlots} from './coruxo.ts'

type Height=(x:number,z:number)=>number
export const shadeBounds={west:-6144,north:4096,step:4,width:1024}

// Soft grounding under eaves, foliage and boulders. Independent of the
// photo arrival and the camera. One shared R8 image for the two tiles.
// This represents short-range occlusion, not a baked solar direction.
export function groundShade(height:Height){
  const {homes,trees,stones}=coruxoPlots(height)
  const {west,north,step,width}=shadeBounds
  const rows=new Uint8Array(width*width).fill(255)
  function contact(x:number,z:number,w:number,d:number,a:number,amount:number,flat=false){
    const ca=Math.cos(a),sa=Math.sin(a)
    const u=(x-west)/step-.5,v=(z-north)/step-.5
    const r=Math.ceil((Math.max(w,d)+6.4)/step)
    for(let j=Math.max(0,Math.floor(v-r));j<=Math.min(width-1,v+r);j++){
      for(let i=Math.max(0,Math.floor(u-r));i<=Math.min(width-1,u+r);i++){
        const dx=(i-u)*step,dz=(j-v)*step
        const s=Math.abs(dx*ca-dz*sa),t=Math.abs(dx*sa+dz*ca)
        const f=flat?Math.hypot(Math.max(0,s-w*.5),Math.max(0,t-d*.5))/5:
          Math.hypot(s/(w*.67+2.82),t/(d*.67+2.82))
        if(f>=1)continue
        const k=j*width+i,shadow=(1-f*f*(3-2*f))*amount
        rows[k]=Math.min(rows[k],Math.round(255*(1-shadow)))
      }
    }
  }
  for(const p of homes)contact(p.x,p.z,p.w,p.d,p.a,.59,true)
  for(const p of trees)contact(p.x,p.z,p.w,p.w,0,.51)
  for(const p of stones)contact(p.x,p.z,p.w,p.d,p.a,.44)
  return rows
}

export function groundContact(height:Height){
  const {west,north,step,width}=shadeBounds
  const field=new T.DataTexture(groundShade(height),width,width,T.RedFormat)
  field.generateMipmaps=true
  field.minFilter=T.LinearMipMapLinearFilter
  field.magFilter=T.LinearFilter
  field.needsUpdate=true
  const st=vec2(positionLocal.x.sub(west),positionLocal.z.sub(north)).div(width*step)
  return texture(field,st).r
}
