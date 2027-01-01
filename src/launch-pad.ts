import './launch.css'
import {wheelStep,type Grip} from './launch-turn.ts'
import {asked,gears,launched,type Launch} from './launch.ts'
import {stamped} from './assets.ts'
import {detent} from './engine.ts'
import {engineLever} from './engine-lever.ts'
import {knot,type State} from './sim.ts'

// Los mandos de A Voadora: rueda, palanca y velocidad máxima. Sustituyen a la
// caña y a la escota mientras se lleva la lancha.
const wheelArt=`<svg viewBox="-80 -80 160 160" focusable="false" aria-hidden="true">
  <defs>
    <linearGradient id="launch-rim" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3b4a55"/><stop offset=".5" stop-color="#18222a"/><stop offset="1" stop-color="#0b1116"/></linearGradient>
    <linearGradient id="launch-steel" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#f4f8f9"/><stop offset=".45" stop-color="#93a5ad"/><stop offset=".6" stop-color="#dfe8ea"/><stop offset="1" stop-color="#5f747d"/></linearGradient>
  </defs>
  <g fill="url(#launch-steel)"><path d="M-60-9-16-13V13L-60 7Z"/><path d="M60-9 16-13V13L60 7Z"/><path d="M-13 14H13L8 62H-8Z"/></g>
  <g fill="#0d1a22"><ellipse cx="-36" rx="9" ry="3.600"/><ellipse cx="36" rx="9" ry="3.600"/><ellipse cy="38" rx="3.600" ry="10"/></g>
  <circle r="66" fill="none" stroke="#05090c" stroke-width="19"/>
  <circle r="66" fill="none" stroke="url(#launch-rim)" stroke-width="16"/>
  <circle r="71" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.500"/>
  <path d="M-11-65A66 66 0 0 1 11-65" fill="none" stroke="#ff5a36" stroke-width="16"/>
  <circle r="20" fill="#101a21" stroke="url(#launch-steel)" stroke-width="3"/>
  <path d="M-10 3Q0-13 11-7 4-5 1 5-3 8-10 3Z" fill="#ff8a5c"/>
</svg>`
const clamp=(n:number,a=-1,b=1)=>Math.max(a,Math.min(b,n))

