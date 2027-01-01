import './launch.css'
import {asked,gears,launched,type Launch} from './launch.ts'
import {stamped} from './assets.ts'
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
/** Parte de la guía que ocupa la marcha avante; por debajo queda atrás. */
const neutral=.74

export function launchPad(s:State,busy:()=>boolean,chosen:(gear:number)=>void){
  const pad=document.createElement('div')
  pad.id='launch-pad'
  pad.setAttribute('role','group')
  pad.setAttribute('aria-label','Mandos de la lancha')
  pad.innerHTML=`<div id="launch-wheel" role="slider" tabindex="0" aria-label="Volante" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">${wheelArt}</div>
  <div class="throttle">
    <div class="pace"><p><b id="launch-speed">0</b><span>nudos<small id="launch-kmh">0 km/h</small></span></p>
      <div class="tops" role="group" aria-label="Velocidad máxima"><span aria-hidden="true">Velocidad máxima</span>${gears.map((g,i)=>
        `<button type="button" data-gear="${i}" aria-pressed="false">${g.name}<i>${g.label}</i></button>`).join('')}</div></div>
    <div id="launch-lever"><u></u><em>N</em><i></i><input id="launch-gas" type="range" min="-100" max="100" value="0" aria-orientation="vertical" aria-label="Palanca de velocidad"></div>
  </div>`
  document.querySelector('footer')!.append(pad)
  const at=<E extends HTMLElement>(q:string)=>pad.querySelector<E>(q)!
  const wheel=at('#launch-wheel'),art=at<HTMLElement>('svg') as unknown as SVGElement,lever=at('#launch-lever'),gas=at<HTMLInputElement>('#launch-gas')
  const speed=at('#launch-speed'),kmh=at('#launch-kmh'),tops=[...pad.querySelectorAll<HTMLButtonElement>('.tops button')]

  // Each control keeps its own finger, so both thumbs work at once.
  let helm:{id:number,last:number,turn:number}|undefined,hand:number|undefined
  const keys=new Set<string>()
  function held(){
    if(helm||!s.launch)return
    s.launch.wheel=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)
  }
  const bearing=(e:PointerEvent)=>{
    const r=wheel.getBoundingClientRect()
    return Math.atan2(e.clientX-r.x-r.width/2,r.y+r.height/2-e.clientY)
  }
  const lock=2.1
  wheel.addEventListener('pointerdown',e=>{
    if(helm||!s.launch)return
    wheel.setPointerCapture(e.pointerId)
    helm={id:e.pointerId,last:bearing(e),turn:s.launch.steer*lock}
  })
  wheel.addEventListener('pointermove',e=>{
    if(helm?.id!==e.pointerId||!s.launch)return
    const now=bearing(e),by=Math.atan2(Math.sin(now-helm.last),Math.cos(now-helm.last))
    helm.last=now
    helm.turn=clamp(helm.turn+by,-lock,lock)
    s.launch.wheel=helm.turn/lock
  })
  const letGo=(e:PointerEvent)=>{if(helm?.id===e.pointerId){helm=undefined;held()}}
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)wheel.addEventListener(type,letGo)

  function push(value:number){
    if(!s.launch)return
    const n=clamp(value)
    s.launch.lever=Math.abs(n)<.07?0:+n.toFixed(2)
  }
  function slide(e:PointerEvent){
    const r=lever.getBoundingClientRect(),inset=18
    const k=clamp((e.clientY-r.y-inset)/(r.height-2*inset),0,1)
    push(k<neutral?1-k/neutral:-(k-neutral)/(1-neutral))
  }
  lever.addEventListener('pointerdown',e=>{
    if(hand!==undefined)return
    hand=e.pointerId
    lever.setPointerCapture(hand)
    slide(e)
  })
  lever.addEventListener('pointermove',e=>{if(hand===e.pointerId)slide(e)})
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)
    lever.addEventListener(type,e=>{if(hand===e.pointerId)hand=undefined})
  // Any other lever laid over the same range moves her too.
  gas.addEventListener('input',()=>push(+gas.value/100))
  for(const button of tops)button.addEventListener('pointerdown',()=>select(+button.dataset.gear!))
  for(const button of tops)button.addEventListener('click',()=>select(+button.dataset.gear!))
  function select(gear:number){
    if(!s.launch||s.launch.gear===gear)return
    s.launch.gear=gear
    chosen(gear)
  }

  // The arrows belong to the launch before the tiller and the sheet hear them.
  window.addEventListener('keydown',e=>{
    if(!s.launch||busy()||e.target instanceof HTMLInputElement&&e.target!==gas||e.target instanceof HTMLSelectElement)return
    if(!/^Arrow(Left|Right|Up|Down)$/.test(e.key))return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.key==='ArrowUp'||e.key==='ArrowDown')push(s.launch.lever+(e.key==='ArrowUp'?.1:-.1))
    else{keys.add(e.key);held()}
  },true)
  window.addEventListener('keyup',e=>{if(keys.delete(e.key))held()},true)
  function release(){
    helm=undefined
    hand=undefined
    keys.clear()
    held()
  }
  window.addEventListener('blur',release)
  document.addEventListener('visibilitychange',release)

  let seen=''
  const put=(el:HTMLElement,text:string)=>{if(el.textContent!==text)el.textContent=text}
  /** Una vez por fotograma. Solo escribe lo que cambia. */
  function show(){
    const l=s.launch
    document.body.classList.toggle('motor',!!l)
    if(!l){seen='';return}
    const turned=Math.round((helm?l.wheel:l.steer)*lock*57.3),way=Math.abs(s.speed)/knot
    const state=[turned,l.lever,l.gear,Math.round(way)].join()
    if(state===seen)return
    seen=state
    art.style.transform='rotate('+turned+'deg)'
    wheel.setAttribute('aria-valuenow',String(Math.round(l.wheel*100)))
    lever.style.setProperty('--at',String(l.lever>=0?neutral*(1-l.lever):neutral-l.lever*(1-neutral)))
    lever.dataset.way=l.lever>0?'ahead':l.lever<0?'astern':''
    gas.value=String(Math.round(l.lever*100))
    gas.setAttribute('aria-valuetext',l.lever?(l.lever<0?'Atrás ':'Avante ')+Math.round(Math.abs(asked(l)))+' nudos':'Punto muerto')
    for(const [i,b] of tops.entries())b.setAttribute('aria-pressed',String(i===l.gear))
    put(speed,String(Math.round(way)))
    put(kmh,Math.round(way*1.852)+' km/h')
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
