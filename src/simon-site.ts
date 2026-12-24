// Tile 7-1, resampled to 4 m/px. Point positions and the outline of the
// neck are readings of the game's PNOA mosaic, not measured pier corners.
function tile(u:number,v:number){
  return {x:6656+4*u,z:-10752+4*v}
}
export const crossing={...tile(368,884),angle:Math.atan2(14,38)}
const sa=Math.sin(crossing.angle),ca=Math.cos(crossing.angle)
export const passageWidth=5.2,passageLength=42
export function alongBridge(u:number,v:number){
  return {x:crossing.x+u*ca+v*sa,z:crossing.z-u*sa+v*ca}
}

// The 32 m grid closes the strait with two rows of low vertices. This
// narrow visual cut leaves the rest of the fused surface unchanged. Its
// submerged skirt is a game mask. The bridge remains a hard obstacle.
export function straitSurface(x:number,z:number,original:number){
  const dx=x-crossing.x,dz=z-crossing.z
  const v=Math.abs(sa*dx+ca*dz),u=Math.abs(ca*dx-sa*dz)
  if(u>120||v>=26)return original
  return Math.min(original,Math.max(-2.5,(v-15)*.56))
}

export const sanAnton=tile(357,864)
export const sanSimon=tile(370,932)
export const islesWatch={name:'Illas de San Simón',...alongBridge(-320,0),look:70,course:245}
// A handful of warm lamps at the quays, the doors and the bridge.
export const isleLamps=[[8066,-7006],[8094,-7024],[8140,-7020],[8170,-7128],[8200,-7060],[8232,-7090],[8254,-7104],[8120,-7068],[8112,-7240],[8148,-7176],[8104,-7296]] as const
