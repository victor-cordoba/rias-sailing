// Resolución que se ajusta sola. Solo mira el tiempo entre fotogramas: si el
// móvil va justo baja un escalón y, cuando sobra, prueba a recuperarlo.
export const shares=[1,.85,.72,.62] as const
const slow=1000/27,fast=1000/48,stall=250,window=45

export type Pace={
  /** Un fotograma dibujado. Devuelve el escalón nuevo si hay que cambiar. */
  tick(now:number):number|undefined
  reset(level?:number):void
  readonly level:number
}
export function quantile(sorted:readonly number[],q:number){
  if(!sorted.length)return 0
  return sorted[Math.min(sorted.length-1,Math.floor(q*sorted.length))]
}

export function pace(top:number):Pace{
  let level=0,last=-1,calm=0,settle=0,wait=8000,raised=-Infinity,gaps:number[]=[]
  function reset(next=level){
    level=next
    last=-1
    calm=0
    settle=0
    gaps=[]
  }
  function move(next:number,now:number){
    level=next
    calm=0
    gaps=[]
    // Los primeros fotogramas tras cambiar de tamaño no cuentan.
    settle=now+900
    return level
  }
  function tick(now:number){
    const gap=now-last
    const first=last<0
    last=now
    // Un parón largo es una carga o un cambio de pestaña, no falta de fuerza.
    if(first||gap>stall||now<settle)return
    gaps.push(gap)
    if(gaps.length<window)return
    const typical=quantile(gaps.sort((a,b)=>a-b),.6)
    const span=gaps.reduce((a,b)=>a+b,0)
    gaps=[]
    if(typical>slow){
      calm=0
      if(level>=top)return
      // Lo acabamos de subir y no aguanta: tardar más en volver a probar.
      if(now-raised<20000)wait=Math.min(240000,wait*4)
      return move(level+1,now)
    }
    calm=typical<fast?calm+span:0
    if(level&&calm>=wait){
      raised=now
      return move(level-1,now)
    }
  }
  return {tick,reset,get level(){return level}}
}
