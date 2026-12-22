// North seaward edge of the terminal, from the game mosaic ria.webp.
// Fit in pixels: v ≈ 1004.34 − 0.437 (u − 1226). The 32 m coastal mesh
// lies roughly one atlas pixel seaward. Use its mean as the wall line.
// Not a surveyed terminal, berth assignment or charted approach.
export const terminal={x:-2400,z:1205,angle:Math.atan(.433),length:914,depth:38,top:5.62}
const c=Math.cos(terminal.angle),s=Math.sin(terminal.angle)
export function bouzasPoint(u:number,v:number){
  return {x:terminal.x+c*u+s*v,z:terminal.z-s*u+c*v}
}

// Limit the skirt to the underside of the constructed apron. Retain the
// entire input elevation array, also for the two end transitions.
export function apronSurface(x:number,z:number,h:number){
  if(h<=0)return h
  const dx=x-terminal.x,dz=z-terminal.z
  const u=dx*c-dz*s,v=dx*s+dz*c
  if(v< -44||v>54||Math.abs(u)>terminal.length/2+25)return h
  const taper=Math.max(0,Math.abs(u)-terminal.length/2)*.83
  return Math.min(h,5.37+.13*Math.max(0,v-26),Math.max(-9,(v-9+taper)*.42))
}

// The berth, vehicle deck and rail height are original game dimensions.
export const carrier={...bouzasPoint(-94,-17.6),angle:terminal.angle+Math.PI/2}
export const bouzasWatch={name:'Bouzas · Terminal',...bouzasPoint(-221,-914),look:148,course:246}
