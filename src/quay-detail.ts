import * as T from 'three/webgpu'

// A single tile covers roughly 10 m of quay. Warm granite above, cooler
// mineral runs below. The moving tide mark is independent of the masonry.
export function quayStone(){
  const w=384,h=160
  const rgba=new Uint8Array(w*h*4)
  let seed=2829
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const runs=Array.from({length:w},()=>noise())
  const tone=Array.from({length:80},()=>noise())
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const v=y/h,row=Math.floor(y/16)
    const u=(x+24*(row%2)+6*Math.floor(row/2))%w
    const joint=Math.min(u%48,47-u%48,y%16,15-y%16)
    const stain=.5*runs[x]+.5*runs[Math.floor(x/9)]
    const grain=32*(noise()-.5)+21*(tone[row*8+Math.floor(u/48)]-.5)
    const light=99+v*58+grain-32*(1-v)*stain-(joint===0?40:joint===1?-8:0)
    const i=4*(x+w*y)
    rgba[i]=light+5*v
    rgba[i+1]=light+6*(1-v)
    rgba[i+2]=light-8
    rgba[i+3]=255
  }
  const map=new T.DataTexture(rgba,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=2
  map.needsUpdate=true
  return new T.MeshStandardMaterial({map,roughness:.94})
}

// One extruded mesh so that curves stay continuous through the binoculars.
// Outlines in metres, drawn directly in the plane of the seaward elevation.
export function stationSign(){
  const v=new T.Shape()
  v.moveTo(-5.8,1.36)
  for(const [x,y] of [[-5.38,1.36],[-4.47,-.86],[-3.56,1.36],[-3.14,1.36],
    [-4.28,-1.36],[-4.66,-1.36]])v.lineTo(x,y)
  v.closePath()
  const i=new T.Shape()
  i.moveTo(-1.93,-1.36)
  i.lineTo(-1.51,-1.36)
  i.lineTo(-1.51,1.36)
  i.lineTo(-1.93,1.36)
  i.closePath()
  const g=new T.Shape()
  g.absellipse(1.17,0,1.27,1.45,.77,2*Math.PI-.05,false,0)
  g.lineTo(1.35,-.07)
  g.lineTo(1.35,-.4)
  g.lineTo(1.98,-.4)
  g.absellipse(1.17,0,.87,1.08,-.38,.77,true,0)
  g.closePath()
  const o=new T.Shape(),hole=new T.Path()
  o.absellipse(4.65,0,1.27,1.45,0,2*Math.PI,false,0)
  hole.absellipse(4.65,0,.87,1.08,0,2*Math.PI,true,0)
  o.holes.push(hole)
  const geometry=new T.ExtrudeGeometry([v,i,g,o],{
    depth:.21,bevelThickness:.024,bevelSize:.018,bevelSegments:2,curveSegments:18
  })
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x243336,roughness:.51,metalness:.23}))
  mesh.name='Estación Marítima · VIGO'
  return mesh
}
