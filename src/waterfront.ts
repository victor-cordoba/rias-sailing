// PNOA 5-3, 4 m/px. Centre of the front edge from (315,750) to
// (429,665). Along is positive NE and inland positive SE, in metres.
const span=Math.hypot(114,85)
export const front={x:4*372-1536,z:4*707.5-2560,angle:Math.atan2(85,114)}
export function onQuay(along:number,inland:number){
  return {x:front.x+(114*along+85*inland)/span,z:front.z+(114*inland-85*along)/span}
}

export function quayHeight(x:number,z:number,elevation:number){
  if(elevation<=0)return elevation
  const east=x-front.x,south=z-front.z
  const u=(114*east-85*south)/span,d=(85*east+114*south)/span
  // Clip the NE corner to the transverse wall as well. The four mooring
  // dolphins are supported by their own columns beyond this line.
  if(u>260&&u<=308&&d>=-42&&d<=60){
    return Math.min(elevation,Math.max(-5,.6*Math.min(d-1.5,276-u)))
  }
  if(Math.abs(u)>274||d< -42||d>10)return elevation
  // Remove the sloping fringe seaward of the constructed face. The
  // negative part is a render skirt only. Feather the unmodified SW end.
  const taper=1.25*Math.max(0,Math.abs(u)-262)
  return Math.min(elevation,Math.max(-5,.6*(d-1.5+taper)))
}
