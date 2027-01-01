import {galicia} from './world.ts'
// Based on the 10 m wide-area PNOA export. The orientation of the
// apartment block, its storeys and all vertical dimensions are scenic.
export const tower={x:-5924,z:4593,y:40.6,angle:-.446}
export const torallaWatch={name:'Illa de Toralla',x:-5448,z:4416,course:285,look:229}
export const westWatch={name:'Toralla · Poñente',x:-6750,z:4875,course:255,look:99}

// Regression through 19 transverse samples of the brighter bridge deck.
// Height and clearance have not been surveyed. The whole strip blocks
// masts, regardless of the selected water level.
export const span={x:-5805.4,z:4984,angle:Math.atan(.90158),length:408,width:9.1}
export const islandRamp=24,shoreRamp=66
export const crossingDepth=span.length+islandRamp+shoreRamp
export const crossingMid=(shoreRamp-islandRamp)/2
const cos=Math.cos(span.angle),sin=Math.sin(span.angle)
export function onSpan(u:number,v:number){
  return {x:span.x+u*cos+v*sin,z:span.z-u*sin+v*cos}
}
export function nearSpan(p:{x:number,z:number},margin=0){
  if(!galicia)return false
  const x=p.x-span.x,z=p.z-span.z
  if(Math.abs(x)>210+margin||Math.abs(z)>210+margin)return false
  const side=Math.max(0,Math.abs(x*cos-z*sin)-span.width/2)
  const end=Math.max(0,Math.abs(x*sin+z*cos-crossingMid)-crossingDepth/2)
  return side*side+end*end<=margin*margin
}

// Close the gap in the rocky northern point where the 25 m DTM
// lost the narrow isthmus. Do not infer a pass from dark pixels.
export function torallaSurface(x:number,z:number,h:number){
  // The southeast cove lies between two zero-metre contour samples.
  // Interpolate its tangent from the pale crescent in the PNOA and
  // the oblique view of the bridge from Toralla. Fade before the ramp.
  if(z>4744&&z<4856&&x> -5944&&x< -5840){
    const u=x+5886,v=z-4805,across=.70*u+.714*v,along=.714*u-.70*v
    const blend=ease(Math.min(x+5944,-5840-x,z-4744,4856-z)/24)
    const bank=(-across-.0048*along*along)*.078
    return h+(bank-h)*blend
  }
  if(z<4448||z>4568||x< -5976||x> -5840)return h
  const axis=-5902-(z-4460)*.15
  const neck=1.84-Math.abs(x-axis)*.118+.21*Math.cos(z*.17)
  return Math.max(h,neck)
}
function ease(v:number){
  const t=Math.min(1,Math.max(0,v))
  return t*t*(3-2*t)
}
// Only the coves facing the bridge and the pale strip on the east shore.
// Wetness is a property of the selected game tide.
export function torallaSand(x:number,z:number,y:number){
  if(x< -6090||x> -5820||z<4630||z>4910||y>6)return 0
  const east=Math.min(x+5921,z-4630,4855-z)
  const south=Math.min(z-4815,x+6068,-5920-x)
  return ease(Math.max(east,south)/20)*ease((5.2-y)/2.7)
}
