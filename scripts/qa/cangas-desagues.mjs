// DESAGUES=1 SIZE=960x640 node scripts/qa/rande-referencias.mjs /tmp/desagues cantil norte media llena
// Cotas relativas al plano de referencia del simulador. Solo cambia la
// altura del mar entre las tres vistas de la salida norte.
const base={ojo:[-4777.6,1.55,-1556.4],mira:[-4781.42,.84,-1558.49],fov:24.6,luz:'mist',segundos:27,marea:0}
export const vistas={
  cantil:{...base,ojo:[-4754.9,2.1,-1547.2],mira:[-4781.98,2.25,-1549.25],fov:32},
  rasante:{...base,ojo:[-4775,1.75,-1563],mira:[-4781.28,1.1,-1556],fov:34},
  norte:base,
  avance1:{...base,segundos:27.1},
  avance2:{...base,segundos:27.2},
  avance3:{...base,segundos:27.3},
  media:{...base,marea:.65},
  llena:{...base,marea:1.2},
  lluvia:{...base,luz:'storm'},
  oscuro:{...base,luz:'night'}
}
