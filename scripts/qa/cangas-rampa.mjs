// RAMPA=1 REVOCOS=1 SIZE=960x640 node scripts/qa/rande-referencias.mjs /tmp/rampa saliente rampa vuelo
// Las tres vistas cercanas arrancan a 2,10 m sobre la marea cero.
// En pleamar se elevan el mar y los ojos la misma distancia.
const base={luz:'mist',segundos:27,marea:0}
const rampa={...base,ojo:[-4764,2.1,-1528],mira:[-4787,2.3,-1529],fov:31}
export const vistas={
  saliente:{...base,ojo:[-4750,2.1,-1536],mira:[-4785,2.8,-1542],fov:42},
  rampa,
  vuelo:{...base,ojo:[-4770.5,2.1,-1540],mira:[-4782.5,2.7,-1545.8],fov:38},
  pleamar:{...rampa,ojo:[-4764,3.3,-1528],marea:1.2},
  // Ojo de peirao y rayo que cruza (500,1040) en la foto de 1882 × 1255.
  // Mismo ancho angular que la zona de 1000 píxeles del recorte.
  cantil:{...base,ojo:[-4608.1,5.3,-1600],mira:[-4789.478,2.474,-1534.099],fov:7.2241}
}
