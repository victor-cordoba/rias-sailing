import {at,dot,length,minus,mix,plus,smooth,unit,type Frame,type V} from './crew-frames.ts'
import {j80Rig} from './j80-shrouds.ts'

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

// The player can haul the boom almost amidships while crossing. As the
// extension comes up, keep it on the opposite side of a plane through
// the hinge and the outboard cap of the boom. Turn the plane aft as
// both hands pass behind the sailor. The arm can then slide back down.
export function underBoom(u:V,base:V,boom:number,shift:number){
  const angle=Math.abs(boom)
  if(!shift||shift>=1||angle>=16||!angle)return u
  // In the boom frame X is across the spar and Z points towards its end.
  const a=boom*Math.PI/180,c=Math.cos(a),s=Math.sin(a),side=Math.sign(boom)
  const h=j80Rig.tack[1]-base[1],z=base[2]-j80Rig.tack[2]
  const across=base[0]*c-z*s,aft=3.57-(base[0]*s+z*c)
  const turn=.42*smooth(.4,.91,shift)
  const n=unit([(side*c-turn*s)*h,side*across+turn*aft,(-side*s-turn*c)*h])
  // Below four degrees crossCockpit may send the sailor back to the
  // same bench. Keep guiding the tube until the boom is almost centred,
  // and spread the release over more of the return to avoid a jerk.
  const returning=smooth(5,3,angle)
  const release=smooth(.976+.024*returning,.88-.05*returning,shift)
  const weight=smooth(0,.29,shift)*release*smooth(1.23,1.04,Math.hypot(h,across))
    *smooth(0,2,angle)*smooth(16,11,angle)
  // Over the 577 mm of rise, .177 gives the spar, the foam and a
  // little over 20 mm of air when the tube stands straight up.
  const current=dot(n,u)
  if(!weight||current<=-.177)return u
  const bound=current+(-.177-current)*weight
  const tangent=unit(plus(u,n,-current))
  const v=plus(plus([0,0,0],n,bound),tangent,Math.sqrt(1-bound*bound))
  // A purely lateral correction would lift the tip too soon as the
  // sailor leaves the bench. Keep the original height or a low forward
  // sweep, easing out of it as the tube clears the back of the boom.
  const limit=Math.max(u[1],.18+.83*smooth(.02,.9,shift))
  const along=v[2]*c+v[0]*s
  if(v[1]<=limit||along>=-.12)return v
  const y=limit+(v[1]-limit)*smooth(-.62,-.12,along)
  const x=v[0]*c-v[2]*s,forward=-Math.sqrt(Math.max(0,1-x*x-y*y))
  return [x*c+forward*s,y,forward*c-x*s] as V
}
