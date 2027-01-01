// Ritmos aproximados a partir de las sombras PNOA y de la ficha de Thorn.
// Ver docs/revisiones/rande-vehiculos/calzada. Metros desde la rasante.
export const mastLight={z:7.49,y:11.23,origin:11.4,central:45,intervals:7,access:50}
export const lowLight={z:14.89,y:.9,pitch:10}

export function streetLamps(span:(x:number,z:number,y:number)=>void){
  const {origin,intervals,central,access,z,y}=mastLight
  for(let i=-16;i<=16;i++){
    const d=Math.abs(i)
    const x=origin+Math.sign(i)*(Math.min(d,intervals)*central+Math.max(d-intervals,0)*access)
    span(x,-z,y)
    span(x,z,y)
  }
}
