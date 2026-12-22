import * as T from 'three/webgpu'

// A 12 mm double braid repeats over 48 mm. Both families advance eight
// carriers in U and V. The four-carrier tracer also closes at both seams.
let cover:{colour:T.DataTexture,relief:T.DataTexture}|undefined
export function braidMaps(){
  if(cover)return cover
  const n=128,colour=new Uint8ClampedArray(n*n*4),relief=new Uint8ClampedArray(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=x+y*n
    const a=8*(x+y+1)/n,b=8*(x-y)/n
    const p=Math.sin(Math.PI*a),q=Math.sin(Math.PI*b)
    const lift=p*q
    const left=Math.sqrt(Math.abs(p))*(.74+.26*lift)
    const right=Math.sqrt(Math.abs(q))*(.74-.26*lift)
    const top=Math.max(left,right),strand=left>right?a:b
    const tracer=(Math.floor(strand)&3)===1
    // The tracer is dyed yarn. It must not carve a trench in the bump map.
    const fibres=Math.sin(8*Math.PI*strand)*.024+Math.cos(12*Math.PI*strand)*.012
    const sheen=.44+.55*top+fibres
    relief[k]=255*(.07+.85*top+fibres)
    colour[4*k]=(tracer?131:255)*sheen
    colour[4*k+1]=(tracer?165:252)*sheen
    colour[4*k+2]=(tracer?192:245)*sheen
    colour[4*k+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(colour.buffer),n,n)
  const bump=new T.DataTexture(new Uint8Array(relief.buffer),n,n,T.RedFormat)
  for(const t of [map,bump]){
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.minFilter=T.LinearMipmapLinearFilter
    t.magFilter=T.LinearFilter
    t.generateMipmaps=true
    t.anisotropy=4
    t.needsUpdate=true
  }
  cover={colour:map,relief:bump}
  return cover
}
