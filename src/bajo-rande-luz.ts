// Light at the observer, in metres on the same axes as the bridge. A low
// sun may reach the cockpit under the road, then disappear well beyond it.
import {rande} from './navigation.ts'
import {approach,roadDistance} from './approach.ts'

const a=rande.bearing*Math.PI/180,sin=Math.sin(a),cos=Math.cos(a)
const axis=(x:number,z:number)=>sin*x-cos*z
const across=(x:number,z:number)=>cos*x+sin*z
type Ray={x:number,y:number,z:number}
const clamp=(a:number)=>Math.min(1,Math.max(0,a))
const open={ambient:1,beam:1,reach:40}

// Integral of the cosine-weighted sky hidden by a long strip, seen from
// below. The two slots let some skylight through between the carriageways.
export function skyUnderRoad(z:number,h:number){
  const limit=(edge:number)=>(edge-z)/Math.hypot(h,edge-z)
  const strip=(w:number)=>.5*(limit(w)-limit(-w))
  return strip(11.73)+strip(21.55)-strip(14.45)
}

/** The existing shadow camera is centred on the boat. Extend it only if
 * its light rays can pass through the bridge. Its width and texel size
 * stay constant so the rig and the wheel keep their fine shadows. */
export function randeLighting(east:number,south:number,level:number,key:Ray){
  const dx=east-rande.x,dz=south-rande.z
  if(Math.abs(dx)>1650||Math.abs(dz)>1650)return open
  const x=axis(dx,dz),z=across(dx,dz)
  const off=roadDistance(x,z)
  const cover=off<250&&Math.abs(x)<780?
    skyUnderRoad(off,46-level+approach(x,0).rise)*clamp((250-off)/60)*clamp((780-Math.abs(x))/50):0
  const ambient=1-.85*cover
  if(key.y<=.006)return {ambient,beam:1,reach:40}
  const sx=axis(key.x,key.z)/key.y,sz=across(key.x,key.z)/key.y
  // Allow for hull, rig and the true height of the access spans. The
  // hardware depth pass, not this broad test, locates the individual beams.
  const u=x+(46-level)*sx,v=z+(46-level)*sz
  const deck=Math.abs(u)<820+40*Math.abs(sx)&&roadDistance(u,v)<68+40*Math.hypot(sx,sz)
  const tower=Math.abs(x)<245+140*Math.abs(sx)&&Math.abs(z)<55+140*Math.abs(sz)
  if(!deck&&!tower)return {ambient,beam:1,reach:40}
  const reach=Math.min(1750,Math.ceil((tower?152:94)/key.y))
  // Lean quality has no depth pass. Approximate the sun over the cockpit
  // with a smooth edge across one boat length, never over the entire sky.
  const h=48.4-level-1.7+approach(u,0).rise
  const along=x+sx*h
  const shadow=clamp((26-roadDistance(along,z+sz*h))/9)*clamp((779-Math.abs(along))/10)
  return {ambient,beam:1-.44*shadow,reach}
}
