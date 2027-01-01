import {readFile} from 'node:fs/promises'

const points=JSON.parse(await readFile(new URL('../../docs/pruebas/bajo-rande/puntos.json',import.meta.url),'utf8'))
export const views={
  'nautico-cangas':points['nautico-cangas'],
  'cangas-vigo':points['cangas-vigo'],
  norte:{ojo:[-4447.24,4.8,-2086.77],mira:[-4341.90,1,-1805.88],fov:13.69,luz:'noon'},
  redondela:{ojo:[5558.26,2.67,-4933.49],mira:[8410,23,-4040],fov:36,luz:'noon'}
}
export const marks=[4,16,24,60,144]
export function station({ojo,mira,fov}){
  const bearing=Math.atan2(mira[0]-ojo[0],mira[2]-ojo[2]),dx=Math.sin(bearing),dz=Math.cos(bearing)
  return {x:ojo[0]-60*dx,z:ojo[2]-60*dz,dx,dz,half:1.5*Math.tan(fov*Math.PI/360)}
}
