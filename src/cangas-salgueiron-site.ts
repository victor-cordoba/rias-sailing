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

// En los dos vuelos de la Xunta se ve el cruce en sombra entre las
// fachadas, sin copa. El ARB1 redondea el centro a decímetros. Corregir
// solo esa lectura del lote cercano sin volver a sortear el lejano.
export function clearSalgueironCrown({sites,distant}:{sites:{x:number,z:number}[],distant:number}){
  const i=sites.findIndex(p=>p.x===-4836.5&&p.z===-1535.7)
  if(i>=distant)sites.splice(i,1)
}