export function launchPad(s:State,busy:()=>boolean,chosen:(gear:number)=>void){
  const pad=document.createElement('div')
  pad.id='launch-pad'
  pad.setAttribute('role','group')
  pad.setAttribute('aria-label','Mandos de la lancha')
  pad.innerHTML=`<div id="launch-wheel" role="slider" tabindex="0" aria-label="Volante" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">${wheelArt}</div>
  <p class="pace"><b id="launch-speed">0</b><span>nudos<small id="launch-kmh">0 km/h</small></span></p>
  <div class="throttle">
    <div class="limiter">
      <button type="button" id="launch-limit" aria-controls="launch-limits" aria-expanded="false">
        <svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 20a12 12 0 1 1 20 0M6 7l2 2m6-5v3m8 0-2 2"/>
          <path d="M14 16l6-6"/><circle cx="14" cy="16" r="2" fill="currentColor"/>
        </svg>
        <span>Limitador<strong id="launch-limit-value"></strong></span>
      </button>
      <div class="tops" id="launch-limits" role="group" aria-labelledby="launch-limits-title" hidden>
        <span id="launch-limits-title">Velocidad máxima</span>
        ${gears.map((g,i)=>`<button type="button" data-gear="${i}" aria-pressed="false">${g.name}<i>${g.label}${g.label==='∞'?'':' kn'}</i></button>`).join('')}
      </div>
    </div>
    <div id="launch-lever"><input id="launch-gas" type="range" min="-100" max="100" value="0" aria-label="Palanca de velocidad"></div>
  </div>`
  document.querySelector('footer')!.append(pad)
  const at=<E extends HTMLElement>(q:string)=>pad.querySelector<E>(q)!
  const wheel=at('#launch-wheel'),art=at<HTMLElement>('svg') as unknown as SVGElement,gas=at<HTMLInputElement>('#launch-gas'),handle=engineLever(gas)
  const speed=at('#launch-speed'),kmh=at('#launch-kmh'),tops=[...pad.querySelectorAll<HTMLButtonElement>('.tops button')]

  // Each control keeps its own finger, so both thumbs work at once.
  let helm:{id:number,last:Grip,hub:number,turn:number,range:number}|undefined
  const keys=new Set<string>()
  function held(){
    if(helm||!s.launch)return
    s.launch.wheel=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)
  }
  const grip=(e:PointerEvent,r:DOMRect)=>({x:e.clientX-r.x-r.width/2,y:e.clientY-r.y-r.height/2})
  const lock=2.1
  wheel.addEventListener('pointerdown',e=>{
    if(helm||!s.launch)return
    wheel.setPointerCapture(e.pointerId)
    const range=wheel.classList.contains('aro')?.42:lock
    const box=wheel.getBoundingClientRect()
    helm={id:e.pointerId,last:grip(e,box),hub:box.width/8,turn:s.launch.steer*range,range}
  })
  wheel.addEventListener('pointermove',e=>{
    if(helm?.id!==e.pointerId||!s.launch)return
    const now=grip(e,wheel.getBoundingClientRect()),by=wheelStep(helm.last,now,helm.hub)
    helm.last=now
    if(!by)return
    helm.turn=clamp(helm.turn+by,-helm.range,helm.range)
    s.launch.wheel=helm.turn/helm.range
  })
  const letGo=(e:PointerEvent)=>{if(helm?.id===e.pointerId){helm=undefined;held()}}
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)wheel.addEventListener(type,letGo)

  // The lever of the auxiliary engine, over its own range.
  let seen='',shownGear=-1
  gas.addEventListener('input',()=>{
    if(!s.launch)return
    s.launch.lever=detent(+gas.value/100)
    // El golpe puede devolver la palanca al punto muerto antes de
    // pintar la aceleración. Hay que comprobar el mando en ese caso.
    seen=''
  })
  // El limitador no desplaza la palanca. Confirmar al levantar el dedo evita
  // cambiar de marcha si el jugador desliza fuera de una opción.
  const limit=at<HTMLButtonElement>('#launch-limit'),value=at('#launch-limit-value')
  const menu=at('#launch-limits'),picker=at('.limiter')
  function closeLimit(focus=false){
    if(menu.hidden)return
    menu.hidden=true
    limit.setAttribute('aria-expanded','false')
    if(focus)limit.focus({preventScroll:true})
  }
  limit.addEventListener('click',e=>{
    if(!menu.hidden||!s.launch){closeLimit();return}
    menu.hidden=false
    limit.setAttribute('aria-expanded','true')
    if(!e.detail)tops[s.launch.gear].focus({preventScroll:true})
  })
  for(const [gear,button] of tops.entries())button.addEventListener('click',()=>{
    if(!s.launch||menu.hidden)return
    closeLimit(true)
    if(s.launch.gear===gear)return
    s.launch.gear=gear
    // Hasta el siguiente dibujo la rueda sigue donde la dejó la cámara.
    // Volver aquí al mando exterior invierte un gesto que empieza en el buje.
    readings()
    chosen(gear)
  })
  // El segundo dedo, mientras el primero lleva la rueda, no genera el
  // click táctil del dedo principal. Solo vale si termina en su propio botón.
  picker.addEventListener('pointerup',e=>{
    if(e.isPrimary||e.pointerType!=='touch')return
    const button=(e.target as Element).closest('button')
    if(button?.contains(document.elementFromPoint(e.clientX,e.clientY)))button.click()
  })
  function outside(e:Event){
    if(!menu.hidden&&!picker.contains(e.target as Node))closeLimit()
  }
  document.addEventListener('pointerdown',outside,true)
  document.addEventListener('focusin',outside)

  // The arrows belong to the launch before the tiller and the sheet hear them.
  window.addEventListener('keydown',e=>{
    if(!menu.hidden){
      if(e.key==='Escape'){
        e.preventDefault()
        e.stopImmediatePropagation()
        closeLimit(true)
        return
      }
      if(picker.contains(e.target as Node)&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
        e.preventDefault()
        e.stopImmediatePropagation()
        const i=tops.indexOf(e.target as HTMLButtonElement)
        const next=i<0?s.launch?.gear??0:(i+(e.key==='ArrowDown'?1:-1)+tops.length)%tops.length
        tops[next].focus({preventScroll:true})
        return
      }
    }
    if(!s.launch||busy()||e.target instanceof HTMLInputElement&&e.target!==gas||e.target instanceof HTMLSelectElement)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      keys.add(e.key)
      held()
    }else{
      if(!handle.key(e))return
      handle.release()
    }
    e.stopImmediatePropagation()
  },true)
  window.addEventListener('keyup',e=>{if(keys.delete(e.key))held()},true)
  function release(){
    handle.release()
    closeLimit()
    helm=undefined
    keys.clear()
    held()
  }
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)

  const put=(el:HTMLElement,text:string)=>{if(el.textContent!==text)el.textContent=text}
  /** Una vez por fotograma. Solo escribe lo que cambia. */
  function show(target?:import('./launch-pilot.ts').WheelTarget){
    const l=s.launch
    // El área de giro se queda quieta hasta que se levante el dedo.
    if(!helm||!l){
      wheel.classList.toggle('aro',!!l&&!!target)
      if(l&&target){
        wheel.style.setProperty('--wheel-x',(100*target.x).toFixed(2)+'%')
        wheel.style.setProperty('--wheel-y',(100*target.y).toFixed(2)+'%')
        wheel.style.setProperty('--wheel-d',(110*target.diameter).toFixed(2)+'dvh')
      }
    }
    readings()
  }
  function readings(){
    const l=s.launch
    document.body.classList.toggle('motor',!!l)
    if(!l){handle.release();closeLimit();seen='';return}
    const turned=Math.round((helm?l.wheel:l.steer)*lock*57.3),way=Math.abs(s.speed)/knot
    const ordered=Math.round(l.wheel*100),knots=Math.round(way),metric=Math.round(way*1.852)
    const state=[turned,ordered,l.lever,l.gear,knots,metric].join()
    if(state===seen)return
    seen=state
    art.style.transform='rotate('+turned+'deg)'
    wheel.setAttribute('aria-valuenow',String(ordered))
    // A blow takes the lever back to neutral by itself.
    if(detent(+gas.value/100)!==l.lever){
      handle.release()
      gas.value=String(l.lever?100*Math.sign(l.lever)*(.12+.88*Math.abs(l.lever)):0)
      handle.draw()
    }
    gas.setAttribute('aria-valuetext',l.lever?(l.lever<0?'Atrás ':'Avante ')+Math.round(Math.abs(asked(l)))+' nudos':'Punto muerto')
    const gear=gears[l.gear]
    if(shownGear!==l.gear){
      shownGear=l.gear
      put(value,gear.label==='∞'?'∞':gear.label+' kn')
      limit.setAttribute('aria-label','Limitador de velocidad, '+gear.name+(gear.label==='∞'?'':', '+gear.label+' nudos'))
      for(const [i,b] of tops.entries())b.setAttribute('aria-pressed',String(i===l.gear))
    }
    put(speed,String(knots))
    put(kmh,metric+' km/h')
  }
  return {show,release}
}

