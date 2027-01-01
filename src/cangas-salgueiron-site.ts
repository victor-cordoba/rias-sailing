// U positivo hacia la ría, V creciente hacia Frigoríficos. La fachada
// avanza cuatro metros sobre la pendiente de la malla de 8 m. Todo el
// canto del muelle sigue en tierra, sin añadir contactos a la navegación.
export const peirao={x:-4789.6,z:-1569,angle:-.222,face:4.07,edge:7.25,
  north:-37,south:61,floor:4.85,half:5.32,house:20.15,shed:15.8}
const c=Math.cos(peirao.angle),s=Math.sin(peirao.angle)

// La tesela de rocas confunde los cambios de cota del muelle con
// afloramientos. Recortar sólo el centro bajo un edificio o su delantal.
export function insideSalgueiron(x:number,z:number){
  const dx=x-peirao.x,dz=z-peirao.z
  const v=dx*s+dz*c
  if(v<peirao.north||v>peirao.south)return false
  const u=dx*c-dz*s
  const depth=Math.abs(v)<=peirao.half?peirao.house:peirao.shed
  return u>=peirao.face-depth&&u<=peirao.edge
}
