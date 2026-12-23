import * as T from 'three/webgpu'

// Broken bubbles around the cells of a periodic Worley pattern. R holds the
// strands, G a coarser patchiness. Baked once.
let lace:T.DataTexture|undefined
export function bubbles(){
  if(lace)return lace
  const n=256,data=new Uint8Array(4*n*n)
  let seed=4409
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const layer=(cells:number)=>{
    const p=Array.from({length:cells*cells},()=>[random(),random()])
    return (u:number,v:number)=>{
      const x=u*cells,y=v*cells,i=Math.floor(x),j=Math.floor(y)
      let a=9,b=9
      for(let k=-1;k<=1;k++)for(let l=-1;l<=1;l++){
        const q=p[(i+k+cells)%cells+cells*((j+l+cells)%cells)]
        const d=Math.hypot(i+k+q[0]-x,j+l+q[1]-y)
        if(d<a){b=a;a=d}else if(d<b)b=d
      }
      return b-a
    }
  }
  const big=layer(7),mid=layer(17),fine=layer(41)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,k=4*(j*n+i)
    const net=(1-Math.min(1,big(u,v)*2.1))*.5+(1-Math.min(1,mid(u,v)*1.9))*.34+(1-Math.min(1,fine(u,v)*1.7))*.24
    data[k]=Math.round(255*Math.min(1,net))
    data[k+1]=Math.round(255*(.5+.25*Math.sin(2*Math.PI*(u+.3*Math.sin(2*Math.PI*v)))+.25*Math.cos(2*Math.PI*(2*v-u))))
    data[k+3]=255
  }
  lace=new T.DataTexture(data,n,n)
  lace.wrapS=lace.wrapT=T.RepeatWrapping
  lace.magFilter=T.LinearFilter
  lace.minFilter=T.LinearMipmapLinearFilter
  lace.generateMipmaps=true
  lace.anisotropy=4
  lace.needsUpdate=true
  return lace
}
