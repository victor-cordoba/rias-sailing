// Estribo de tierra. Medidas aproximadas según vuelos de 2014 a 2024 y
// altura de objetos de la Xunta. Ver docs/revisiones/rande-aleman/medidas.md.
// La proyección local usa X al este, Z al sur. U sale al agua y V al este.
export const aleman={x:5614.78,z:-4479.51,azimuth:11.6*Math.PI/180,span:14.5,deck:22.9,
  head:31.5,gap:1.7,outer:8.2,portal:12.5} as const

const c=Math.cos(aleman.azimuth),s=Math.sin(aleman.azimuth)
export function alemanPoint(u:number,v:number){
  return {x:aleman.x+s*u+c*v,z:aleman.z-c*u+s*v}
}
export function alemanLocal(x:number,z:number){
  const dx=x-aleman.x,dz=z-aleman.z
  return {u:dx*s-dz*c,v:dx*c+dz*s}
}
