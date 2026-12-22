// Two arms traced on the PNOA harbour crop. Local X east and Z south.
// Outboard is positive on both legs, from the town towards the beacon.
export const bend={x:-4474,z:-1600}
export const cangasHead={x:-4318,z:-1811}
function span(a:{x:number,z:number},b:{x:number,z:number}){
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  return {a,b,length,c:dx/length,s:dz/length}
}
export const dikeCangas=[span({x:-4773,z:-1620},bend),span(bend,cangasHead)]

export function alongDike(i:number,u:number,d:number){
  const {a,c,s}=dikeCangas[i]
  return {x:a.x+u*c-d*s,z:a.z+u*s+d*c}
}

// Remove the low raster ridge where it hides the modelled rock armour.
// Keep the broad apron inside the elbow and the junction with the shore.
// The arm itself has a solid core and collision discs. Negative values
// close the display mesh under the sea, they are not depth estimates.
export function dikeHeight(x:number,z:number,h:number){
  if(h<=0||h>4||x< -4720||x> -4288||z< -1832||z> -1576)return h
  for(const {a,c,s,length} of dikeCangas){
    const u=(x-a.x)*c+(z-a.z)*s,d=(z-a.z)*c-(x-a.x)*s
    const inside=a===bend?15:u>222?10:31
    if(u>=-13&&u<=length+17&&d>=-inside&&d<=23)return -3
  }
  return h
}
