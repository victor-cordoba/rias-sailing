// Los mismos contactos que dibujan el roción, sin sondear otra vez la ola.
type Touch={time:number,strength:number}
type Motion={impacts:readonly Touch[],sterns:readonly Touch[]}
export type WaveContact={time:number,bow:number,stern:number}

export function waveReport(){
  let previous:Motion|undefined,first=-1,last=-1,contact:WaveContact|undefined
  function observe(time:number,ride?:Motion){
    if(previous===ride&&time===last)return
    // Dejar que se asiente el casco al aparecer en la mar.
    if(previous!==ride||time<last||time-last>1)first=time
    previous=ride
    last=time
    contact=undefined
    if(!ride||time-first<.1)return
    const bow=ride.impacts[0],stern=ride.sterns[0]
    const a=bow?.time===time?bow.strength:0,b=stern?.time===time?stern.strength:0
    if(a>0||b>0)contact={time,bow:a,stern:b}
  }
  return {observe,read:()=>contact}
}

// Dos ganancias sobre el agua grave y la espuma existentes. Ambas viajan
// con el casco, también en el envío de los retornos bajo el tablero.
export function waveGain(ctx:BaseAudioContext){
  const body=ctx.createGain(),spray=ctx.createGain()
  let previous=NaN
  function pulse(gain:AudioParam,amount:number,attack:number,release:number){
    const now=ctx.currentTime
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(1+amount,now,attack)
    gain.setTargetAtTime(1,now+attack*3,release)
  }
  function update(time:number,active:boolean,contact?:WaveContact){
    const fresh=time!==previous
    previous=time
    if(!active||!fresh||!contact||contact.time!==time)return
    const {bow,stern}=contact
    if(!Number.isFinite(bow+stern)||Math.max(bow,stern)<=0)return
    // En proa domina el golpe grave, en popa queda un derrame más blando.
    pulse(body.gain,Math.min(.6,Math.max(.88*bow,.38*stern)),.009,.085)
    pulse(spray.gain,Math.min(.75,Math.max(.83*bow,.79*stern)),.018,.155)
  }
  function clear(){
    for(const gain of [body.gain,spray.gain]){
      gain.cancelScheduledValues(ctx.currentTime)
      gain.setValueAtTime(1,ctx.currentTime)
    }
  }
  return {body,spray,update,clear}
}
