import * as T from 'three/webgpu'

// Optical capillaries only. World position and time keep the texture aligned
// when the near grid recentres on the boat. Buoyancy uses the larger waves.
export function rippleTexture(){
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
  const facets=new Uint8Array(bytes.length)
  const sample=(x:number,y:number)=>field[((y+size)%size)*size+(x+size)%size]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=(x+y*size)*4
    const dx=sample(x+1,y)-sample(x-1,y),dy=sample(x,y+1)-sample(x,y-1)
    // A second scale of optical facets survives when the metre-scale
    // geometry is filtered. Broad crests face a brighter patch of sky.
    // Centre at .75 in linear space, then compensate in the material.
    const facing=.7*dy-.45*dx+.18*(sample(x,y+4)-sample(x,y-4))
    const light=Math.round(191+61*Math.tanh(facing*4.4))
    facets[k]=facets[k+1]=facets[k+2]=light
    facets[k+3]=255
    const inv=127/Math.hypot(dx,dy,1)
    bytes[k]=128-dx*inv;bytes[k+1]=128-dy*inv;bytes[k+2]=128+inv;bytes[k+3]=255
  }
  function repeat(data:Uint8Array){
    const map=new T.DataTexture(data,size,size)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=true
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const detail=repeat(facets)
  detail.repeat.set(14/27,14/33)
  return {ripples:repeat(bytes),detail}
}
