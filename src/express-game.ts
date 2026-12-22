import type {WebGPURenderer} from 'three/webgpu'
import {advance,gateX,gates,goal,points,race} from './express'
import {expressView} from './express-view'
import './express.css'

// The engine runs only after an explicit tap. The boat itself is fictional.
function engine(){
  try{
    const ctx=new AudioContext(),voice=ctx.createOscillator(),level=ctx.createGain()
    level.gain.value=0
    voice.type='sawtooth'
    const filter=ctx.createBiquadFilter()
    filter.frequency.value=320
    voice.connect(filter).connect(level).connect(ctx.destination)
    voice.start()
    void ctx.resume().catch(()=>{})
    return {
      update(speed:number,shock:boolean){
        const t=ctx.currentTime
        voice.frequency.setTargetAtTime(shock?34:47+speed*.43,t,.045)
        level.gain.setTargetAtTime(shock?.16:speed?.045:0,t,.035)
      },
      stop(){void ctx.close().catch(()=>{})}
    }
  }catch{return undefined}
}

export function expressGame(renderer:WebGPURenderer,leave:()=>void){
  const view=expressView(renderer),gui=document.createElement('dialog')
  gui.id='express'
  gui.setAttribute('aria-label','Fariña Express')
  gui.innerHTML=`
    <button id="return-sail">Volver a vela</button>
    <div id="express-title">
      <strong>Fariña Express</strong>
      <div>Praia do Rechupe · Isla ficticia</div>
    </div>
    <div id="express-pick">
      <p>Seis puertas, seis fardos de harina. ¡Que llegue algo a la panadería!</p>
      <div><button id="launch">Lancha ×4</button><button id="jet">Moto de agua</button></div>
      <button id="express-start">Arrancar</button>
      <button id="express-sound" aria-pressed="false">Motor en silencio</button>
    </div>
    <div id="express-score" hidden></div>
    <div id="express-direction" hidden></div>
    <div id="express-controls" hidden>
      <button id="port" aria-label="Girar a la izquierda">‹</button>
      <button id="starboard" aria-label="Girar a la derecha">›</button>
      <button id="turbo">Turbo</button>
    </div>
    <div id="express-result" hidden><strong></strong><p></p><button id="again">Otra carrera</button></div>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const keys=new Set<string>()
  let s=race(),motor:ReturnType<typeof engine>,sound=false,saved=false,closed=false
  function select(jet:boolean){
    s=race(jet)
    el('jet').setAttribute('aria-pressed',String(jet))
    el('launch').setAttribute('aria-pressed',String(!jet))
    el('express-pick').hidden=el('express-title').hidden=false
    el('express-result').hidden=el('express-score').hidden=el('express-direction').hidden=true
    saved=false
  }
  function release(){keys.clear();motor?.update(0,false)}
  function exit(){
    if(closed)return
    closed=true
    motor?.stop()
    window.removeEventListener('blur',release)
    document.removeEventListener('visibilitychange',release)
    gui.close();gui.remove();view.dispose()
    leave()
  }
  gui.oncancel=e=>{e.preventDefault();exit()}
  el('return-sail').onclick=exit
  el('jet').onclick=()=>select(true)
  el('launch').onclick=()=>select(false)
  el('again').onclick=()=>select(s.jet)
  el('express-sound').onclick=()=>{
    sound=!sound
    el('express-sound').textContent=sound?'Motor con sonido':'Motor en silencio'
    el('express-sound').setAttribute('aria-pressed',String(sound))
  }
  el('express-start').onclick=()=>{
    s.phase='countdown'
    if(sound)motor=engine()
    el('express-pick').hidden=el('express-title').hidden=true
    el('express-score').hidden=el('express-direction').hidden=el('express-controls').hidden=false
    el('turbo').focus()
  }
  for(const [id,key] of [['port','ArrowLeft'],['starboard','ArrowRight'],['turbo','Space']]){
    const b=el(id)
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(key)}
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(key)}
  }
  gui.onkeydown=e=>{
    e.stopPropagation()
    if(!el('express-controls').hidden&&['ArrowLeft','ArrowRight','Space'].includes(e.code)){
      e.preventDefault();keys.add(e.code)
    }
  }
  gui.onkeyup=e=>{e.stopPropagation();keys.delete(e.code)}
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)
  select(false)
  gui.showModal()
  return (dt:number)=>{
    const steer=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    while(dt>0){
      const delta=Math.min(dt,1/60)
      advance(s,delta,steer,keys.has('Space'))
      dt-=delta
    }
    view.draw(s)
    motor?.update(s.speed,s.shock>0)
    if(s.phase==='finish'&&!saved){
      saved=true
      release()
      motor?.stop();motor=undefined
      const key='ria-express-'+(s.jet?'jet':'launch'),score=points(s)
      let record=''
      try{
        const best=Math.max(score,Number(localStorage.getItem(key))||0)
        localStorage.setItem(key,String(best));record=' · Récord '+best
      }catch{}
      const result=el('express-result')
      el('express-controls').hidden=el('express-direction').hidden=true
      result.hidden=false
      result.querySelector('strong')!.textContent=(s.lost===6?'¡Hoy no hay pan!':'¡Marchando una empanada!')+' · '+score+' puntos'
      result.querySelector('p')!.textContent=(6-s.lost)+' de 6 fardos · '+s.time.toFixed(2)+' s'+record
      el('again').focus()
    }
    if(s.phase==='select')return
    const dx=gateX(s.gate)-s.x
    el('express-score').textContent=s.time.toFixed(1)+' s · '+Math.round(s.speed*3.6)+' km/h · '+(6-s.lost)+' fardos'
    el('express-direction').textContent=s.phase==='countdown'?String(Math.ceil(s.delay)):
      s.shock>0?'¡MACH 1!':s.gate>gates?'Playa · '+Math.ceil(goal-s.distance)+' m':
      (Math.abs(dx)<13?'↑':dx<0?'←':'→')+' Puerta '+s.gate+' · '+Math.ceil(s.gate*600-s.distance)+' m'
  }
}
