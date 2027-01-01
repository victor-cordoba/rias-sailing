import {riaBeacons} from './beacons.ts'

// Eje PNOA de 04760 y plano focal de la carta. El resto son proporciones
// escénicas de las fotos de Contando Estrelas (2010 y 2013), en metros.
// La senda sale por el SSE, hacia el píxel 440,518 del recorte PNOA 2023
// de 80 × 80 m desde E 510414, N 4677942, con 800 × 800 píxeles.
const {x,y,z}=riaBeacons.find(light=>light.code==='04760')!
const bearing=162
export const caboHome={
  x,y,z,bearing,yaw:(180-bearing)*Math.PI/180,
  deck:21.8,lip:22.4,radius:2.72,entry:1.18,
  door:21.91,lintel:24.11,belt:25.6,windows:[27.1,30.8,34.4],
  gallery:36.75,rail:1.26,antenna:39.3
} as const

// En el taller, +z sale hacia la puerta y +x sigue la fachada a la
// derecha del observador que llega por la senda. En el juego +z es sur.
const c=Math.cos(caboHome.yaw),s=Math.sin(caboHome.yaw)
export function homePoint(u:number,v:number){
  return {x:x+u*c+v*s,z:z-u*s+v*c}
}
