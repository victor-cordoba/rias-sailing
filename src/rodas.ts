// Read approximately from PNOA 1-4 at two metres per pixel. Keep the
// contact envelope, camera targets and 3D construction in the same frame.
export const quayRodas={x:-14106,z:1900,dx:-21,dz:87,width:13}
export const lightCies={x:-15386,z:3320}
export function quayAxis(fraction:number){
  const {x,z,dx,dz}=quayRodas
  return {x:x+fraction*dx,z:z+fraction*dz}
}

// Dique do Lago, read from the same PNOA crop as the landing.
export const causeway={x:-14586,z:2116,dx:-94,dz:122,width:5}
export function causewayPoint(fraction:number){
  return {x:causeway.x+fraction*causeway.dx,z:causeway.z+fraction*causeway.dz}
}
