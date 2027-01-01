import {cangasHead,dikeCangas} from './cangas.ts'

// En la PNOA el morro termina en roca. La señal 04840 está 9,7 m más
// al sur. Conservar su posición en la carta y dejar sin declarar la
// altura focal real. Y solo sitúa la óptica del modelo sobre el paseo.
const offset=9.7
const {c,s}=dikeCangas[1]
export const landingY=3.50
export const lightCangas={x:cangasHead.x,z:cangasHead.z+offset,y:landingY+6}
export const lanternAccess={
  fromEnd:-s*offset,across:c*offset,half:1.73,outer:.90,angle:Math.atan2(-s,c)
}
