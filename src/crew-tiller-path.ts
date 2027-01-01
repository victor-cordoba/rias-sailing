import {at,dot,length,minus,mix,plus,smooth,unit,type Frame,type V} from './crew-frames.ts'

// The hand on the knee comes round the outside of the thigh before
// taking the shaft. Both hands hold it for an instant at mid-crossing.
export const takeTiller=(band:number)=>smooth(-.82,-.02,band)

// Aim first for the lap, then slide the hands back along the tube to
// pass behind the hips. Keep the seated end points at full reach.
export function passTiller(wish:V,idle:Frame,base:V,side:number,near:number,shift:number){
  const lap=at(idle,-.03*side,.44-.09*near,-.27-.17*near)
  const lower=smooth(.5,1,shift)
  const rear:V=[idle.p[0]-.5*side,base[1]+.3-.12*lower,idle.p[2]+.16+.14*lower]
  return mix(mix(wish,lap,smooth(0,.48,shift)),rear,shift)
}

// When the hinge is very close to the back, just pushing an intersecting
// segment away from the spine can send it to the opposite side one frame
// later. Guide the whole extension towards the hinge side of a plane
// tangent to the trunk. Ease off once the shaft is behind the back.
// The exact trunk and head clearances are still tested afterwards.
export function guideTiller(u:V,base:V,body:Frame,span:number,shift:number,crossHeel:number){
  if(shift<=0)return u
  const along=Math.min(.546,Math.max(0,dot(minus(base,body.p),body.y)))
  const outward=minus(base,plus(body.p,body.y,along)),normal=unit(outward)
  // When the heel persists across the tack the sailor can lean
  // straight into the tube. Lift it before projecting onto a tangent.
  // Otherwise the vanishing tangent can reverse from up to down.
  const inward=dot(u,normal),height=u[1]-inward*normal[1]
  const lift=Math.max(0,.19-height)*smooth(0,.2,shift)*smooth(-.66,-.94,inward)*smooth(2,6,crossHeel)
  if(lift>0)u=unit(plus(u,[0,1,0],lift))
  const current=dot(u,normal)
  const limit=(.21-length(outward))/span*(1+.5*smooth(.4,1,shift))
  if(current>=limit)return u
  const bound=current+(limit-current)*smooth(.1,.75,shift)
  const tangent=unit(plus(u,normal,-current))
  return plus(plus([0,0,0],normal,bound),tangent,Math.sqrt(1-bound*bound))
}
