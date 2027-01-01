// ESPEJO=1 CALIDAD=2 SIZE=960x540 node scripts/qa/rande-referencias.mjs /tmp/espejo canal pila
// Sobre el eje navegable, hacia San Simón, con la cota de una cámara
// de cubierta. La sombra solar se desplaza a estribor en la toma de tarde.
// Miramos el recorte de la superficie donde se debería deshacer la imagen
// oscura del acero. El hueco entre los apoyos debe enseñar agua y cielo.
import {rande,halfSpan} from '../../src/navigation.ts'

const {x,z,bearing}=rande
const a=bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
const xyz=(u,h,v)=>[x+s*u+c*v,h,z-c*u+s*v]
const stem=(u,v,turn,rise,fov)=>({
  luz:'afternoon',segundos:27,mar:.16,desde:175,viento:1.92,
  ojo:xyz(u,2.42,v),mira:xyz(turn,rise,0),fov,barco:[x+s*u+c*(v+24),z-c*u+s*(v+24)]
})
const canal=stem(0,123,0,0,52)
const pila=stem(-halfSpan+23,123,-halfSpan,1,42)
const rasante=stem(-halfSpan+60,62,-halfSpan,1,43)
export const vistas={
  canal,pila,rasante,
  // Por debajo del eje del tablero, vista en dirección a Chapela.
  eje:{...canal,luz:'noon',mar:.35,viento:4.2,ojo:xyz(70,2.42,0),mira:xyz(halfSpan,36,0),fov:54,barco:[x+46*s,z-46*c]},
  pierna:{...canal,luz:'noon',mar:.35,viento:4.2,ojo:xyz(70,2.42,0),mira:xyz(halfSpan,-6,0),fov:38,barco:[x+46*s,z-46*c]},
  ocaso:{...canal,luz:'sunset'},
  revuelto:{...pila,mar:1.2,viento:14.4},
  oscuro:{...pila,luz:'night'},
  niebla:{...pila,luz:'fog'},
  cimbra:stem(-halfSpan+17,16,-halfSpan,-8,49),
  espalda:stem(75,-162,halfSpan,4,40),
  timon:{puesto:'rueda',barco:[x+c*166,z+s*166],rumbo:bearing-90,luz:'afternoon',viento:10,desde:175,escota:39},
}
