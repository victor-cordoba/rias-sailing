import type {WebGPURenderer} from 'three/webgpu'
import {crewStage} from './crew-stage.ts'
import {greetTime} from './crew-greet.ts'
import {pacer} from './express-pace.ts'
import type {SkipperId} from './skipper.ts'
import './crew-select.css'

// Looks only: everybody sails the same boat with the same hands.
export const roster:readonly {id:SkipperId,name:string,badge:string,line:string}[]=[
  {id:'nemo',name:'Capitán Nemo',badge:'Patrón',line:'El auténtico Capitán Pescanova de toda la vida, pero con nombre de pez.'},
  {id:'gabi',name:'Gabi',badge:'Trimmer',line:'Si no acatas sus órdenes, terminarás en el fondo de la ría con Gaspar.'},
  {id:'infiesta',name:'Infiesta',badge:'Proel',line:'Pirata mediterráneo y cazador profesional de pulpos.'},
  {id:'patoso',name:'Grumete Patoso',badge:'Grumete',line:'Nunca sabes si está dormido en su camarote o preparado para trasluchar.'},
  {id:'capitan',name:'O Capitán do Carallo',badge:'Capitán',line:'Barba blanca y mil temporales a la espalda.'},
  {id:'gaspar',name:'Gaspar',badge:'Delfín',line:'Antiguo espía de la KGB, ya jubilado. Ahora se dedica a beber albariño y escuchar a Snoop Dogg.'}
]
const greetings:Record<SkipperId,number>={...greetTime,gaspar:3.6}
const pause=6.5

