import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// Fine relief beyond the resolution of the orthophoto. Irregular pale
// seams cross two darker sets of joints. These do not alter the MDT.
export function mineral(u:number,v:number){
  const grain=noise(89*u,89*v)
  const bend=noise(4*u,6*v)-.5
  const vein=noise(9*u+.4*bend,3*v+.3*u)
  const split=noise(3*u+2*v,11*v-4*u+.36*bend)
  const fissure=Math.max(0,1-19*Math.abs(split-.47))**2
  const quartz=Math.max(0,1-12*Math.abs(vein-.57))**2
  return Math.max(.12,Math.min(1,.46+.23*grain+.24*vein+.22*split-.42*fissure+.23*quartz))
}

let strata:T.DataTexture|undefined
export function stoneMap(){
  if(strata)return strata
  const n=192,bytes=new Uint8Array(4*n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const c=Math.round(255*mineral(i/n,j/n)),k=4*(j*n+i)
    bytes[k]=bytes[k+1]=bytes[k+2]=c
    bytes[k+3]=255
  }
  strata=new T.DataTexture(bytes,n,n)
  strata.wrapS=strata.wrapT=T.MirroredRepeatWrapping
  strata.minFilter=T.LinearMipmapLinearFilter
  strata.magFilter=T.LinearFilter
  strata.generateMipmaps=true
  strata.needsUpdate=true
  return strata
}
