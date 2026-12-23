import * as T from 'three/webgpu'

// In place radix 2 transform of interleaved complex numbers.
function transform(re:Float32Array,im:Float32Array,from:number,step:number,n:number){
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1
    for(;j&bit;bit>>=1)j^=bit
    j^=bit
    if(i<j){
      const a=from+i*step,b=from+j*step
      let t=re[a];re[a]=re[b];re[b]=t
      t=im[a];im[a]=im[b];im[b]=t
    }
  }
  for(let len=2;len<=n;len*=2)for(let k=0;k<len/2;k++){
    const c=Math.cos(2*Math.PI*k/len),s=Math.sin(2*Math.PI*k/len)
    for(let i=k;i<n;i+=len){
      const a=from+i*step,b=a+len/2*step
      const x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c
      re[b]=re[a]-x;im[b]=im[a]-y
      re[a]+=x;im[a]+=y
    }
  }
}

// One periodic patch of a wind sea with equal steepness in every octave,
// from a third of the tile to three texels. RG: slope over 3.4 times its
// deviation. B: squared slope, so that a filtered texel still knows how
// rough it is. A: envelope of the gusts.
export const spread=3.4,squares=16
export function rippleField(size=256){
  const count=size*size,re=new Float32Array(count),im=new Float32Array(count)
  let seed=20261
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  let power=0
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i<size/2?i:i-size,y=j<size/2?j:j-size,k=Math.hypot(x,y)
    if(k<3||k>size/3)continue
    // Broad about the wind, without rows that repeat across the tile.
    const facing=.42+.58*(x/k)**2
    const a=facing/k*Math.sqrt(-2*Math.log(random()+1e-9)),angle=2*Math.PI*random()
    // Slope in x as the real part and in y as the imaginary part.
    const c=a*Math.cos(angle),s=a*Math.sin(angle),n=j*size+i
    const m=((size-j)%size)*size+(size-i)%size,u=x/k,v=y/k
    re[n]+=-u*s-v*c;im[n]+=u*c-v*s
    re[m]+=-u*s+v*c;im[m]+=-u*c-v*s
    power+=2*a*a
  }
  for(let j=0;j<size;j++)transform(re,im,j*size,1,size)
  for(let i=0;i<size;i++)transform(re,im,i,size,size)
  // Unit variance over both axes together.
  const norm=1/Math.sqrt(power)
  for(let i=0;i<count;i++){re[i]*=norm;im[i]*=norm}
  return {x:re,y:im}
}

let tile:T.DataTexture|undefined
export function rippleTile(){
  if(tile)return tile
  const size=256,{x,y}=rippleField(size),bytes=new Uint8Array(4*size*size)
  const code=(v:number)=>Math.max(0,Math.min(255,Math.round(127.5+127.5*v/spread)))
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const n=j*size+i,u=2*Math.PI*i/size,v=2*Math.PI*j/size
    const turn=.55*Math.sin(3*u-v)+.73*Math.cos(u+3*v)
    const gust=.45*Math.sin(2*u+v+turn)+.31*Math.cos(4*v-u+turn)+.24*Math.sin(6*u-3*v+.85*Math.cos(3*v-u))
    bytes[4*n]=code(x[n]);bytes[4*n+1]=code(y[n])
    bytes[4*n+2]=Math.min(255,Math.round(255*(x[n]**2+y[n]**2)/squares))
    bytes[4*n+3]=Math.round(127.5*(1+gust))
  }
  tile=new T.DataTexture(bytes,size,size)
  tile.wrapS=tile.wrapT=T.RepeatWrapping
  tile.magFilter=T.LinearFilter
  tile.minFilter=T.LinearMipmapLinearFilter
  tile.generateMipmaps=true
  tile.anisotropy=4
  tile.needsUpdate=true
  return tile
}
