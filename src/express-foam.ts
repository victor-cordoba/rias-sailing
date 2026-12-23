import * as T from 'three/webgpu'

// One tile for the torn edges, the walls of adjacent bubbles and the
// shorter ripples that split a reflected light. Periodic at every scale.
export function foamTile(){
  const n=256,pixels=new Uint8Array(n*n*4)
  let seed=3781
  const field=Float32Array.from({length:n*n},()=>((seed=Math.imul(seed,16807)>>>0)/4294967296))
  function grain(u:number,v:number,period:number){
    const x=u*period,y=v*period,i=Math.floor(x),j=Math.floor(y)
    const left=i&(period-1),right=(i+1)&(period-1),a=(j&(period-1))*n,b=((j+1)&(period-1))*n
    return (field[a+left]*(1-x+i)+field[a+right]*(x-i))*(1-y+j)
      +(field[b+left]*(1-x+i)+field[b+right]*(x-i))*(y-j)
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(j*n+i),u=i/n,v=j/n
    const x=u+.079*grain(u,v,8)+.018*grain(v,u,32)
    const y=v+.057*grain(v,u,8)+.013*grain(u,v,32)
    const a=Math.floor(32*x),b=Math.floor(32*y)
    let first=4,second=4
    for(let r=b-1;r<=b+1;r++)for(let p=a-1;p<=a+1;p++){
      const id=(p&31)+n*(r&31)
      const dx=32*x-p-field[id],dy=32*y-r-field[id+64]
      const d=dx*dx+dy*dy
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    const froth=.51*grain(x,y,16)+.31*grain(x,y,64)+.18*field[k/4]
    pixels[k]=255*froth
    pixels[k+1]=255*(1-T.MathUtils.smoothstep(second-first,.016,.21))
    pixels[k+2]=255*(.65*grain(x,3*y,32)+.35*grain(x,y,128))
    pixels[k+3]=255
  }
  const map=new T.DataTexture(pixels,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
