// Banderas de la portada. Cada una corresponde a una parte real del arranque:
// la primera sale con la página y las demás, cuando su parte ha terminado.
let next=0

/** Suelta las banderas hasta la número `count`, de una en una. */
export function hoist(count:number){
  const now=performance.now()
  document.querySelectorAll<HTMLElement>('#hoist i:not(.up)').forEach((flag,i,rest)=>{
    if(i>=count-(7-rest.length))return
    next=Math.max(now,next+130)
    flag.style.setProperty('--wait',Math.round(next-now)+'ms')
    flag.classList.add('up')
  })
}

/** Deja pintar un fotograma antes de seguir. En segundo plano no espera. */
export function painted(){
  return new Promise<void>(resolve=>{
    if(document.hidden){resolve();return}
    const limit=setTimeout(resolve,60)
    requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(limit);resolve()}))
  })
}
