// Outer corners picked from PNOA. Along the front U increases eastwards,
// D is the distance inland, measured from the south-facing quay.
export const domaio={x:4794,z:-5156,angle:Math.PI+.08}
const c=Math.cos(.08),s=Math.sin(.08)
export function apronPoint(u:number,d:number){
  return {x:domaio.x+u*c+(47-d)*s,z:domaio.z-u*s+(47-d)*c}
}

export function apronHeight(x:number,z:number,h:number){
  if(h<=0||x<4700||x>4932||z< -5224||z> -5064)return h
  const east=x-domaio.x,south=z-domaio.z
  const u=east*c-south*s,d=47-east*s-south*c
  if(u< -89||u>121||d< -24||d>94)return h
  // Clip the apron and blend into the shorter platform immediately east.
  // The negative part closes triangles below the water and is not depth.
  const inside=Math.max(Math.min(d-1.5,75.5-u),d-19+Math.max(0,u-100)*.7)
  const cap=Math.abs(u)<=77&&d<=86?3.38:h
  return Math.min(h,cap,Math.max(-5,inside*.6))
}
