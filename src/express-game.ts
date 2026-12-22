import type {WebGPURenderer} from 'three/webgpu'
import {available,callGaspar,helping,onRadar,alertSide,raceClock,gateX,gates,goal,points,race,pierX,delivered,district,unit,patrols,cutter,canal} from './express'
import {expressView} from './express-view'
import {gasparPlayer} from './gaspar-song.ts'
import './express.css'

// The engine runs only after an explicit tap. The boat itself is fictional.
function engine(jet:boolean){
  try{
    const ctx=new AudioContext(),voice=ctx.createOscillator(),level=ctx.createGain()
    const thrum=ctx.createOscillator(),undertone=ctx.createGain()
    const siren=ctx.createOscillator(),warning=ctx.createGain()
    const filter=ctx.createBiquadFilter(),mix=ctx.createGain()
    mix.gain.value=.74
    mix.connect(ctx.destination)
    const guest=gasparPlayer(ctx,mix)
    level.gain.value=warning.gain.value=0
    voice.type='sawtooth';thrum.type='triangle';siren.type='sine'
    filter.frequency.value=320
    voice.connect(filter).connect(level).connect(mix)
    undertone.gain.value=.68
    thrum.connect(undertone).connect(level)
    siren.connect(warning).connect(mix)
    voice.start();thrum.start();siren.start()
    const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.72),ctx.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    const wash=ctx.createBufferSource(),wind=ctx.createBiquadFilter(),foam=ctx.createGain()
    wash.buffer=noise;wash.loop=true
    wind.type='bandpass';wind.Q.value=.34;foam.gain.value=0
    wash.connect(wind).connect(foam).connect(mix);wash.start()
    void ctx.resume().catch(()=>{})
    function spray(delay:number,length:number,frequency:number,amplitude:number){
      const source=ctx.createBufferSource(),crack=ctx.createBiquadFilter(),env=ctx.createGain()
      const t=ctx.currentTime+delay
      source.buffer=noise
      crack.type='bandpass';crack.frequency.value=frequency;crack.Q.value=.57
      source.connect(crack).connect(env).connect(mix)
      env.gain.setValueAtTime(amplitude,t)
      env.gain.exponentialRampToValueAtTime(.0001,t+length)
      source.start(t,0,length)
    }
    let boom=false
    return {
      pause(value:boolean){
        void (value?ctx.suspend():ctx.resume()).catch(()=>{})
      },
      sonar(){
        guest.signal({})
        // Two short rising calls, followed by a comic splash.
        for(const lag of [0,.21]){
          const t=ctx.currentTime+lag,ping=ctx.createOscillator(),amp=ctx.createGain()
          ping.frequency.setValueAtTime(724,t)
          ping.frequency.exponentialRampToValueAtTime(lag?1650:1260,t+.14)
          amp.gain.setValueAtTime(.045,t)
          amp.gain.exponentialRampToValueAtTime(.0001,t+.24)
          ping.connect(amp).connect(mix)
          ping.start(t);ping.stop(t+.25)
        }
        spray(.76,.46,1360,.21)
        spray(1.85,.68,440,.34)
        spray(2,.55,1420,.18)
      },
      strike(hit:boolean){
        const t=ctx.currentTime,osc=ctx.createOscillator(),volume=ctx.createGain()
        osc.type=hit?'sawtooth':'triangle'
        osc.frequency.setValueAtTime(hit?188:692,t)
        osc.frequency.exponentialRampToValueAtTime(28,t+.22)
        volume.gain.setValueAtTime(hit?.21:.14,t)
        volume.gain.exponentialRampToValueAtTime(.0001,t+.34)
        osc.connect(volume).connect(mix)
        osc.start(t);osc.stop(t+.35)
        if(hit)spray(0,.39,960,.62)
        else for(let i=0;i<3;i++)spray(.054*i,.136,1890,.51)
      },
      update(speed:number,shock:boolean,threat=false){
        const t=ctx.currentTime,rpm=(jet?75:44)+Math.min(speed,375)*(jet?.56:.39)
        if(!boom&&shock)spray(0,.67,180,.83)
        boom=shock
        voice.frequency.setTargetAtTime(shock?34:rpm,t,.045)
        filter.frequency.setTargetAtTime(295+speed*1.35,t,.12)
        thrum.frequency.setTargetAtTime(rpm*.508,t,.071)
        level.gain.setTargetAtTime(shock?.16:speed?.062:0,t,.035)
        wind.frequency.setTargetAtTime(860+speed*2,t,.2)
        foam.gain.setTargetAtTime(Math.min(.068,speed*.00043),t,.1)
        warning.gain.setTargetAtTime(threat?.032:0,t,.07)
        siren.frequency.setTargetAtTime(595+163*Math.sin(t*9.5),t,.045)
      },
      stop(){guest.stop();void ctx.close().catch(()=>{})}
    }
  }catch{return undefined}
}

