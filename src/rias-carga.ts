type Queued={at:number,attempt:number}

// La simulación puede estar en pausa. Usar el reloj real y el mismo bucle
// de la vista, sin retener escenas mediante temporizadores ni listeners.
export function shoreRetries(asked:Set<string>,near:(key:string,x:number,z:number,mag:boolean)=>boolean,
                             load:(key:string,attempt:number)=>void,
                             now=()=>performance.now(),online=()=>globalThis.navigator?.onLine!==false){
  const queue=new Map<string,Queued>()
  let x=0,z=0,mag=false
  function failed(key:string,attempt:number,response?:Response){
    if(response&&!response.ok){
      const status=response.status
      if(status<500&&status!==408&&status!==429)return false
    }
    // Dos oportunidades en esta visita. Una zona desatendida se vuelve a
    // poder pedir al regresar. Un 404 no entra en este ciclo.
    if(attempt>=2){
      queue.set(key,{at:Infinity,attempt})
      return false
    }
    const after=response?.headers?.get('Retry-After')
    const delay=after?(/^\d+$/.test(after)?1000*Number(after):Date.parse(after)-Date.now()):0
    const wait=Math.max(attempt?2800:700,Number.isFinite(delay)?delay:0)
    queue.set(key,{at:now()+wait,attempt:attempt+1})
    return true
  }
  function tick(canBuild?:()=>boolean){
    if(!queue.size)return
    const time=now()
    for(const [key,item] of queue){
      if(!near(key,x,z,mag)){
        queue.delete(key)
        asked.delete(key)
      }else if(time>=item.at){
        if(!online()||canBuild&&!canBuild())return
        queue.delete(key)
        load(key,item.attempt)
        return
      }
    }
  }
  function view(east:number,south:number,magnified:boolean){
    x=east;z=south;mag=magnified
    tick()
  }
  return {view,tick,failed}
}
