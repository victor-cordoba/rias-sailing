// Mismo encuadre de 960 por 640 en la arcilla de Blender y en el simulador.
// En la cuadrícula local del puente, +X va hacia Chapela y +Z hacia Vigo.
import {rande} from '../../src/navigation.ts'
import {dolphins} from '../../src/rande-balizas-site.ts'

export const cameras={
  // Aproximación a la foto de juantiagues del 22/6/2014, antes de la
  // ampliación. Solo para SIZE=960x720 (25 mm equivalentes, formato 4:3).
  'contraluz-sur':{ojo:[26.96,2.42,-60],mira:[200,66.25,4.22],fov:54.88},
  bajo:{ojo:[79,2.42,-3],mira:[202,32,0],fov:44},
  // Mirada al hueco entre la zapata y la defensa este desde el lado del vano.
  huella:{ojo:[-141,7.6,-28.5],mira:[-188,1.6,-25.5],fov:39},
  canal:{ojo:[-157,2.42,-29.5],mira:[-198,1.85,-27.8],fov:48},
  traves:{ojo:[-94,2.42,91],mira:[-185,3,2],fov:26},
  esquina:{ojo:[-158,10.2,31.5],mira:[-179.4,2.3,40.6],fov:32},
  coronacion:{ojo:[-171.65,5.55,46.95],mira:[-176.82,3.78,41.66],fov:38},
  'marca-norte':{ojo:[-168.1,5.93,44.97],mira:[-176.67,5.34,38.08],fov:25},
  'marca-sur':{ojo:[187.65,2.42,45.12],mira:[201.31,4.2,40.68],fov:32},
  'marca-escala':{ojo:[-199,2.4,-53.6],mira:[-187,2.86,-45.3],fov:34},
  'marca-entrada':{ojo:[6,2.42,455],mira:[6,15,35],fov:41}
}
const a=rande.bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
const world=([x,y,z])=>[rande.x+x*s+z*c,y,rande.z-x*c+z*s]
export const vistas=Object.fromEntries(Object.entries(cameras).map(([key,view])=>{
  const ship=world([view.ojo[0]+(view.ojo[0]<0?1:-1)*18,0,view.ojo[2]])
  return [key,{luz:'noon',segundos:27,mar:.35,desde:175,viento:4.2,
    ojo:world(view.ojo),mira:world(view.mira),fov:view.fov,barco:[ship[0],ship[2]]}]
}))

// Con ESPEJO=1 también existe una vista llamada «canal» en medio del
// vano. Proporcionar un nombre estable al hueco de Domaio en las dos series.
vistas['hueco-domaio']=vistas.canal
// Misma distancia y lente a cada cara. Mirar ligeramente por debajo
// del agua para que el reflejo y el propio hormigón compartan el plano.
for(const {x,z,id} of dolphins){
  const dx=30*Math.sign(x),dz=12*Math.sign(z)
  const [bx,,bz]=world([x-1.8*dx,0,z+1.8*dz])
  vistas['espejo-'+id.toLowerCase()]={luz:'afternoon',segundos:27,mar:.16,desde:175,viento:1.92,
    ojo:world([x-dx,2.42,z+dz]),mira:world([x,-1,z]),fov:35,barco:[bx,bz]}
}

for(const id of ['norte','sur','entrada']){
  const base=vistas['marca-'+id]
  vistas['centelleo-'+id]={...base,luz:'night',segundos:27.12}
  vistas['eclipse-'+id]={...base,luz:'night',segundos:27.62}
}
vistas['contraluz-sur']={...vistas['contraluz-sur'],luz:'afternoon',marea:0}
vistas['marca-sol']={...vistas['marca-norte'],luz:'sunset'}
