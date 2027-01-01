import type {Home} from './homes.ts'

type Cell={x:number,z:number,list:Home[],mesh?:unknown}
type Height=(x:number,z:number)=>number

// Dos zonas solapadas. La primera cubre la travesía de Vigo a Cangas
// y la segunda el estrecho de Rande y la ensenada de San Simón.
export const vigoCrossing=(x:number,z:number)=>
  (x+1800)**2+(z+1350)**2<5400**2||(x-5580)**2+(z+5100)**2<4400**2

// Una sola malla por actualización. Se adelantan como máximo cuatro
// celdas al entrar en la ría o al cambiar de posición. Las dos primeras
// tienen poco trabajo y solo una puede ser de manzanas muy densas.
const limits=[384,384,960,576]
const maxSize=Math.max(...limits)
export function shoreOrder(height:Height,large:(p:Home)=>boolean,span:number){
  let east=Infinity,south=Infinity,turn=0,promoted=0,lastX=0,lastZ=0
  const scores=new WeakMap<Home[],number>()
  function frontage(list:Home[]){
    const cached=scores.get(list)
    if(cached!==undefined)return cached
    let area=0,count=0
    for(const p of list)if(large(p)){
      // Área de fachada estimada sin depender del giro de la casa.
      area+=p.h*Math.sqrt(p.w*p.d)
      count++
    }
    // Exigir dos docenas de edificios visibles a distancia evita dar
    // prioridad a una nave aislada. Preparar el barrio entero cuesta más.
    const score=count>=24?area/Math.sqrt(list.length):0
    scores.set(list,score)
    return score
  }
  return (cells:Cell[],x:number,z:number,detail:number,reach:number)=>{
    if(!vigoCrossing(x,z)){east=Infinity;return 0}
    if(!cells.length||cells[0].mesh)return 0
    if((cells[0].x-x)**2+(cells[0].z-z)**2>=reach**2)return 0
    if((x-east)**2+(z-south)**2>span**2){
      east=x;south=z;turn=promoted=0;lastX=lastZ=0
    }
    if(turn>=limits.length*4||++turn%4)return 0
    const limit=limits[turn/4-1]
    let best=0,index=0,available=0
    // Las celdas sin malla ya vienen ordenadas por distancia.
    for(let i=1;i<cells.length;i++){
      const cell=cells[i]
      if(cell.mesh)break
      const dx=cell.x-x,dz=cell.z-z,d=Math.hypot(dx,dz)
      if(d>=reach)break
      if(d<detail||cell.list.length>maxSize)continue
      const area=frontage(cell.list)
      if(!area)continue
      // La máscara marina distingue una orilla al otro lado del agua
      // de un barrio detrás del puerto. No se usa como sonda.
      let sea=0
      for(let k=2;k<=6;k++)if(height(x+dx*k/8,z+dz*k/8)<=0)sea++
      if(sea<3)continue
      available++
      if(cell.list.length>limit)continue
      // Repartir los primeros edificios entre sectores del horizonte.
      const same=(dx*lastX+dz*lastZ)>d*Math.cos(Math.PI/6)
      const priority=area*sea*sea/(d*Math.sqrt(d))*(same ? .2 : 1)
      if(priority>best){best=priority;index=i}
    }
    // En un estrecho hay menos costa lejana. Adelantar solo una de
    // cada tres candidatas deja sitio a las aldeas de la orilla próxima.
    if(available<=2*promoted)return 0
    if(index){
      const dx=cells[index].x-x,dz=cells[index].z-z,d=Math.hypot(dx,dz)
      lastX=dx/d;lastZ=dz/d
      promoted++
    }
    return index
  }
}
