import {countdown,heading,signals,watchTime,type Regatta} from './regatta'
import type {State} from './sim'
import {markInView} from './wind-dial'

export function racePanel(){
  const panel=document.getElementById('race-status')!
  const position=document.getElementById('race-rank')!
  const time=document.querySelector<HTMLTimeElement>('#race-time')!
  const arrow=document.getElementById('race-needle')!
  const restart=document.getElementById('race-restart')!,watch=document.getElementById('race-watch')!
  let paper:HTMLElement|undefined
  function celebrate(){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const burst=paper=document.createElement('div')
    burst.id='confetti'
    burst.setAttribute('aria-hidden','true')
    for(let i=0;i<38;i++){
      const piece=document.createElement('i')
      piece.style.left=(i*37%100)+'%'
      piece.style.background=['#ffc05d','#e83e42','#faf8e3','#0eb7b2'][i%4]
      piece.style.animationDelay=(i*53%690)+'ms'
      burst.append(piece)
    }
    document.body.append(burst)
    setTimeout(()=>burst.remove(),3000)
  }
  function reset(){
    paper?.remove()
    panel.hidden=restart.hidden=watch.hidden=true
    panel.classList.remove('finished')
  }
  function update(race:Regatta,s:State){
    const flag=signals(race,s),rank=race.rank(s),done=race.player.leg===4
    const elapsed=done?race.player.finish:Math.max(0,s.time-countdown)
    panel.hidden=false
    if(done&&restart.hidden)celebrate()
    restart.hidden=watch.hidden=!done
    panel.classList.toggle('finished',done)
    position.dataset.rank=String(rank)
    position.textContent=rank+'º / 4'
    time.dateTime='PT'+Math.floor(elapsed)+'S'
    time.textContent=watchTime(elapsed)
    arrow.style.display=done?'none':''
    // The card already shows the running position and time. Keep the
    // dedicated start, recall and missed-gate signals in the headline.
    const title=done?'Regata terminada':flag.title.includes('º/4')?flag.card:flag.title
    return {title,hint:flag.hint}
  }
  // Every frame, with the camera that drew it: up is ahead in the picture.
  function point(race:Regatta,s:State,sight:number){
    if(race.player.leg===4)return
    const turn='rotate('+markInView(heading(s,signals(race,s).mark),sight).toFixed(1)+'deg)'
    if(arrow.style.transform!==turn)arrow.style.transform=turn
  }
  return {reset,update,point}
}
