import type {Logbook} from './logbook.ts'
import {watchTime} from './regatta.ts'

// Mandos de la repetición. Mientras está abierta, el juego sigue en pausa.
const speeds=[.25,.5,1,2,4]
export function replayBar(log:Logbook,{show,leave}:{show:(at:number)=>void,leave:()=>void}){
  const el=(id:string)=>document.getElementById(id)!
  const bar=el('replay'),play=el('replay-play') as HTMLButtonElement,rate=el('replay-rate') as HTMLButtonElement
  const track=el('replay-track') as HTMLInputElement,clock=el('replay-time')
  let at=0,playing=false,speed=2,active=false
  function place(next:number){
    at=Math.max(0,Math.min(log.length,next))
    if(at>=log.length)playing=false
    track.value=String(at)
    const text=watchTime(at)+' / '+watchTime(log.length)
    if(clock.textContent!==text)clock.textContent=text
    track.setAttribute('aria-valuetext',text)
    play.textContent=playing?'Pausa':at>=log.length?'Otra vez':'Ver'
    show(at)
  }
  play.onclick=()=>{
    if(!playing&&at>=log.length)at=0
    playing=!playing
    place(at)
  }
  rate.onclick=()=>{
    speed=(speed+1)%speeds.length
    rate.textContent='×'+String(speeds[speed]).replace('.',',')
  }
  // Not oninput: main.ts claims it for every slider, and would take the helm.
  track.addEventListener('input',e=>{
    e.stopImmediatePropagation()
    playing=false
    place(+track.value)
  })
  function close(){
    if(!active)return
    active=playing=false
    bar.hidden=true
    document.body.classList.remove('replaying')
    leave()
  }
  el('replay-exit').onclick=close
  return {
    get active(){return active},
    get ready(){return log.length>=5},
    close,
    toggle(){play.click()},
    /** Starts a little back, or from the start of a race. */
    open(back=30){
      active=true
      playing=true
      bar.hidden=false
      track.max=String(log.length)
      document.body.classList.add('replaying')
      place(log.length-back)
      play.focus({preventScroll:true})
    },
    tick(dt:number){if(active&&playing)place(at+dt*speeds[speed])}
  }
}
