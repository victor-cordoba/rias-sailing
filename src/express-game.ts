import type {WebGPURenderer} from 'three/webgpu'
import {advance,gateX,gates,goal,points,race,pierX,delivered,district,unit,patrols,canal} from './express'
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
      strike(hit:boolean){
        const t=ctx.currentTime,osc=ctx.createOscillator(),volume=ctx.createGain()
        osc.type=hit?'sawtooth':'triangle'
        osc.frequency.setValueAtTime(hit?188:692,t)
        osc.frequency.exponentialRampToValueAtTime(28,t+.22)
        volume.gain.setValueAtTime(hit?.21:.14,t)
        volume.gain.exponentialRampToValueAtTime(.0001,t+.34)
        osc.connect(volume).connect(ctx.destination)
        osc.start();osc.stop(t+.35)
      },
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
      <div>00:00 · Ría ficticia de Augacero</div>
    </div>
    <div id="express-pick">
      <p>Entrega 3 fardos en Praia do Rechupe antes de 90 s. Las puertas verdes reponen la carga.</p>
      <div><button id="launch">Planeadora ×6</button><button id="jet">Moto de agua</button></div>
      <button id="express-start">Arrancar</button>
      <button id="express-sound" aria-pressed="false">Motor en silencio</button>
    </div>
    <div id="briefing" hidden><b></b><p></p><button id="skip-scene">Saltar escena</button></div>
    <div id="express-score" hidden></div>
    <div id="express-nav" hidden>
      <canvas width="184" height="248" aria-label="Ruta inventada desde mar abierto hasta la playa"></canvas>
      <b id="express-zone"></b><span id="integrity"></span>
    </div>
    <div id="express-direction" hidden></div>
    <div id="express-controls" hidden>
      <button id="port" aria-label="Girar a la izquierda">‹</button>
      <button id="starboard" aria-label="Girar a la derecha">›</button>
      <button id="turbo">Turbo</button>
    </div>
    <div id="express-result" hidden><strong></strong><p></p><button id="again">Otra carrera</button></div>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const map=gui.querySelector('canvas')!.getContext('2d')!
  function course(){
    const w=184,h=248
    map.clearRect(0,0,w,h)
    const x=(n:number)=>w/2+n*.87,y=(n:number)=>h-14-n/goal*(h-34)
    map.beginPath()
    for(const side of [-1,1])for(let i=0;i<=84;i++){
      const d=goal*(side===1?i:84-i)/84,bank=canal(d)
      map.lineTo(x(bank.x+side*bank.half),y(d))
    }
    map.closePath()
    map.fillStyle='#31565f';map.fill()
    map.strokeStyle='#91b8b1';map.lineWidth=2;map.stroke()
    map.fillStyle='#88f4ca'
    for(let i=s.gate;i<=gates;i++)map.fillRect(x(gateX(i))-7,y(600*i)-2,14,5)
    map.fillStyle='#ffaf54';map.fillRect(x(pierX)-9,9,18,12)
    map.fillStyle='#fff';map.beginPath()
    map.arc(x(s.x),y(s.distance),6,0,Math.PI*2);map.fill()
    el('express-zone').textContent=district(s.distance)
    el('integrity').textContent='Casco '+s.hull+' %'
  }
  const keys=new Set<string>()
  let s=race(),motor:ReturnType<typeof engine>,sound=false,saved=false,closed=false
  function select(jet:boolean){
    s=race(jet)
    el('jet').setAttribute('aria-pressed',String(jet))
    el('launch').setAttribute('aria-pressed',String(!jet))
    el('express-pick').hidden=el('express-title').hidden=false
    el('express-result').hidden=el('express-score').hidden=el('express-direction').hidden=true
    el('briefing').hidden=el('express-nav').hidden=true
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
    s.phase='loading'
    el('briefing').hidden=false
    if(sound)motor=engine()
    el('express-pick').hidden=el('express-title').hidden=true
    el('skip-scene').focus()
  }
  el('skip-scene').onclick=()=>{
    if(s.phase==='loading')s.loadTime=9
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
    const fired=s.lock!==null,hits=s.hits
    const steer=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    while(dt>0){
      const delta=Math.min(dt,1/60)
      advance(s,delta,steer,keys.has('Space'))
      dt-=delta
    }
    view.draw(s)
    if(s.phase==='loading'){
      const intro=el('briefing')
      intro.querySelector('b')!.textContent=s.loadTime<1.5?'O Capitán · 00:00':s.loadTime<5?'Lina y Nico · Tripulación de Colombia':'O Capitán · '+s.cargo+'/3'
      intro.querySelector('p')!.textContent=s.loadTime<1.5?'Cambio de guardia. Que nadie despierte al patrón.':
        s.loadTime<5?'Capitán, tres fardos de harina. En la playa esperan los todoterrenos.':
        '¡Pois veña! A toda máquina hasta Praia do Rechupe.'
      return
    }
    if(!el('briefing').hidden){
      el('briefing').hidden=true
      el('express-score').hidden=el('express-direction').hidden=el('express-controls').hidden=el('express-nav').hidden=false
      el('turbo').focus()
    }
    if(!fired&&s.lock!==null)motor?.strike(false)
    if(s.hits>hits)motor?.strike(true)
    gui.classList.toggle('struck',s.rattle>0)
    motor?.update(s.speed,s.shock>0)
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
      result.querySelector('p')!.textContent=s.cargo+' de 6 fardos · '+s.time.toFixed(2)+' s'+record
      el('again').focus()
    }
    if(s.phase==='select')return
    const beach=s.gate>gates,dx=(beach?pierX:gateX(s.gate))-s.x
    course()
    el('express-score').textContent=Math.max(0,90-s.time).toFixed(1)+' s · '+Math.round(s.speed*3.6)+' km/h · '+s.cargo+' fardos'
    const arrow=Math.abs(dx)<(beach?11:13)?'↑':dx<0?'←':'→'
    const objective=beach?'Praia do Rechupe':'Carga '+s.gate
    const threat=patrols[s.patrol]-s.distance<655
    el('express-direction').textContent=s.phase==='countdown'?String(Math.ceil(s.delay)):
      s.lock!==null?unit(s.patrol)+' · ¡Fuego!':s.shock>0?'¡MACH 1!':
      s.flash>0?s.message:(threat?unit(s.patrol)+' · ':'')+arrow+' '+objective+' · '+Math.ceil((beach?goal:s.gate*600)-s.distance)+' m'
  }
}
