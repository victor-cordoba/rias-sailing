// RESACA=1 node scripts/qa/rande-referencias.mjs /tmp/resaca resaca-NE resaca-SW
// El ojo está a 6 m y el barco a 9 m de la cara. La malla se centra
// en el barco y perdería el detalle si se moviese solo la cámara.
import {walls} from '../../src/rande-resaca.ts'

export const faces=[
  ['NW',2,34.25],['NE',10,32.375],['SW',22,27.375],['SE',30,28.375],
  ['Domaio',34,31],['Redondela',46,33.625]
]
export function point(p,d=0,u=0){
  return [p.x+p.tx*(u+p.len/2)+p.tz*d,p.z+p.tz*(u+p.len/2)-p.tx*d]
}
function view(p,segundos){
  const eye=(d,u,h)=>{
    const [x,z]=point(p,d,u)
    return [x,h,z]
  }
  return {luz:'afternoon',desde:175,viento:1.92,mar:.16,marea:0,segundos,
    ojo:eye(6,-2.8,1.2),mira:eye(.55,.65,.07),barco:point(p,9),fov:36}
}
export const vistas=Object.fromEntries(faces.map(([name,index,time])=>['resaca-'+name,view(walls[index],time)]))
// La misma cresta, un cuarto de segundo antes y después. Conservar la
// cámara y el tiempo de mar en las dos versiones del código.
for(const [name,index,time] of faces)for(const [phase,dt] of [['entra',-.25],['sale',.25]]){
  vistas['resaca-'+name+'-'+phase]=view(walls[index],time+dt)
}
