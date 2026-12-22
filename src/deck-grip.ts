import * as T from 'three/webgpu'

// Diamond tread moulded into the gelcoat. Tangent slopes in RG and
// micro-occlusion in B. Linear texels and mipmaps keep the pattern from
// shimmering when a centimetre of deck covers less than a screen pixel.
let mould:T.DataTexture|undefined
export function gripTexture(){
  if(mould)return mould
  const size=128,data=new Uint8Array(size*size*4)
  const top=(x:number,y:number)=>{
    const a=Math.cos((x+y)*Math.PI/4),b=Math.cos((x-y)*Math.PI/4)
    return T.MathUtils.smoothstep(Math.min(a,b),-.95,-.13)
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=(i+j*size)*4
    data[k]=Math.round(128+76*(top(i-1,j)-top(i+1,j)))
    data[k+1]=Math.round(128+76*(top(i,j-1)-top(i,j+1)))
    data[k+2]=Math.round(77+171*top(i,j))
    data[k+3]=255
  }
  mould=new T.DataTexture(data,size,size)
  mould.wrapS=mould.wrapT=T.RepeatWrapping
  mould.magFilter=T.LinearFilter
  mould.minFilter=T.LinearMipmapLinearFilter
  mould.generateMipmaps=true
  mould.anisotropy=4
  mould.needsUpdate=true
  return mould
}
