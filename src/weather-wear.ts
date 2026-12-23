import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// Shared, tileable signs of use, in linear data. R fine salt and dust,
// G vertical runs below fittings, B broad patches, A sub-millimetre grain.
let cached:T.DataTexture|undefined
export function wearTexture(){
  if(cached)return cached
  const n=256,data=new Uint8Array(4*n*n),tau=2*Math.PI
  // Wind both axes round a circle: sums of value noise stay seamless.
  const ring=(u:number,v:number,f:number)=>.5*(
    noise(f*Math.cos(tau*u)+31,f*Math.sin(tau*u)+f*1.7*Math.cos(tau*v))+
    noise(f*Math.sin(tau*v)-17,f*Math.cos(tau*v)+f*1.3*Math.sin(tau*u)))
  let seed=771
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const runs=Array.from({length:n},()=>random()**7)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=4*(j*n+i)
    const broad=.6*ring(u,v,1.1)+.4*ring(u,v,3.2)
    const fine=.5*ring(u,v,9)+.5*ring(u,v,23)
    const run=(runs[i]+.5*(runs[(i+1)%n]+runs[(i+n-1)%n]))*(.45+.55*ring(u,v,2.3))
    data[k]=Math.round(255*fine)
    data[k+1]=Math.round(255*Math.min(1,run))
    data[k+2]=Math.round(255*broad)
    data[k+3]=Math.round(255*random())
  }
  cached=new T.DataTexture(data,n,n)
  cached.wrapS=cached.wrapT=T.RepeatWrapping
  cached.magFilter=T.LinearFilter
  cached.minFilter=T.LinearMipmapLinearFilter
  cached.generateMipmaps=true
  cached.anisotropy=4
  cached.needsUpdate=true
  return cached
}
