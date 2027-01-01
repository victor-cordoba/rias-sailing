// En el mar, después de cruzar el estrecho. Las dos primeras posiciones
// se comparan con fotos reales del cargadero y la tercera con la ortofoto.
const base={luz:'noon',segundos:27,mar:.35,desde:175,viento:4.2,marea:0}
export const vistas={
  'aleman-costado':{...base,ojo:[5860,2.67,-4600],mira:[5621,14,-4509],fov:17},
  'aleman-entrada':{...base,ojo:[5700,2.42,-4665],mira:[5618,16,-4495],fov:18},
  'aleman-vuelo':{...base,ojo:[5618,86,-4494.25],mira:[5618,12,-4494.8],fov:37,barco:[5700,-4665]},
  'aleman-bote':{...base,ojo:[5655,1.65,-4554],mira:[5619,15,-4501],fov:37},
  'aleman-tarde':{...base,ojo:[5700,2.42,-4665],mira:[5618,16,-4495],fov:18,luz:'sunset'}
}
