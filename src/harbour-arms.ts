// Estimated axes of the RCN Vigo arms read from the PNOA harbour crop.
// In this crop (375,318) is local (180,96) m and a pixel covers 4 m.
// The outer arm follows the pre-existing alignment in the game.
export const outerArm={x:367,z:129,endX:618,endZ:226}
export const innerArm=[
  {x:292,z:194},{x:316,z:186},{x:344,z:180},{x:370,z:176},{x:396,z:176}
] as const

// Western promenade. PNOA crop around (378,356) and (404,341).
// The edge is oblique. Leave room to the west for the third pontoon.
export const westFace=(x:number)=>({x,z:364-.6*x})
export const promenade={
  start:westFace(192),end:westFace(296),centre:westFace(244),
  angle:Math.atan(.6),length:104*Math.hypot(1,.6)
}

export function promenadeHeight(x:number,z:number,h:number){
  if(h<=0||x<192||x>296||z<180||z>272)return h
  // Keep the triangulated seam inside the solid 8 m apron.
  return Math.min(h,Math.max(-4,.6*(z-westFace(x).z-2)))
}

// Return a negative edge vertex only in the narrow low ridges of the
// original grid. The engineered geometry carries the contact envelope.
// The joint at the eastern abutment and the dry quay are kept intact.
export function armHeight(x:number,z:number,h:number){
  if(h<=0||h>2||z<112||z>240||x<304||x>616)return h
  if(h===1&&x<=392&&z<=192&&Math.abs(z-192+.2*(x-304))<=10)return -2
  const dx=outerArm.endX-outerArm.x,dz=outerArm.endZ-outerArm.z
  const length=Math.hypot(dx,dz)
  const u=((x-outerArm.x)*dx+(z-outerArm.z)*dz)/length
  const d=((z-outerArm.z)*dx-(x-outerArm.x)*dz)/length
  return u>=0&&u<=250&&d>=-11&&d<=21?-2:h
}
