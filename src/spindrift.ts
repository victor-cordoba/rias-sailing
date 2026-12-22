import * as T from 'three/webgpu'
import {noise} from './noise.ts'

// A tile in transverse position and emission time. Match the first and
// last rows before filtering so the spiral edges survive a slow turn.
export function foamAlpha(u:number,v:number){
  const a=Math.PI*2*v,s=Math.sin(a),c=Math.cos(a)
  const cross=noise(3.7*u+2*c,2*s)
  const eddy=noise(9*u+cross+6*c,6*s)
  const grain=noise(39*u+19*c,19*s+eddy*2)
  const froth=.23*cross+.4*eddy+.37*grain
  const t=2*u-1+.57*(cross-.5)
  const edge=Math.max(0,1-t*t)*Math.min(1,u*16,(1-u)*16)
  return Math.min(1,Math.max(0,edge*(.13+Math.max(0,froth-.37)*3.5)))
}
// Finer reticulated bubbles for the broad bands at cliff scale. Wrap
// the lattice around a circle along the coast so drifting water never
// jumps at a seam. Wake and spray retain the narrower, lighter map.
export function lace(u:number,v:number){
  const a=2*Math.PI*v,x=Math.cos(a),z=Math.sin(a)
  const warp=noise(u*3+2.6*x,z*2.6)
  const clump=noise(u*8+7*x+warp*2.3,7*z+warp)
  const eddy=noise(21*u+15*x+clump*2.8,15*z+warp*1.92)
  const thread=1-Math.min(1,Math.abs(eddy-.47)*6.2)
  const fill=Math.min(1,Math.max(0,(clump*.7+warp*.3-.29)*2.9))
  const veil=foamAlpha(u,v)
  return Math.min(1,veil*(.22+.76*fill+.34*thread))
}
export function foamTexture(breaker=false){
  const w=breaker?192:96,h=256,bytes=new Uint8Array(4*w*h)
  const opacity=breaker?lace:foamAlpha
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(x+y*w)*4
    bytes[i]=bytes[i+1]=bytes[i+2]=255
    bytes[i+3]=Math.round(255*opacity(x/(w-1),y/h))
  }
  const map=new T.DataTexture(bytes,w,h)
  map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// WebGPU and the WebGL 2 fallback both request a normal even for a
// two-sided MeshBasicMaterial. This is an unlit decal on the sea. Reuse
// the mean up direction without rebuilding all the normals every frame.
export function foamSheet(geometry:T.BufferGeometry){
  const count=geometry.getAttribute('position').count
  const normals=new Float32Array(count*3)
  for(let k=1;k<normals.length;k+=3)normals[k]=1
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
  return geometry
}
