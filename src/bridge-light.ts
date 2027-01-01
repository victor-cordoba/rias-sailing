import {approach,roadDistance} from './approach.ts'
import {rande,halfSpan} from './navigation.ts'
import {portalTop} from './rande-elevacion.ts'
import {dolphins,dolphinCrown} from './rande-balizas-site.ts'
import {rad} from './sim.ts'

type Ray={x:number,y:number,z:number}
const sa=Math.sin(rande.bearing*rad),ca=Math.cos(rande.bearing*rad)
const axis=(x:number,z:number)=>sa*x-ca*z
const across=(x:number,z:number)=>ca*x+sa*z
const sq=(n:number)=>n*n
const clip=(x:number)=>Math.max(0,Math.min(1,x))

// Same cap as rande-cimentacion, built towards the channel. The two
// diagonal strips of its octagon share the same offset and half-width.
const half=6.5,fore=.72,aft=3.6
const cut=(fore+aft)/2,shift=(aft-fore)/2
const feet=dolphins.map(({x,z,beam})=>({x,z,wide:beam/2,shift:x<0?shift:-shift}))
// Two bands in each axis. Use their union only to reject empty rays.
// Fine intersections keep the four independent survey positions.
function bands(axis:'x'|'z',breadth:number){
  const centres=feet.map(foot=>foot[axis])
  const lo=Math.min(...centres),hi=Math.max(...centres)
  const room=Math.max(...centres.map(t=>Math.min(t-lo,hi-t)))
  return {mid:(hi+lo)/2,span:(hi-lo)/2,radius:breadth+room+1}
}
const bx=bands('x',half),bz=bands('z',Math.max(...feet.map(foot=>foot.wide)))
export const dolphinPlan={feet,half,cut,bx,bz}

// The segment from the water up to the crown projects onto the plan.
// Its midpoint is x+qx,z+qz. Test the two axes, both bevels and finally
// the normal to the segment. Vertical sunlight needs no fifth axis.
export function dolphinCover(x:number,z:number,qx:number,qz:number){
  if(Math.abs(Math.abs(x+qx-bx.mid)-bx.span)>Math.abs(qx)+bx.radius)return 0
  if(Math.abs(Math.abs(z+qz-bz.mid)-bz.span)>Math.abs(qz)+bz.radius)return 0
  return project(x+qx,z+qz,qx,qz)
}
function project(mx:number,mz:number,qx:number,qz:number){
  const hx=Math.abs(qx)+half,hz=Math.abs(qz)
  const len=Math.sqrt(qx*qx+qz*qz)
  const a=len?qx/len:1,b=len?qz/len:0
  const narrow=Math.max(-Math.abs(a),Math.min(b,Math.abs(a)))
  const across=half*Math.abs(b)-cut*Math.abs(narrow)
  let closest=-1
  for(const foot of feet){
    const dx=mx-foot.x,dz=mz-foot.z
    const limit=Math.min(hx-Math.abs(dx),hz+foot.wide-Math.abs(dz))
    if(limit<=closest)continue
    const diag=half-cut+foot.wide
    const plus=diag+Math.abs(qx+qz)-Math.abs(dx+dz-foot.shift)
    const minus=diag+Math.abs(qx-qz)-Math.abs(dx-dz-foot.shift)
    const side=across+foot.wide*Math.abs(a)-Math.abs(dx*b-dz*a-foot.shift*narrow)
    const distance=Math.min(limit,side,Math.SQRT1_2*Math.min(plus,minus))
    if(distance>=.48)return 1
    closest=Math.max(closest,distance)
  }
  return clip(.5+closest/.96)
}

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

export function bridgeLight(sun:Ray,contrast:number,level=0,saving=false){
  const sx=axis(sun.x,sun.z),sz=across(sun.x,sun.z)
  const h=Math.max(0,dolphinCrown-level)*.5
  const extent=sun.y<.006?0:h/sun.y,qx=sx*extent,qz=sz*extent
  // The solar ray is constant over the grid. Reject any vertex outside
  // both rows of swept caps before computing a single diagonal or length.
  const mx=bx.mid-qx,mz=bz.mid-qz
  const ex=extent?Math.abs(qx)+bx.radius:0,ez=Math.abs(qz)+bz.radius
  return (east:number,south:number,reflected?:Ray,fresnel=0)=>{
    const dx=east-rande.x,dz=south-rande.z
    if(Math.abs(dx)>1650||Math.abs(dz)>1250)return 1
    const x=axis(dx,dz),z=across(dx,dz)
    let shade=coverage(x,z,sx,sun.y,sz,level)
    if(Math.abs(Math.abs(x-mx)-bx.span)<ex&&Math.abs(Math.abs(z-mz)-bz.span)<ez&&shade<1){
      shade=Math.max(shade,project(x+qx,z+qz,qx,qz))
    }
    // In standard quality each pixel already sees the bridge along its
    // own normal. A second copy here would stay flat across moving waves.
    if(!reflected||fresnel<=0)return 1-.49*shade*contrast
    const rx=axis(reflected.x,reflected.z),rz=across(reflected.x,reflected.z)
    let reflection=coverage(x,z,rx,reflected.y,rz,level)
    // The planar pass in Cinema sees the mesh. Only saving quality lacks
    // both this mirror and the standard material's per-facet image.
    if(saving&&reflection<1&&reflected.y>=.006&&h){
      const reach=h/reflected.y
      reflection=Math.max(reflection,dolphinCover(x,z,rx*reach,rz*reach))
    }
    // Only the diffuse water colour changes. Preserve the sun glint and
    // the existing wave normals on the WebGL 2 and WebGPU material.
    return (1-.49*shade*contrast)*(1-.56*fresnel*reflection)
  }
}
