// MONTERREAL=1 node scripts/qa/rande-referencias.mjs /tmp/monterreal baiona bateria garita parapeto panos amanecer
// La vista baiona viene del archivo de las doce cámaras de la ría.
export const vistas={
  bateria:{ojo:[-9721,2.67,13028],mira:[-9860,17,13173],fov:19,luz:'noon'},
  garita:{ojo:[-9824,2.67,13096],mira:[-9841,19.5,13171],fov:18,luz:'noon'},
  // En los tres encuadres de estudio mueve solo el ojo a tierra y
  // conserva el Oceanis en el agua, fuera del campo de la cámara.
  parapeto:{ojo:[-9860,27.8,13169],mira:[-9830,25.5,13169],barco:[-9920,13040],fov:27,luz:'noon'},
  panos:{ojo:[-9945,2.67,13011],mira:[-10049,25,13070],fov:22,luz:'noon'},
  amanecer:{ojo:[-9824,2.67,13096],mira:[-9841,19.5,13171],fov:18,luz:'dawn'},
  // El talud hacia la garita desde el ángulo oeste, con SIZE=960x640.
  ladera:{ojo:[-10050,36.4,13055],mira:[-9830,35.7,13180],barco:[-10055,12925],fov:34,luz:'noon'},
  // Vista de estudio desde la terraza, con SIZE=960x1440. La orientación
  // de la foto se estima siguiendo la moldura hacia la garita del este.
  terraza:{ojo:[-9879.8,27.6,13170.2],mira:[-9830,25.3,13167.3],barco:[-9920,13040],fov:51.5,luz:'noon'}
}
