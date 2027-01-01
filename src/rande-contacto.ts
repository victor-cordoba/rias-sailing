import {BufferAttribute,type BufferGeometry,type Mesh,type MeshStandardNodeMaterial,type Scene} from 'three/webgpu'
import {attribute,mul,positionView,smoothstep} from 'three/tsl'
import type {Grid} from './height-field.ts'
import type {Home} from './homes.ts'
import {randeVillage} from './rande-arbolado.ts'

type Cell={list:Home[]}
type Bank={cells:Map<Cell,Home[]>,ground?:{grid:Grid,field:BufferAttribute}}
const banks=new WeakMap<Scene,Bank>()
const clear=8

// La cal pierde luz junto al arranque. El granito del zócalo y la chapa
// tienen su propio acabado. Conservar la etiqueta del material en alfa.
export function randePlinth(p:Home,wall:number[],ground:number,low:number,eaves:number,corners:number[]){
  if(wall[3]!==255||!randeVillage(p.x,p.z))return
  const [r,g,b,kind]=wall,light=(r+2*g+b)/(4*255)
  const contact=(.20+.20*light)*Math.min(1,6/(eaves-ground))
  return corners.map(y=>{
    // La cara entera se interpola entre la base enterrada y el alero.
    // Compensar la parte oculta para igualar el tono al nivel de la calle.
    const visible=Math.max(1,eaves-Math.max(ground,y))
    const gain=1-Math.min(.64,contact*(eaves-low)/visible)
    return [Math.round(r*gain),Math.round(g*gain),Math.round(b*gain),kind]
  })
}

function bank(scene:Scene){
  let row=banks.get(scene)
  if(!row)banks.set(scene,row={cells:new Map()})
  return row
}

// Distancia con signo en planta. Se interpola antes de suavizar el borde,
// de modo que la sombra sigue la orientación de la fachada en cada triángulo.
function draw({cells,ground}:Bank){
  if(!ground)return
  const {grid:{x0,z0,width,rows,step},field}=ground
  const dst=field.array
  dst.fill(clear)
  for(const homes of cells.values())for(const p of homes){
    const c=Math.cos(p.a),s=Math.sin(p.a),r=Math.hypot(p.w,p.d)/2+clear
    const lo=Math.max(0,Math.ceil((p.x-x0-r)/step)),hi=Math.min(width-1,Math.floor((p.x-x0+r)/step))
    for(let j=Math.max(0,Math.ceil((p.z-z0-r)/step));j<rows&&z0+j*step<=p.z+r;j++){
      const dz=z0+j*step-p.z
      for(let i=lo;i<=hi;i++){
        const dx=x0+i*step-p.x,u=Math.abs(dx*c+dz*s)-p.w/2,v=Math.abs(dz*c-dx*s)-p.d/2
        const k=i+j*width
        const gap=Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v))
        dst[k]=Math.min(dst[k],gap)
      }
    }
  }
  field.needsUpdate=true
}

// Cada celda entrega las casas que han pasado el descarte del puerto.
// Puede llegar antes que el terreno y puede rehacerse al volver a la ría.
export function randeHouses(scene:Scene,cell:Cell){
  const homes=cell.list.filter(p=>randeVillage(p.x,p.z))
  const previous=banks.get(scene)?.cells.get(cell)
  if(!homes.length&&!previous)return
  if(previous&&previous.length===homes.length&&homes.every((p,i)=>p===previous[i]))return
  const row=bank(scene)
  if(homes.length)row.cells.set(cell,homes)
  else row.cells.delete(cell)
  draw(row)
}

export function randeContact(scene:Scene,grid:Grid,mesh:Mesh<BufferGeometry,MeshStandardNodeMaterial>){
  const row=bank(scene),field=new BufferAttribute(new Float32Array(grid.width*grid.rows),1)
  row.ground={grid,field}
  draw(row)
  mesh.geometry.setAttribute('wallDistance',field)
  // La oclusión se desvanece antes de que el detalle de casas y terreno cambie.
  const close=smoothstep(1450,2500,positionView.length()).oneMinus()
  const shade=smoothstep(0,5.8,attribute('wallDistance','float')).oneMinus().mul(close).mul(.50)
  mesh.material.colorNode=mul(mesh.material.colorNode!,shade.oneMinus())
}