export function crewSelect(renderer:WebGPURenderer,current:SkipperId,leave:(chosen?:SkipperId)=>void){
  const stage=crewStage(renderer,roster.map(r=>r.id)),gui=document.createElement('dialog')
  gui.id='crew-select'
  gui.setAttribute('aria-label','Elige tripulante')
  gui.innerHTML=`
    <button id="crew-back" class="plain">Volver</button>
    <div id="crew-title"><small>Elige tripulante</small><h2><b></b><em></em></h2><p role="status"></p></div>
    <span id="crew-wait" hidden>Subiendo a bordo…</span>
    <div id="crew-panel">
      <button id="crew-prev" class="step" aria-label="Tripulante anterior">‹</button>
      <div id="crew-cards" role="group" aria-label="Tripulantes">${roster.map(r=>
        `<button data-id="${r.id}" aria-label="${r.name}"><img src="./tripulacion/${r.id}-cara.webp" alt="" width="96" height="96"><span>${r.name.split(' ').pop()}</span></button>`).join('')}</div>
      <button id="crew-next" class="step" aria-label="Tripulante siguiente">›</button>
      <button id="crew-hello" class="plain" aria-label="Que salude otra vez">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 12.5 5.700 9.300a1.300 1.300 0 0 1 2.300-1.300l2.200 3.700L7.600 6.900a1.300 1.300 0 0 1 2.300-1.300l2.700 4.700-1.900-4.100a1.300 1.300 0 0 1 2.400-1l2.600 5.600.6-2.600a1.300 1.300 0 0 1 2.600.4c-.2 3.800-.2 7.300-3.200 9.300-3 1.900-6 .6-7.900-2.700ZM3.500 15.500a8 8 0 0 0 3 4M17 3.500a7 7 0 0 1 3 2.500"/></svg><span>Saludar</span></button>
      <button id="crew-go">A bordo</button>
    </div>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const cards=Array.from(gui.querySelectorAll<HTMLButtonElement>('#crew-cards button'))
  let chosen=Math.max(0,roster.findIndex(r=>r.id===current)),slide=chosen,clock=0,since=-.35
  let turn=0,spin=0,grab:{id:number,x:number,from:number,moved:boolean}|undefined,closed=false,waited=0
  const pace=pacer(devicePixelRatio),ratio=renderer.getPixelRatio(),canvas=renderer.domElement
  const sharpen=()=>{if(!closed)renderer.setPixelRatio(pace.ratio)}
  const resharpen=()=>requestAnimationFrame(sharpen)
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches

  function choose(i:number){
    chosen=(i+roster.length)%roster.length
    const {name,badge,line}=roster[chosen]
    gui.querySelector('h2 b')!.textContent=name
    gui.querySelector('h2 em')!.textContent=badge
    gui.querySelector('p')!.textContent=line
    cards.forEach((c,j)=>c.setAttribute('aria-pressed',String(j===chosen)))
    cards[chosen].scrollIntoView({block:'nearest',inline:'center',behavior:calm?'auto':'smooth'})
    turn=spin=0
    // Start the greeting as the camera arrives.
    since=calm?0:-.3
    waited=0
  }
  function hello(){since=0;spin=0}
  function exit(id?:SkipperId){
    if(closed)return
    closed=true
    window.removeEventListener('resize',resharpen)
    gui.close();gui.remove();stage.dispose()
    renderer.setPixelRatio(ratio)
    leave(id)
  }
  gui.oncancel=e=>{e.preventDefault();exit()}
  el('crew-back').onclick=()=>exit()
  el('crew-go').onclick=()=>exit(roster[chosen].id)
  el('crew-hello').onclick=hello
  el('crew-prev').onclick=()=>choose(chosen-1)
  el('crew-next').onclick=()=>choose(chosen+1)
  cards.forEach((c,i)=>{c.onclick=()=>i===chosen?hello():choose(i)})
  // A drag turns the sailor, a tap asks for the greeting again.
  gui.addEventListener('pointerdown',e=>{
    if(!grab&&!(e.target as Element).closest('button'))grab={id:e.pointerId,x:e.clientX,from:e.clientX,moved:false}
  })
  gui.addEventListener('pointermove',e=>{
    if(grab?.id!==e.pointerId)return
    if(Math.abs(e.clientX-grab.from)>6)grab.moved=true
    if(!grab.moved)return
    spin=(e.clientX-grab.x)*.35
    turn+=(e.clientX-grab.x)*.011
    grab.x=e.clientX
  })
  gui.addEventListener('pointerup',e=>{
    if(grab?.id===e.pointerId&&!grab.moved)hello()
    if(grab?.id===e.pointerId)grab=undefined
  })
  gui.addEventListener('pointercancel',()=>{grab=undefined})
  gui.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const way=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0
    if(!way)return
    e.preventDefault()
    choose(chosen+way)
  }
  gui.onkeyup=e=>e.stopPropagation()
  window.addEventListener('resize',resharpen)
  gui.showModal()
  el('crew-go').focus({preventScroll:true})
  choose(chosen)
  sharpen()

  // The panels leave a window; the person has to fit inside it.
  function room(w:number,h:number){
    const panel=el('crew-panel').getBoundingClientRect(),title=el('crew-title').getBoundingClientRect()
    if(h<=540)return {x:Math.min(w*.3,title.right),y:4,width:w*.4,height:h+18}
    const top=title.bottom+2
    return {x:0,y:top,width:w,height:Math.max(120,panel.top-top-4)}
  }
  function tick(dt:number){
    if(closed)return
    if(pace.frame(dt,true))sharpen()
    clock+=dt
    const goal=chosen-slide
    slide=calm||Math.abs(goal)<.0005?chosen:slide+goal*(1-Math.exp(-dt*7.5))
    if(!grab?.moved){
      turn+=spin*dt
      spin*=Math.exp(-dt*4)
      // Face the player again, for the greeting above all.
      const home=2*Math.PI*Math.round(turn/(2*Math.PI)),busy=since<greetings[roster[chosen].id]
      if(Math.abs(spin)<.3)turn+=(home-turn)*(1-Math.exp(-dt*(busy?5:since>pause-1.2?3:.12)))
    }
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    const ready=stage.draw({chosen,slide,clock,since,turn,company:Math.min(w,h)>=600&&w>h*.9},room(w,h),w,h)
    // Nobody greets an empty pontoon: hold the clock until the file lands.
    if(ready)since+=dt
    waited=ready?0:waited+dt
    el('crew-wait').hidden=waited<.35
    if(since>greetings[roster[chosen].id]+pause&&!grab)since=0
  }
  return Object.assign(tick,{pose(i:number,at:number,yaw=0){
    // For the checks and the portraits: a still of one moment.
    choose(i);slide=i;since=at;turn=yaw;clock=at+3
  }})
}
