import {stamped} from './assets.ts'
import type {BufferGeometry,WebGPURenderer} from 'three/webgpu'
import {advance,adrift,available,callGaspar,fetchBale,fetchLand,fetching,helping,staged,alertSide,raftWarning,raceClock,gateX,gates,goal,points,race,pierX,delivered,district,unit,patrols,pickupRadius} from './express.ts'
import {plotCourse} from './express-map.ts'
import {expressView} from './express-view'
import {speakerIcon,showSound,type GameSound} from './audio-output.ts'
import {engine} from './express-audio.ts'
import {gasparTrack,songHook} from './gaspar-track.ts'
import {bars,craft} from './express-garage.ts'
import {pilotId,pilots,type PilotId} from './express-crew.ts'
import {pacer} from './express-pace.ts'
import {story} from './express-story.ts'
import {speech} from './speech.ts'
import './speech.css'
import './express.css'

export function expressGame(renderer:WebGPURenderer,output:GameSound,leave:()=>void,rocks?:BufferGeometry[]){
  const view=expressView(renderer,rocks),gui=document.createElement('dialog')
  gui.id='express'
  gui.setAttribute('aria-label','Fariña Express')
  gui.innerHTML=`
    <button id="return-sail" aria-label="Volver a vela"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>Volver a vela</span></button>
    <button id="express-sound" aria-label="Activar sonido" aria-pressed="false">${speakerIcon}</button>
    <button id="express-pause" aria-label="Pausar la carrera" hidden>Ⅱ</button>
    <div id="express-title">
      <strong>Fariña <i>Express</i></strong>
      <div>00:00 · Ría do Carallo</div>
    </div>
    <button id="garage-prev" class="step" aria-label="Patrón anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.500 3.500 7 12l8.500 8.500"/></svg></button>
    <button id="garage-next" class="step" aria-label="Patrón siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 3.500 17 12l-8.500 8.500"/></svg></button>
    <div id="express-pick">
      <div id="garage-pilot" role="status"><h2></h2><p></p></div>
      <div id="garage-crew" role="group" aria-label="Elige patrón">${pilots.map(p=>
        `<button data-pilot="${p.id}" aria-label="Patrón: ${p.name}"><i><img src="${stamped(`./tripulacion/${p.id}-cara.webp`)}" alt="" width="96" height="96" draggable="false"></i></button>`).join('')}</div>
      <div id="garage-craft">
        <div id="garage-cards" role="group" aria-label="Elige embarcación">${craft.map(c=>
          `<button id="${c.id}" aria-label="${c.name}">${c.icon}<span>${c.name}</span></button>`).join('')}</div>
        <ul id="garage-stats" aria-label="Prestaciones"></ul>
      </div>
      <div id="garage-go">
        <button id="express-start">¡Arrancar!</button>
        <small>Lleva 3 fardos a Praia do Rechupe en 90 s</small>
      </div>
    </div>
    <div id="express-count" aria-hidden="true" hidden>
      <div id="express-lights"><i></i><i></i><i></i></div>
      <b id="express-number"></b>
      <span>Pisa el turbo con el 1</span>
    </div>
    <span id="sound-error" role="status" hidden>Toca el altavoz para reintentar</span>
    <div id="briefing" hidden><button id="story-next" aria-label="Siguiente"></button><button id="skip-scene">Saltar escena ››</button></div>
    <div id="express-score" hidden></div>
    <div id="express-nav" hidden>
      <canvas width="184" height="248" aria-label="Ruta a la playa con bateas en naranja y boyas de carga en verde"></canvas>
      <b id="express-zone"></b><span id="integrity"></span>
      <div class="hold" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
      <meter min="0" max="100" low="35" high="68" optimum="100" value="100" aria-label="Integridad del casco"></meter>
    </div>
    <div id="express-direction" hidden></div>
    <div id="express-controls" hidden>
      <button id="port" aria-label="Girar a la izquierda">‹</button>
      <button id="starboard" aria-label="Girar a la derecha">›</button>
      <button id="gaspar" aria-label="Gaspar, comodín contra una patrulla. Un uso por carrera" aria-keyshortcuts="G" hidden>
        <svg viewBox="0 0 40 28" aria-hidden="true" fill="currentColor">
          <path d="M2 24Q2 17 10 17Q8 12 10 3Q12 9 17 8Q27 2 33 12Q36 13 39 16Q37 18 31 16Q27 17 24 16L20 22Q18 19 19 16Q15 14 11 19Q13 23 11 27Q8 23 8 21Q4 21 2 24Z"/>
          <circle cx="29" cy="12" r="1.4" fill="#071726"/>
        </svg>
        <span>Gaspar<small>SOS · ×1</small></span>
      </button>
      <button id="turbo" aria-label="Mantén pulsado para activar el turbo">Turbo ››</button>
    </div>
    <div id="express-result" hidden><strong></strong><p></p><button id="again">Otra carrera</button></div>
    <button id="express-intro" aria-label="Fariña Express. Toca para elegir patrón"><span><b>Fariña</b></span><span><b>Express</b></span></button>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const sacks=Array.from(gui.querySelectorAll('.hold i'))
  const map=gui.querySelector('canvas')!.getContext('2d')!
  function course(){
    plotCourse(map,s)
    gui.querySelector('meter')!.value=s.hull
    sacks.forEach((icon,i)=>icon.classList.toggle('on',i<s.cargo))
    el('express-zone').textContent=district(s.distance)
    el('integrity').textContent='Casco '+s.hull+' %'
  }
  const keys=new Set<string>(),touches=new Map<number,string>()
  const held=(code:string)=>{
    if(keys.has(code))return true
    for(const key of touches.values())if(key===code)return true
    return false
  }
  let tick=raceClock()
  let s=race(),motor:ReturnType<typeof engine>|undefined,saved=false,closed=false,paused=false
  // Turntable of the selector. A drag moves it, otherwise it drifts.
  // The selector looks at the skipper from the bow. `tour` counts the seconds
  // spent walking round the boat instead, after a new craft or a drag.
  const bow=2.8
  let angle=bow,spin=0,swap=1,near=1,tour=0,since=0,grab:{id:number,x:number}|undefined,called=''
  let pilot:PilotId='sito'
  try{pilot=pilotId(localStorage.getItem('farina-patron'))}catch{}
  const crew=Array.from(gui.querySelectorAll<HTMLButtonElement>('#garage-crew button'))
  const captain=()=>pilots.find(p=>p.id===pilot)!
  function appoint(id:PilotId){
    if(s.phase!=='select')return
    pilot=id
    atHelm={}
    try{localStorage.setItem('farina-patron',id)}catch{}
    tour=0
    since=0
    showCaptain()
  }
  function showCaptain(){
    for(const b of crew)b.setAttribute('aria-pressed',String(b.dataset.pilot===pilot))
    const title=el('garage-pilot'),{name,line}=captain()
    if(title.firstElementChild!.textContent===name)return
    title.firstElementChild!.textContent=name
    title.lastElementChild!.textContent=line
    title.classList.remove('new')
    void title.offsetWidth
    title.classList.add('new')
  }
  // The boat sits in the middle of whatever the panel leaves free.
  function clearing(){
    const panel=el('express-pick').getBoundingClientRect(),side=panel.top<1
    const top=el('express-title').getBoundingClientRect().bottom+6,low=side?innerHeight:el('garage-pilot').getBoundingClientRect().top+18
    // Beside the skipper it only needs room for a head.
    const width=side?panel.left:innerWidth,height=low-top,drop=height*(.17-.12*near)
    return {shift:{x:(width-innerWidth)/2,y:(top+low-innerHeight)/2+drop},room:{width,height,drop}}
  }
  for(const b of crew)b.onclick=()=>appoint(b.dataset.pilot as PilotId)
  const step=(way:number)=>appoint(pilots[(pilots.findIndex(p=>p.id===pilot)+way+pilots.length)%pilots.length].id)
  el('garage-prev').onclick=()=>step(-1)
  el('garage-next').onclick=()=>step(1)
  const balloon=speech(el('briefing'))
  let tale=story(pilot)
  const pace=pacer(devicePixelRatio),ratio=renderer.getPixelRatio()
  const sharpen=()=>{if(!closed)renderer.setPixelRatio(pace.ratio)}
  const resharpen=()=>requestAnimationFrame(sharpen)
  const speaker=el('express-sound')
  // Gaspar's song: with him at the wheel, from the selector to the beach,
  // and with anybody else for as long as he is out helping.
  let atHelm={}
  let song:ReturnType<typeof gasparTrack>|undefined,cameo:object|undefined
  function music(){
    const graph=output.graph,on=output.running&&output.level>0&&!paused&&!closed
    if(on&&graph&&!song){
      song=gasparTrack(graph.ctx,graph.out,.62)
      song.preload()
    }
    if(!staged(s))cameo=undefined
    const helm=pilot==='gaspar'&&!saved
    song?.cue(!on?undefined:helm?atHelm:cameo,helm?0:songHook)
  }
  function audioTools(){
    showSound(speaker,output)
    el('sound-error').hidden=!output.failed
    const graph=output.graph
    if(!output.enabled||s.phase==='select'||saved||closed){
      motor?.stop()
      motor=undefined
    }else if(output.running&&graph&&!motor){
      motor=engine(s.jet,graph.ctx,graph.out)
      motor.pause(paused)
    }
    music()
  }
  function select(jet:boolean){
    s=race(jet)
    tick=raceClock()
    audioTools()
    gui.classList.remove('targeted','struck','boosting','rescue')
    gui.classList.remove('telling')
    gui.classList.add('choosing')
    el('gaspar').hidden=true
    el('jet').setAttribute('aria-pressed',String(jet))
    el('launch').setAttribute('aria-pressed',String(!jet))
    if(el('express-pick').hidden){angle=bow;near=1;tour=0}
    // Changing craft leaves the name where it stands.
    if(el('express-pick').hidden)since=0
    showCaptain()
    gui.querySelector('#garage-stats')!.innerHTML=bars(jet)
    el('express-count').hidden=true
    called=''
    el('express-pick').hidden=el('express-title').hidden=false
    el('express-result').hidden=el('express-score').hidden=el('express-direction').hidden=true
    el('briefing').hidden=el('express-nav').hidden=true
    saved=paused=false
    gui.classList.remove('counting','overboard')
    el('express-pause').hidden=true
  }
  function change(jet:boolean){
    if(s.phase!=='select'||jet===s.jet)return
    spin=jet?2.6:-2.6
    swap=0
    motor?.stop();motor=undefined
    select(jet)
    tour=3.2
  }
  function release(){keys.clear();touches.clear()}
  function sos(){
    if(paused||staged(s)||!(fetchBale(s)||callGaspar(s)))return
    release()
    if(song?.ready&&pilot!=='gaspar')cameo={}
    motor?.sonar(fetching(s),!song?.ready)
    music()
    el('turbo').focus({preventScroll:true})
    el('gaspar').hidden=true
  }
  // A second finger never produces a click on iOS while the first one is
  // holding the turbo or the helm, so the call goes out on contact.
  el('gaspar').onpointerdown=e=>{e.preventDefault();sos()}
  el('gaspar').onclick=sos
  function pause(value:boolean){
    release()
    if(s.phase!=='run'&&s.phase!=='countdown')return
    paused=value
    motor?.pause(value)
    music()
    if(paused)el('express-pause').focus({preventScroll:true})
    el('express-pause').textContent=paused?'▶':'Ⅱ'
    el('express-pause').setAttribute('aria-label',paused?'Continuar la carrera':'Pausar la carrera')
    el('express-controls').hidden=paused
    if(!paused)el('turbo').focus({preventScroll:true})
    if(paused){
      gui.classList.remove('targeted','struck','boosting')
      el('express-direction').textContent='Carrera en pausa'
    }
  }
  const suspend=()=>pause(true)
  el('express-pause').onclick=()=>pause(!paused)
  function exit(){
    if(closed)return
    closed=true
    motor?.stop()
    music()
    window.removeEventListener('resize',resharpen)
    window.removeEventListener('blur',suspend)
    document.removeEventListener('visibilitychange',suspend)
    gui.close();gui.remove();view.dispose()
    renderer.setPixelRatio(ratio)
    leave()
  }
  gui.oncancel=e=>{e.preventDefault();exit()}
  el('return-sail').onclick=exit
  el('jet').onclick=()=>change(true)
  el('launch').onclick=()=>change(false)
  gui.addEventListener('pointerdown',e=>{
    if(s.phase==='select'&&!(e.target as Element).closest('button'))grab={id:e.pointerId,x:e.clientX}
  })
  gui.addEventListener('pointermove',e=>{
    if(grab?.id!==e.pointerId)return
    spin=(grab.x-e.clientX)*.35
    angle+=(grab.x-e.clientX)*.009
    grab.x=e.clientX
  })
  for(const end of ['pointerup','pointercancel'] as const)gui.addEventListener(end,()=>{grab=undefined})
  el('again').onclick=()=>select(s.jet)
  speaker.onclick=async()=>{
    if(output.starting)return
    if(output.running&&output.level)output.disable()
    else await output.enable()
    if(!closed)audioTools()
  }
  el('express-start').onclick=()=>{
    s.phase='loading'
    gui.classList.replace('choosing','telling')
    tale=story(pilot)
    el('briefing').hidden=false
    audioTools()
    el('express-pick').hidden=el('express-title').hidden=true
    el('story-next').focus({preventScroll:true})
  }
  el('story-next').onclick=()=>{if(!paused)tale.tap()}
  el('skip-scene').onclick=()=>{
    if(s.phase==='loading')tale.skip()
  }
  for(const [id,key] of [['port','ArrowLeft'],['starboard','ArrowRight'],['turbo','Space']]){
    const b=el(id)
    b.onpointerdown=e=>{
      if(paused||staged(s)||e.button!==0)return
      b.setPointerCapture(e.pointerId)
      touches.set(e.pointerId,key)
    }
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touches.delete(e.pointerId)}
  }
  gui.onkeydown=e=>{
    e.stopPropagation()
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    if(s.phase==='select'&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){change(!s.jet);return}
    if(e.code==='KeyP'){pause(!paused);return}
    if(e.code==='KeyG'){sos();return}
    if(!el('express-controls').hidden&&['ArrowLeft','ArrowRight','Space'].includes(e.code)){
      e.preventDefault()
      if(!paused&&!staged(s))keys.add(e.code)
    }
  }
  gui.onkeyup=e=>{e.stopPropagation();keys.delete(e.code)}
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',suspend)
  window.addEventListener('resize',resharpen)
  select(false)
  gui.showModal()
  // The title comes in big over the ria and makes way for the selector. It
  // waits for the scene to be built and to run, or it would be missed.
  const opening=el('express-intro'),still=matchMedia('(prefers-reduced-motion:reduce)').matches
  let entering=0,smooth=0,last=0,curtain=0
  function settle(){
    if(entering<0)return
    entering=-1
    clearTimeout(curtain)
    opening.remove()
    gui.classList.remove('arriving')
    since=0
    if(s.phase==='select')el('express-start').focus({preventScroll:true})
  }
  opening.onclick=settle
  gui.classList.add('arriving')
  opening.focus({preventScroll:true})
  sharpen()
  view.warm()
  // The number belongs to the race clock, so a pause also freezes it.
  function countdown(){
    const n=s.phase==='countdown'?String(Math.ceil(s.delay-1e-6)):s.phase==='run'&&s.time<.95&&!staged(s)?'¡YA!':''
    if(n===called)return
    called=n
    const box=el('express-count')
    box.hidden=!n
    gui.classList.toggle('counting',!!n)
    if(!n)return
    const lit=n==='¡YA!'?3:4-Number(n)
    box.dataset.step=String(n==='¡YA!'?0:n)
    gui.querySelectorAll('#express-lights i').forEach((lamp,i)=>lamp.classList.toggle('on',i<lit))
    const old=el('express-number'),fresh=old.cloneNode() as HTMLElement
    fresh.textContent=n
    old.replaceWith(fresh)
    motor?.beep(lit===3&&n==='¡YA!')
  }
  return (dt:number)=>{
    audioTools()
    if(pace.frame(dt,s.phase==='select'||s.phase==='loading'))sharpen()
    if(entering>=0&&!curtain&&view.ready()){
      const now=performance.now()
      smooth=now-last<90?smooth+1:0
      last=now
      entering++
      if(smooth>2||entering>7){
        opening.classList.add('go')
        curtain=window.setTimeout(settle,still?1400:2550)
      }
    }
    if(s.phase==='select'){
      swap=Math.min(1,swap+dt*2.2)
      since=entering<0?since+dt:-1
      spin*=Math.exp(-dt*4.2)
      if(grab&&Math.abs(spin)>.05)tour=Math.max(tour,2)
      else if(!grab)tour=Math.max(0,tour-dt)
      const facing=!tour
      near+=(Number(facing)-near)*(1-Math.exp(-dt*4.5))
      if(near<.002)near=0
      if(!grab){
        angle+=(.11*(1-near)+spin)*dt
        // Come round to the bow to meet his eyes, and never stand quite still.
        const meet=bow+.09*Math.sin(since*.5)
        if(facing&&Math.abs(spin)<.05)angle+=Math.atan2(Math.sin(meet-angle),Math.cos(meet-angle))*(1-Math.exp(-dt*3))
      }
      view.draw(s,{angle,swap,near,since,...clearing()},pilot)
      return
    }
    if(paused){view.draw(s,undefined,pilot);return}
    if(motor)speaker.dataset.signal=String(output.peak()>0)
    const fired=s.lock!==null,hits=s.hits,before=s.fetch
    const steer=Number(held('ArrowRight'))-Number(held('ArrowLeft'))
    if(s.phase==='loading'){
      // The talk sets the pace of the crane and the sea never stops.
      tale.step(dt)
      const move=tale.at-s.loadTime
      s.wait+=Math.max(0,dt-move)
      advance(s,move,0,false)
    }else tick(s,dt,steer,held('Space'))
    view.draw(s,undefined,pilot,tale.beat?.shot,tale.time)
    if(s.phase==='loading'){
      motor?.update(0,false)
      const beat=tale.beat
      if(!beat){balloon.hush();return}
      balloon.say(beat,tale.time)
      const area=el('briefing').getBoundingClientRect(),skip=el('skip-scene').getBoundingClientRect()
      // Low screens: beside the buttons. Tall ones: under them.
      const low=area.height<540,tools=speaker.getBoundingClientRect()
      balloon.place(view.mouth(beat.tone,s.jet),{left:14,right:low?tools.left-12:area.width-14,
        top:low?30:tools.bottom+24,bottom:skip.top-20})
      return
    }
    if(!el('briefing').hidden){
      el('briefing').hidden=true
      gui.classList.remove('telling')
      el('express-score').hidden=el('express-direction').hidden=el('express-controls').hidden=el('express-nav').hidden=false
      el('express-pause').hidden=false
      el('turbo').focus()
    }
    countdown()
    if(!fired&&s.lock!==null)motor?.strike(false)
    if(s.hits>hits)motor?.strike(true)
    const avoid=alertSide(s),raft=raftWarning(s)
    gui.classList.toggle('struck',s.rattle>0)
    gui.classList.toggle('targeted',avoid!==0)
    const bale=adrift(s)
    el('gaspar').hidden=!bale&&!available(s)
    gui.classList.toggle('overboard',bale)
    gui.querySelector('#gaspar small')!.textContent=bale?'Fardo al agua':'SOS · ×1'
    gui.classList.toggle('boosting',s.phase==='run'&&!staged(s)&&held('Space'))
    gui.classList.toggle('rescue',staged(s))
    if(fetching(s)){
      motor?.update(0,false)
      if(before<fetchLand&&s.fetch>=fetchLand)motor?.thump()
      el('express-direction').textContent=s.fetch<1.5?'¡Gaspar, o fardo!':
        s.fetch<fetchLand?'¡Alá vai!':'¡Colocado! '+s.cargo+' fardos'
      return
    }
    if(helping(s)){
      motor?.update(0,s.shock>0)
      el('express-direction').textContent=s.rescue<1.38?'¡Gaspar, axuda!':
        s.rescue<3.1?'Gaspar vai por eles':'¡Patrulla afogada!'
      return
    }
    motor?.update(s.speed,s.shock>0,s.phase==='run'&&patrols[s.patrol]-s.distance<662)
    if(s.phase==='finish'){
      el('express-score').hidden=el('express-pause').hidden=el('express-controls').hidden=el('express-nav').hidden=true
      if(delivered(s)&&s.finish<1.2+.27*(s.cargo-1)){
        el('express-direction').textContent='¡Descargando fardos!'
        return
      }
    }
    if(s.phase==='finish'&&!saved){
      saved=true
      release()
      motor?.stop();motor=undefined
      const key='ria-noite-'+(s.jet?'jet':'launch'),score=points(s)
      let record=''
      try{
        const best=Math.max(score,Number(localStorage.getItem(key))||0)
        if(score>0)localStorage.setItem(key,String(best))
        record=' · Récord '+best
      }catch{}
      const result=el('express-result')
      el('express-controls').hidden=el('express-direction').hidden=true
      el('express-nav').hidden=true
      result.hidden=false
      result.querySelector('strong')!.textContent=(delivered(s)?'¡Marchando una empanada!':!s.hull?'Casco inutilizado':s.distance<goal||Math.abs(s.x-pierX)>11?'Se acabó el tiempo':'¡Falta harina!')+' · '+score+' puntos'
      result.querySelector('p')!.textContent=s.cargo+' de 6 fardos · '+s.time.toFixed(2)+' s · '+s.loaded+'/'+gates+' recogidas · '+s.hits+' impactos'+record
      el('again').focus()
    }
    if(s.phase==='finish')return
    const beach=s.gate>gates,dx=(beach?pierX:gateX(s.gate))-s.x
    course()
    el('express-score').textContent=Math.max(0,90-s.time).toFixed(1)+' s · '+Math.round(s.speed*3.6)+' km/h · '+s.cargo+' fardos'
    const arrow=Math.abs(dx)<=(beach?11:pickupRadius)?'↑':dx<0?'←':'→'
    const objective=beach?'Praia do Rechupe':'Carga '+s.gate
    const threat=patrols[s.patrol]-s.distance<655
    const metres=Math.ceil((beach?goal:s.gate*600)-s.distance)
    const bearing=beach&&!metres?arrow+' Alineación asistida':arrow+' '+objective+' · '+metres+' m'
    el('express-direction').textContent=s.phase==='countdown'?'':
      avoid?unit(s.patrol)+' · ¡Fuego! '+(avoid>0?'→':'←'):s.shock>0?'¡MACH 1!':
      raft&&!s.rattle?'¡Batea! '+(raft>0?'→':'←'):s.flash>0?s.message:(threat?unit(s.patrol)+' · ':'')+bearing
  }
}
