// Mismo encuadre de 960 por 640 en la arcilla de Blender y en el simulador.
// En la cuadrícula local del puente, +X va hacia Chapela y +Z hacia Vigo.
import {rande} from '../../src/navigation.ts'

export const cameras={
  bajo:{ojo:[79,2.42,-3],mira:[202,32,0],fov:44},
  traves:{ojo:[-94,2.42,91],mira:[-185,3,2],fov:26},
  esquina:{ojo:[-158,10.2,31.5],mira:[-179.4,2.3,40.6],fov:32},
  coronacion:{ojo:[-171.65,5.55,46.95],mira:[-176.82,3.78,41.66],fov:38}
}
const a=rande.bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
const world=([x,y,z])=>[rande.x+x*s+z*c,y,rande.z-x*c+z*s]
export const vistas=Object.fromEntries(Object.entries(cameras).map(([key,view])=>{
  const ship=world([view.ojo[0]+(view.ojo[0]<0?1:-1)*18,0,view.ojo[2]])
  return [key,{luz:'noon',segundos:27,mar:.35,desde:175,viento:4.2,
    ojo:world(view.ojo),mira:world(view.mira),fov:view.fov,barco:[ship[0],ship[2]]}]
}))
