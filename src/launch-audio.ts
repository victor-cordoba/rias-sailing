import type {engine} from './express-audio.ts'
import type {GameSound} from './audio-output.ts'
import {knot,type State} from './sim.ts'

// Los cuatro fuerabordas: la misma voz de la planeadora de Fariña Express.
export function launchSound(output:GameSound){
  let voice:ReturnType<typeof engine>|undefined,on:AudioContext|undefined,calling=false,slapped=0
  return (s:State,paused:boolean)=>{
    const graph=output.graph
    const quiet=!s.launch||paused||document.hidden||!output.running||!output.level||!graph
    if(voice&&(!s.launch||graph&&graph.ctx!==on)){voice.stop();voice=undefined}
    if(quiet){voice?.pause(true);return}
    if(!voice){
      if(calling)return
      calling=true
      import('./express-audio.ts').then(m=>{
        // Ya en tierra, no hay motores que oír.
        if(s.launch&&output.graph===graph){on=graph.ctx;voice=m.engine(false,graph.ctx,graph.out)}
      }).catch(()=>{}).finally(()=>{calling=false})
      return
    }
    voice.pause(false)
    // The throttle is heard before the boat answers.
    const way=Math.abs(s.speed)/knot
    const l=s.launch!
    // Out of the water the propellers race, and the hull booms as it lands.
    voice.update(Math.min(290,1.1*way+70*Math.abs(l.lever))+(l.air>.4?75:0),false)
    if(l.slap<slapped&&l.blow>.12)voice.thump()
    slapped=l.slap
  }
}
