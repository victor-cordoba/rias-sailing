import type {BoatId} from './fleet.ts'

// Steady speed through the water with main and jib, in knots. Original
// curves for the game, shaped to resemble published J/80 ratings. They are
// not copied tables, a certified polar or a prediction for a real hull.
type Curve={
  // Asymptotic beam-reach speed and the breeze that reaches 63 % of it.
  top:number,breeze:number
  // No drive below pinch, clean flow from close. Loss at 40° and dead aft.
  pinch:number,close:number,upwind:number,aft:number
}
const curves:Record<BoatId,Curve>={
  j80:{top:7.9,breeze:5.1,pinch:23,close:39,upwind:.2,aft:.35},
  oceanis:{top:7.7,breeze:6.4,pinch:27,close:44,upwind:.2,aft:.32},
  ilca:{top:6.4,breeze:6.3,pinch:26,close:43,upwind:.27,aft:.24},
  cat16:{top:17,breeze:13.5,pinch:30,close:48,upwind:.33,aft:.33}
}
const unit=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>n*n*(3-2*n)

/** Share of the sails that draws at this true wind angle, 0 to 1. */
export function drawing(id:BoatId,twa:number){
  const {pinch,close}=curves[id]
  return smooth(unit((Math.abs(twa)-pinch)/(close-pinch)))
}
export function polarSpeed(id:BoatId,twa:number,wind:number){
  const {top,breeze,upwind,aft}=curves[id],a=Math.abs(twa)
  const shape=a<90?1-upwind*unit((90-a)/50)**1.7:1-aft*unit((a-100)/80)**1.3
  return top*(1-Math.exp(-Math.max(0,wind)/breeze))*shape*drawing(id,a)
}

/** Whole-degree true wind angle for the best progress to windward. */
export function beatAngle(id:BoatId,wind:number){
  let best=curves[id].close,gain=0
  for(let a=30;a<=60;a++){
    const vmg=polarSpeed(id,a,wind)*Math.cos(a*Math.PI/180)
    if(vmg>gain){gain=vmg;best=a}
  }
  return best
}
