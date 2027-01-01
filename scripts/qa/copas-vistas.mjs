// Arbolado desde el aire, en picado y con la cámara inclinada. Con COPAS=1.
const base={luz:'noon',segundos:27,mar:.35,desde:175,viento:4.2,marea:0}
export const vistas={
  'copas-picado':{...base,ojo:[5618,150,-4494.25],mira:[5618,12,-4494.8],fov:50,barco:[5700,-4665]},
  'copas-oblicua':{...base,ojo:[5760,95,-4700],mira:[5600,14,-4480],fov:45,barco:[5700,-4665]}
}