export function expressGame(renderer:WebGPURenderer,leave:()=>void){
  const view=expressView(renderer),gui=document.createElement('dialog')
  gui.id='express'
  gui.setAttribute('aria-label','Fariña Express')
  gui.innerHTML=`
    <button id="return-sail">Volver a vela</button>
    <button id="express-pause" aria-label="Pausar la carrera" hidden>Ⅱ</button>
    <div id="express-title">
      <strong>Fariña <i>Express</i></strong>
      <div>00:00 · Ría ficticia de Augacero</div>
      <span>3 fardos · Praia do Rechupe · 90 s</span>
    </div>
    <div id="express-pick">
      <p>Entrega al menos 3 fardos en Praia do Rechupe. Tienes 90 s. Recoge más al cruzar las puertas verdes.</p>
      <small>Gira con ‹ › o ← → · Mantén Turbo o Espacio</small>
      <div><button id="launch">Planeadora ×6</button><button id="jet">Moto de agua</button></div>
      <button id="express-start">Arrancar</button>
      <button id="express-sound" aria-pressed="false">Sin sonido</button>
    </div>
    <div id="briefing" hidden><b></b><p></p><button id="skip-scene">Saltar escena</button></div>
    <div id="express-score" hidden></div>
    <div id="express-nav" hidden>
      <canvas width="184" height="248" aria-label="Ruta inventada desde mar abierto hasta la playa"></canvas>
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
    <div id="express-result" hidden><strong></strong><p></p><button id="again">Otra carrera</button></div>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const sacks=Array.from(gui.querySelectorAll('.hold i'))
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
    for(let i=Math.max(0,s.patrol-1);i<patrols.length;i++){
      if(!onRadar(s,i))continue
      const boat=cutter(i,s.distance)
      map.fillStyle=s.lock!==null&&i===s.patrol?'#ffffff':'#ff6158'
      map.beginPath()
      map.arc(x(boat.x),y(boat.distance),i===s.patrol?6:4,0,Math.PI*2)
      map.fill()
    }
    const px=x(s.x),py=y(s.distance)
    map.fillStyle='#fff';map.beginPath()
    map.moveTo(px,py-10);map.lineTo(px-7,py+7);map.lineTo(px,py+4);map.lineTo(px+7,py+7)
    map.closePath();map.fill()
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
  let s=race(),motor:ReturnType<typeof engine>,sound=false,saved=false,closed=false,paused=false
  function select(jet:boolean){
    s=race(jet)
    tick=raceClock()
    gui.classList.remove('targeted','struck','boosting','rescue')
    el('gaspar').hidden=true
    el('jet').setAttribute('aria-pressed',String(jet))
    el('launch').setAttribute('aria-pressed',String(!jet))
    el('express-pick').hidden=el('express-title').hidden=false
    el('express-result').hidden=el('express-score').hidden=el('express-direction').hidden=true
    el('briefing').hidden=el('express-nav').hidden=true
    saved=paused=false
    el('express-pause').hidden=true
  }
  function release(){keys.clear();touches.clear()}
  function sos(){
    if(paused||!callGaspar(s))return
    release()
    motor?.sonar()
    el('turbo').focus({preventScroll:true})
    el('gaspar').hidden=true
  }
  el('gaspar').onclick=sos
  function pause(value:boolean){
    release()
    if(s.phase!=='run'&&s.phase!=='countdown')return
    paused=value
    motor?.pause(value)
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
    window.removeEventListener('blur',suspend)
    document.removeEventListener('visibilitychange',suspend)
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
    el('express-sound').textContent=sound?'Con sonido':'Sin sonido'
    el('express-sound').setAttribute('aria-pressed',String(sound))
  }
  el('express-start').onclick=()=>{
    s.phase='loading'
    el('briefing').hidden=false
    if(sound)motor=engine(s.jet)
    el('express-pick').hidden=el('express-title').hidden=true
    el('skip-scene').focus()
  }
  el('skip-scene').onclick=()=>{
    if(s.phase==='loading')s.loadTime=9
  }
  for(const [id,key] of [['port','ArrowLeft'],['starboard','ArrowRight'],['turbo','Space']]){
    const b=el(id)
    b.onpointerdown=e=>{
      if(paused||helping(s)||e.button!==0)return
      b.setPointerCapture(e.pointerId)
      touches.set(e.pointerId,key)
    }
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touches.delete(e.pointerId)}
  }
  gui.onkeydown=e=>{
    e.stopPropagation()
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='KeyP'){pause(!paused);return}
    if(e.code==='KeyG'){sos();return}
    if(!el('express-controls').hidden&&['ArrowLeft','ArrowRight','Space'].includes(e.code)){
      e.preventDefault()
      if(!paused&&!helping(s))keys.add(e.code)
    }
  }
  gui.onkeyup=e=>{e.stopPropagation();keys.delete(e.code)}
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',suspend)
  select(false)
  gui.showModal()
  return (dt:number)=>{
    if(paused){view.draw(s);return}
    const fired=s.lock!==null,hits=s.hits
    const steer=Number(held('ArrowRight'))-Number(held('ArrowLeft'))
    tick(s,dt,steer,held('Space'))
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
      el('express-pause').hidden=false
      el('turbo').focus()
    }
    if(!fired&&s.lock!==null)motor?.strike(false)
    if(s.hits>hits)motor?.strike(true)
    const avoid=alertSide(s)
    gui.classList.toggle('struck',s.rattle>0)
    gui.classList.toggle('targeted',avoid!==0)
    el('gaspar').hidden=!available(s)
    gui.classList.toggle('boosting',s.phase==='run'&&!helping(s)&&held('Space'))
    gui.classList.toggle('rescue',helping(s))
    if(helping(s)){
      motor?.update(0,s.shock>0)
      el('express-direction').textContent=s.rescue<.8?'¡Gaspar, axuda!':
        s.rescue<1.86?'Agente 00 Peixe · ¡Torpedos!':'¡Patrulla al agua!'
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
      result.querySelector('p')!.textContent=s.cargo+' de 6 fardos · '+s.time.toFixed(2)+' s · '+s.loaded+'/6 puertas · '+s.hits+' impactos'+record
      el('again').focus()
    }
    if(s.phase==='select'||s.phase==='finish')return
    const beach=s.gate>gates,dx=(beach?pierX:gateX(s.gate))-s.x
    course()
    el('express-score').textContent=Math.max(0,90-s.time).toFixed(1)+' s · '+Math.round(s.speed*3.6)+' km/h · '+s.cargo+' fardos'
    const arrow=Math.abs(dx)<=(beach?11:13)?'↑':dx<0?'←':'→'
    const objective=beach?'Praia do Rechupe':'Carga '+s.gate
    const threat=patrols[s.patrol]-s.distance<655
    const metres=Math.ceil((beach?goal:s.gate*600)-s.distance)
    const bearing=beach&&!metres?arrow+' Alineación asistida':arrow+' '+objective+' · '+metres+' m'
    el('express-direction').textContent=s.phase==='countdown'?String(Math.ceil(s.delay)):
      avoid?unit(s.patrol)+' · ¡Fuego! '+(avoid>0?'→':'←'):s.shock>0?'¡MACH 1!':
      s.flash>0?s.message:(threat?unit(s.patrol)+' · ':'')+bearing
  }
}
