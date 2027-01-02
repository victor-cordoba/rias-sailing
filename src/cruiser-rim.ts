import * as T from 'three/webgpu'

// One shared strip of dark leather, 152 × 88 mm. Both rims keep the exact
// grip cylinder used by the wrist and fingers. The lacing is in relief
// rather than separate threads that would shimmer in the wider lens.
export function leatherRim(){
  const w=256,h=160,colour=new Uint8Array(w*h*4),surface=new Uint8Array(w*h*4)
  let seed=713
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4
    // Two crossed waxed stitches every 9.5 mm. Run the seam along the
    // shoulder of the grip, just where the thumb folds over it.
    const phase=Math.PI*2*i/w
    const u=(i+.5+.8*Math.sin(phase*5)+.45*Math.cos(phase*3)+16)%16-8
    const v=j+.5-21-.57*Math.cos(phase*4)-.33*Math.sin(phase*9),a=Math.abs(v)
    const d=Math.min(Math.abs(u+v),Math.abs(u-v))
    const edge=1-T.MathUtils.smoothstep(a,1,3)
    const hole=1-T.MathUtils.smoothstep(Math.hypot(Math.abs(u)-5,a-5),.45,2.5)
    const thread=(1-T.MathUtils.smoothstep(d,.7,1.9))*(1-T.MathUtils.smoothstep(a,4,5.6))
    const grain=noise()-.5,pore=Math.max(0,noise()-.81)*4
    const tone=34+grain*9-13*pore-11*edge-13*hole+thread*(90+grain*25)
    colour[k]=tone+3*thread
    colour[k+1]=tone+2-10*thread
    colour[k+2]=tone+6-29*thread
    colour[k+3]=255
    surface[k]=120+grain*48-45*pore-37*edge-41*hole+thread*97
    surface[k+1]=121+grain*29+thread*52
    surface[k+2]=0
    surface[k+3]=255
  }
  function strip(data:Uint8Array){
    const map=new T.DataTexture(data,w,h)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.repeat.x=18
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const map=strip(colour),grain=strip(surface)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshStandardMaterial({map,roughnessMap:grain,roughness:1,bumpMap:grain,bumpScale:.25})
  const rim=new T.Mesh(new T.TorusGeometry(.435,.014,14,112),material)
  rim.name='Oceanis · Aro cosido'
  return rim
}
