import {approach,roadDistance} from './approach.ts'
import {rande,halfSpan} from './navigation.ts'
import {portalTop} from './rande-elevacion.ts'
import {rad} from './sim.ts'

type Ray={x:number,y:number,z:number}
const sa=Math.sin(rande.bearing*rad),ca=Math.cos(rande.bearing*rad)
const axis=(x:number,z:number)=>sa*x-ca*z
const across=(x:number,z:number)=>ca*x+sa*z
const sq=(n:number)=>n*n
const clip=(x:number)=>Math.max(0,Math.min(1,x))

// A lightweight silhouette for light transport at the surface, not a
// collision shape. The shadow and reflection share the deck and portal axes.
// Calculate the coverage of the deck and four piers along a ray from water.
function coverage(x:number,z:number,dx:number,dy:number,dz:number,level:number){
  if(dy<.006)return 0
  let t=(48-level)/dy
  const first=x+t*dx
  if(Math.abs(first)>347&&Math.abs(first)<870)t+=approach(first,0).rise/dy
  const along=x+t*dx
  const u=Math.abs(along),v=u>779?100:roadDistance(along,z+t*dz)
  // Same central deck and lateral boxes as the visible soffit. The open
  // slots vanish at a grazing angle as the ray hits the side of a girder.
  const slope=Math.min(6,Math.abs(dz)/dy),penumbra=.65+.26*slope
  const width=(w:number)=>clip(.5+(w-v)/(2*penumbra))
  const core=width(11.73+.45*slope)
  const outrigger=width(21.55+.8*slope)-width(14.45-.8*slope)
  const deck=clip((779-u)/8)*Math.min(1,core+outrigger)
  if(deck>=1)return 1
  const len2=dx*dx+dz*dz
  if(len2<.0001)return deck
  let posts=0
  // Test both gate posts on the same side of the channel. A ray toward
  // the other tower is evaluated too when it would cross the centre.
  for(let i=-1;i<=1;i+=2){
    const px=x-i*halfSpan
    if(Math.abs(px)>7&&px*dx>0)continue
    for(let j=-1;j<=1;j+=2){
      const pz=z-j*11.8
      const r=Math.max(0,-(px*dx+pz*dz)/len2)
      const h=level+r*dy
      if(h>portalTop)continue
      const width=h<5?12:5
      const d2=sq(px+dx*r)+sq(pz+dz*r)
      posts=Math.max(posts,clip((sq(width+1)-d2)/(4*width)))
    }
  }
  return Math.max(deck,posts)
}

export function bridgeLight(sun:Ray,contrast:number,level=0){
  const sx=axis(sun.x,sun.z),sz=across(sun.x,sun.z)
  return (east:number,south:number,reflected?:Ray,fresnel=0)=>{
    const dx=east-rande.x,dz=south-rande.z
    if(Math.abs(dx)>1650||Math.abs(dz)>1250)return 1
    const x=axis(dx,dz),z=across(dx,dz)
    const shade=coverage(x,z,sx,sun.y,sz,level)
    // In standard quality each pixel already sees the bridge along its
    // own normal. A second copy here would stay flat across moving waves.
    if(!reflected||fresnel<=0)return 1-.49*shade*contrast
    const reflection=coverage(x,z,axis(reflected.x,reflected.z),reflected.y,across(reflected.x,reflected.z),level)
    // Only the diffuse water colour changes. Preserve the sun glint and
    // the existing wave normals on the WebGL 2 and WebGPU material.
    return (1-.49*shade*contrast)*(1-.56*fresnel*reflection)
  }
}
