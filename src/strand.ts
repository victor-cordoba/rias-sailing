import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// Loose shells, wind ripples and discontinuous patches of wrack at the
// upper reach of the wash. The same small texture serves all local bays.
// It never feeds navigation, tide heights, or collision tests.
let cached:T.DataTexture|undefined
export function strandMap(){
  if(cached)return cached
  const n=256
  const data=new Uint8Array(n*n*4)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k+=4){
    const grain=noise(i*3,j*3),coarse=noise(i/29,j/17)
    const drift=noise(i/17,j/28)
    const patch=noise(i/7+drift,j/4+coarse)
    const band=j*.81+6*noise(i/27,j/29)+coarse*2
    const r=Math.sin(band)+.33*Math.sin(2*band+1.7)
    const grit=grain>.924?-.21:grain<.055?.14:0
    const albedo=.774+.35*(coarse-.5)+.33*(patch-.5)+.19*(grain-.5)+.065*r*drift+grit
    data[k]=Math.round(255*Math.max(.14,Math.min(1,albedo)))
    data[k+1]=Math.round(255*drift)
    data[k+2]=Math.round(255*Math.max(0,Math.min(1,2.9*patch+2*coarse+1.65*grain-3.87)))
    data[k+3]=255
  }
  cached=new T.DataTexture(data,n,n)
  cached.generateMipmaps=true
  cached.minFilter=T.LinearMipmapLinearFilter
  cached.magFilter=T.LinearFilter
  cached.wrapS=cached.wrapT=T.MirroredRepeatWrapping
  cached.needsUpdate=true
  return cached
}
