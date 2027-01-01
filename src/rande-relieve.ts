import type {Grid} from './height-field.ts'

// Huella aislada del MDT05 de Work junto a la pila de Domaio. El vuelo
// PNOA de 2023 muestra agua entre la calzada y la defensa oriental.
// Por fila, Z, primer X y cotas originales consecutivas en metros.
type Row=readonly [number,number,readonly number[]]
const close:Row[]=[
  [-5136,5592,[1,1]],
  [-5128,5584,[2,4,2]],
  [-5120,5584,[4,7,3]],
  [-5112,5576,[1,4,7,5,2,1]],
  [-5104,5584,[2,4,4,3,1]],
  [-5096,5584,[1,1,1,1]]
]
const far:Row[]=[[-5120,5568,[1,2]],[-5088,5600,[1]]]

function footprint(g:Grid,rows:Row[]){
  if(g.source!=='mdt'||g.surface===g.land)return
  const cells:number[]=[]
  for(const [z,x,heights] of rows){
    let k=(z-g.z0)/g.step*g.width+(x-g.x0)/g.step
    for(const h of heights){
      if(g.land[k]!==h||g.surface[k]!==h)return
      cells.push(k++)
    }
  }
  // En una nueva malla, conservar cualquier conexión con la costa.
  // Estos son los seis vecinos de cada vértice en los triángulos VIG1.
  const w=g.width,edges=[-1,1,-w,w,1-w,w-1]
  for(const k of cells)for(const d of edges){
    if(g.surface[k+d]>0&&!cells.includes(k+d))return
  }
  return cells
}

export function randeWater(base:Grid,patches:readonly Grid[]){
  if(base.step!==32||base.x0!==-22016||base.z0!==-14848)return
  const coarse=footprint(base,far)
  if(!coarse)return
  const patch=patches.find(p=>p.contains(5592,-5112))
  if(patch){
    if(patch.step!==8||patch.x0!==4320||patch.z0!==-6176)return
    const detail=footprint(patch,close)
    if(!detail)return
    for(const k of detail)patch.surface[k]=-2
  }
  // Solo el cierre bajo el agua que usa VIG1. Se conserva land. Los
  // contactos de la zapata y las defensas corresponden a su geometría.
  for(const k of coarse)base.surface[k]=-2
}