// --- La lona -------------------------------------------------------------
const key='ria-lona'
const known=()=>{try{return localStorage.getItem(key)==='fuera'}catch{return false}}
export const launchCard='lancha'
/** Última tarjeta de los barcos: un bulto tapado. El primer toque levanta la
    lona y el segundo embarca. Quien ya la ha levantado la ve destapada. */
export function tarp(){
  const chip=document.querySelector<HTMLButtonElement>('.choice[data-for=boat] button[data-value='+launchCard+']')
  if(!chip)return
  const name=chip.querySelector('strong')!,kind=chip.querySelector('small')!
  const real=[name.textContent,kind.textContent]
  const cover=new Image()
  cover.alt=''
  cover.className='tarp'
  cover.src=stamped('./ajustes/lancha-lona.webp')
  const open=()=>{
    chip.classList.remove('covered')
    name.textContent=real[0]
    kind.textContent=real[1]
  }
  if(known())return
  chip.append(cover)
  chip.classList.add('covered')
  name.textContent='Bajo la lona'
  kind.textContent='Algo asoma en el rincón del varadero'
  chip.addEventListener('click',e=>{
    if(!chip.classList.contains('covered'))return
    e.stopImmediatePropagation()
    try{localStorage.setItem(key,'fuera')}catch{}
    open()
    chip.classList.add('lifted')
    cover.addEventListener('animationend',()=>cover.remove())
  },true)
}
export type {Launch}
export {launched}
