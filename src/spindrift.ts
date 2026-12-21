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
export function foamTexture(){
  const w=96,h=256,bytes=new Uint8Array(4*w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(x+y*w)*4
    bytes[i]=bytes[i+1]=bytes[i+2]=255
    bytes[i+3]=Math.round(255*foamAlpha(x/(w-1),y/h))
  }
  const map=new T.DataTexture(bytes,w,h)
  map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
