import * as T from 'three/webgpu'

// Sunlight thrown up by the waves onto a wall. Each crest works as a small
// mirror with a focus, so the light arrives as a net of bright threads. Rays
// leave an even grid and are counted where they land. R is the light low on
// the wall, still soft. G is farther up, where the threads come to a focus.
// One means the average.
export const netRange=4
export function sunNet(size=256,rays=384){
  let seed=71993
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  const {sin,cos,PI,hypot}=Math
  // Whole cycles in each direction, so the tile repeats exactly.
  const waves=Array.from({length:9},(_,i)=>{
    const turn=random()*2*PI,k=2+.62*i,x=Math.round(k*cos(turn)),y=Math.round(k*sin(turn)),n=hypot(x,y)||1
    return {x:x||y?x:1,y,phase:random()*2*PI,bend:.0125/n**.35}
  })
  // Along one axis the sine and the cosine only need one table.
  const tables=waves.map(w=>{
    const table=new Float32Array(4*rays)
    for(let i=0;i<rays;i++){
      const a=2*PI*w.x*i/rays+w.phase,b=2*PI*w.y*i/rays
      table.set([sin(a),cos(a),sin(b),cos(b)],4*i)
    }
    return table
  })
  const nets=[1,2].map(()=>new Float32Array(size*size)),even=size*size/(rays*rays)
  for(let j=0;j<rays;j++)for(let i=0;i<rays;i++){
    let dx=0,dy=0
    waves.forEach((w,k)=>{
      const t=tables[k],c=t[4*i+1]*t[4*j+3]-t[4*i]*t[4*j+2],n=hypot(w.x,w.y)
      dx+=w.bend*w.x/n*c
      dy+=w.bend*w.y/n*c
    })
    ;[1,2].forEach((far,k)=>{
      const x=((i/rays+dx*far)%1+1)%1*size,y=((j/rays+dy*far)%1+1)%1*size
      const a=Math.floor(x)%size,b=Math.floor(y)%size,u=x-Math.floor(x),v=y-Math.floor(y)
      const c=(a+1)%size,d=(b+1)%size,net=nets[k]
      net[b*size+a]+=(1-u)*(1-v)*even
      net[b*size+c]+=u*(1-v)*even
      net[d*size+a]+=(1-u)*v*even
      net[d*size+c]+=u*v*even
    })
  }
  return nets
}

let cached:T.DataTexture|undefined
export function sunNetTile(){
  if(cached)return cached
  const size=256,[near,far]=sunNet(size),bytes=new Uint8Array(4*size*size)
  for(let i=0;i<size*size;i++){
    bytes[4*i]=Math.min(255,Math.round(near[i]*255/netRange))
    bytes[4*i+1]=Math.min(255,Math.round(far[i]*255/netRange))
    bytes[4*i+3]=255
  }
  cached=new T.DataTexture(bytes,size,size)
  cached.wrapS=cached.wrapT=T.RepeatWrapping
  cached.magFilter=T.LinearFilter
  cached.minFilter=T.LinearMipmapLinearFilter
  cached.generateMipmaps=true
  cached.anisotropy=4
  cached.needsUpdate=true
  return cached
}
