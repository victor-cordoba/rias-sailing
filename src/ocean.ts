import * as T from 'three/webgpu'

// Independent periods prevent the short reflections lining up with the
// normal map. Both use metres in the same east/south world frame.
export const facetSpan={x:93,z:79}

// Optical capillaries only. World position and time keep the texture aligned
// when the near grid recentres on the boat. Buoyancy uses the larger waves.
let baked:ReturnType<typeof bake>|undefined
export function rippleTexture(){
  // Share texels between free sailing and the arcade. Each sea needs
  // independent offsets and can release its own GPU handles on exit.
  baked??=bake()
  return {ripples:baked.ripples.clone(),detail:baked.detail.clone()}
}
// Short waves advance downwind. The second train travels slightly
// faster and obliquely across it. World Z grows south, texture V north.
// Wrap only the texture phases to retain sub-centimetre resolution on a
// long passage and keep the two layers continuous as the grid recentres.
export function ripplePhase(normal:T.Texture,detail:T.Texture,cx:number,cz:number,dx:number,dz:number){
  normal.offset.set(((cx-dx)/14)%1,((dz-cz)/14)%1)
  const east=1.39*dx-.32*dz,south=.32*dx+1.39*dz
  detail.offset.set(((cx-east)/facetSpan.x)%1,((south-cz)/facetSpan.z)%1)
}

function bake(){
  const size=256, field=new Float32Array(size*size)
  let seed=693
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  for(let i=0;i<84;i++){
    // Add a crossing train of longer ripples so nearby highlights
    // break into short facets instead of uniform parallel stripes.
    const cross=i>=72
    const x=Math.round(cross?(rand()-.5)*16:4+rand()*47)
    const y=Math.round(cross?4+rand()*14:(rand()-.5)*55)
    const phase=rand()*2*Math.PI
    for(let j=0;j<size;j++)for(let k=0;k<size;k++){
      field[j*size+k]+=Math.sin(phase+(k*x+j*y)*2*Math.PI/size)/(Math.abs(x)+Math.abs(y))
    }
  }
  const bytes=new Uint8Array(size*size*4)
  const slopes=new Float32Array(field.length)
  const sample=(x:number,y:number)=>field[((y+size)%size)*size+(x+size)%size]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=(x+y*size)*4
    const dx=sample(x+1,y)-sample(x-1,y),dy=sample(x,y+1)-sample(x,y-1)
    slopes[k/4]=.7*dy-.45*dx+.18*(sample(x,y+4)-sample(x,y-4))
    const inv=127/Math.hypot(dx,dy,1)
    bytes[k]=128-dx*inv;bytes[k+1]=128-dy*inv;bytes[k+2]=128+inv
    // Pack the envelope of a wind patch into the unused alpha channel.
    // Integer frequencies keep both its value and its slope continuous at
    // the join. It drifts with each train without another texture fetch.
    const u=x*2*Math.PI/size,v=y*2*Math.PI/size
    const turn=.55*Math.sin(3*u-v)+.73*Math.cos(u+3*v)
    const gust=.45*Math.sin(2*u+v+turn)+.31*Math.cos(4*v-u+turn)+.24*Math.sin(6*u-3*v+.85*Math.cos(3*v-u))
    bytes[k+3]=Math.round(127.5*(1+gust))
  }
  // Cross three trains at different scales. Integer cycles and a periodic
  // warp retain the same phase on both sides of the texture. Bake once,
  // without adding extra samples to the fragment shader or moving the hull.
  const res=512,facets=new Uint8Array(res*res*4)
  const tau=2*Math.PI
  function slope(x:number,y:number){
    x*=size;y*=size
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    const a=(j&255)*size,b=((j+1)&255)*size,left=i&255,right=(i+1)&255
    return (1-v)*(slopes[a+left]*(1-u)+slopes[a+right]*u)+
      v*(slopes[b+left]*(1-u)+slopes[b+right]*u)
  }
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
    const u=x/res,v=y/res,k=(x+y*res)*4
    const p=.09*Math.sin(tau*(2*v-u))+.032*Math.cos(tau*(4*u+v))
    const q=.11*Math.cos(tau*(u+v))+.041*Math.sin(tau*(3*v-2*u))
    const facing=.68*slope(3*u+v+p,3*v-u+q)+.56*slope(5*u-v-q,4*v+u+p)+
      .32*slope(u-v+p,2*v+u-q)
    // Neutral on average in linear colour after material compensation.
    const light=Math.round(191+49*Math.tanh(facing*3.9))
    facets[k]=facets[k+1]=facets[k+2]=light
    facets[k+3]=255
  }
  function repeat(data:Uint8Array,side:number){
    const map=new T.DataTexture(data,side,side)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=true
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const detail=repeat(facets,res)
  detail.repeat.set(14/facetSpan.x,14/facetSpan.z)
  return {ripples:repeat(bytes,size),detail}
}

// Negative discrete Laplacian per metre. This reuses the buoyancy surface,
// including the actual distance between samples on the stretched grid.
// Positive values are convex crests. A sloping plane must never break.
export function crestReader(line:Float32Array){
  const stride=line.length,left=new Float32Array(stride),right=new Float32Array(stride)
  for(let j=1;j<stride-1;j++){
    const a=line[j]-line[j-1],b=line[j+1]-line[j]
    left[j]=2/(a*(a+b))
    right[j]=2/(b*(a+b))
  }
  return (xyz:ArrayLike<number>,i:number)=>{
    const x=i%stride,z=Math.floor(i/stride),k=3*i+1
    if(!left[x]||!left[z])return 0
    const h=xyz[k]
    return (h-xyz[k-3])*left[x]+(h-xyz[k+3])*right[x]
      +(h-xyz[k-3*stride])*left[z]+(h-xyz[k+3*stride])*right[z]
  }
}
