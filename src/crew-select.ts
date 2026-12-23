import {stamped} from './assets.ts'
import type {WebGPURenderer} from 'three/webgpu'
import {crewStage} from './crew-stage.ts'
import {greetTime} from './crew-greet.ts'
import {pacer} from './express-pace.ts'
import type {SkipperId} from './skipper.ts'
import {speech,type Line} from './speech.ts'
import {crewName,lines} from './deck-talk.ts'
import './speech.css'
import './crew-select.css'

// Looks only: everybody sails the same boat with the same hands.
export const roster:readonly {id:SkipperId,name:string,line:string}[]=[
  {id:'capitan',name:'O Capitán do Carallo',line:'Barba blanca y mil temporales a la espalda.'},
  {id:'gabi',name:'Gabi',line:'Si no acatas sus órdenes, terminarás en el fondo de la ría con Gaspar.'},
  {id:'infiesta',name:'Infiesta',line:'Pirata mediterráneo y cazador profesional de pulpos.'},
  {id:'patoso',name:'Grumete Patoso',line:'Nunca sabes si está dormido en su camarote o preparado para trasluchar.'},
  {id:'nemo',name:'Capitán Nemo',line:'El auténtico Capitán Pescanova de toda la vida, pero con nombre de pez.'},
  {id:'gaspar',name:'Gaspar',line:'Antiguo espía de la KGB, ya jubilado. Ahora se dedica a beber albariño y escuchar a Snoop Dogg.'}
]
const greetings:Record<SkipperId,number>={...greetTime,gaspar:3.6}
const pause=6.5

// `heed` hears who is on show, and nobody once it closes: Gaspar brings a song.
export function crewSelect(renderer:WebGPURenderer,current:SkipperId,leave:(chosen?:SkipperId)=>void,heed?:(shown?:SkipperId)=>void){
  const stage=crewStage(renderer,roster.map(r=>r.id)),gui=document.createElement('dialog')
  gui.id='crew-select'
  gui.tabIndex=-1
  gui.setAttribute('aria-label','Elige tripulante')
  gui.innerHTML=`
    <div id="crew-talk"></div>
    <span id="crew-wait" hidden>Subiendo a bordo…</span>
    <button id="crew-back" class="round" aria-label="Volver sin cambiar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button id="crew-hello" class="round" aria-label="Que salude otra vez"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 12.5 5.700 9.300a1.300 1.300 0 0 1 2.300-1.300l2.200 3.700L7.600 6.900a1.300 1.300 0 0 1 2.300-1.300l2.700 4.700-1.900-4.100a1.300 1.300 0 0 1 2.400-1l2.600 5.600.6-2.600a1.300 1.300 0 0 1 2.600.4c-.2 3.800-.2 7.300-3.200 9.300-3 1.900-6 .6-7.900-2.700ZM3.500 15.500a8 8 0 0 0 3 4M17 3.500a7 7 0 0 1 3 2.500"/></svg></button>
    <div id="crew-panel">
      <div id="crew-cards" role="group" aria-label="Tripulantes">${roster.map(r=>
        `<button data-id="${r.id}" aria-label="${r.name}"><i><img src="${stamped('./tripulacion/'+r.id+'-cara.webp')}" alt="" width="96" height="96" draggable="false"></i><span aria-hidden="true">${r.name.split(' ').pop()}</span></button>`).join('')}</div>
      <div id="crew-title" role="status"><h2></h2><p></p></div>
      <button id="crew-go"></button>
    </div>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const balloon=speech(gui.querySelector<HTMLElement>('#crew-talk')!,true)
  const hellos=roster.map(({id}):Line=>({tone:id==='gaspar'?'gaspar':'patron',name:crewName[id],text:lines[id].hola[0]}))
  const cards=Array.from(gui.querySelectorAll<HTMLButtonElement>('#crew-cards button'))
  let chosen=Math.max(0,roster.findIndex(r=>r.id===current)),slide=chosen,clock=0,since=-.35
  let turn=0,spin=0,grab:{id:number,x:number,from:number,at:number,moved:boolean}|undefined,closed=false,waited=0
  const pace=pacer(devicePixelRatio),ratio=renderer.getPixelRatio(),canvas=renderer.domElement
  const sharpen=()=>{if(!closed)renderer.setPixelRatio(pace.ratio)}
  const resharpen=()=>requestAnimationFrame(sharpen)
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches

  function choose(i:number){
    chosen=(i+roster.length)%roster.length
    const {id,name,line}=roster[chosen],title=gui.querySelector<HTMLElement>('#crew-title')!
    title.querySelector('h2')!.textContent=name
    title.querySelector('p')!.textContent=line
    title.classList.remove('new')
    void title.offsetWidth
    title.classList.add('new')
    el('crew-go').textContent=(id===current?'Seguir con ':'Elegir a ')+name
    cards.forEach((c,j)=>c.setAttribute('aria-pressed',String(j===chosen)))
    heed?.(id)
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
    heed?.()
    leave(id)
  }
  gui.oncancel=e=>{e.preventDefault();exit()}
  el('crew-back').onclick=()=>exit()
  el('crew-go').onclick=()=>exit(roster[chosen].id)
  el('crew-hello').onclick=hello
  cards.forEach((c,i)=>{c.onclick=()=>i===chosen?hello():choose(i)})
  // A flick calls the next one, a slow drag turns the sailor, a tap asks
  // for the greeting again.
  gui.addEventListener('pointerdown',e=>{
    if(!grab&&!(e.target as Element).closest('button'))grab={id:e.pointerId,x:e.clientX,from:e.clientX,at:e.timeStamp,moved:false}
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
    if(grab?.id!==e.pointerId)return
    const {from,at,moved}=grab,way=e.clientX-from
    grab=undefined
    if(!moved)hello()
    else if(e.timeStamp-at<280&&Math.abs(way)>44)choose(chosen-Math.sign(way))
  })
  gui.addEventListener('pointercancel',()=>{grab=undefined})
  gui.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Enter'&&e.target===gui)return exit(roster[chosen].id)
    const way=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0
    if(!way)return
    e.preventDefault()
    choose(chosen+way)
  }
  gui.onkeyup=e=>e.stopPropagation()
  window.addEventListener('resize',resharpen)
  gui.showModal()
  // Focus on the dialog itself: no ring until somebody uses the keyboard.
  gui.focus({preventScroll:true})
  choose(chosen)
  sharpen()

  // The panels leave a window; the person has to fit inside it.
  function room(w:number,h:number){
    const panel=el('crew-panel').getBoundingClientRect(),cards=el('crew-cards').getBoundingClientRect()
    if(h<=540)return {x:0,y:100,width:panel.left,height:h-106}
    const top=el('crew-back').offsetTop+(h<640?92:100)
    return {x:0,y:top,width:w,height:Math.max(120,cards.top-top-6)}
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
    // The greeting comes with its words, over the head and between the buttons.
    if(ready&&since>.15&&since<greetings[roster[chosen].id]+2.2&&Math.abs(goal)<.3){
      balloon.say(hellos[chosen],since-.15)
      const side=el('crew-back').getBoundingClientRect(),low=h<=540
      balloon.place(stage.mouth(chosen,w,h),{left:side.right+8,right:el('crew-hello').getBoundingClientRect().left-8,top:side.top+(low?0:6),bottom:h})
    }else balloon.hush()
    el('crew-wait').hidden=waited<.35
    if(since>greetings[roster[chosen].id]+pause&&!grab)since=0
  }
  return Object.assign(tick,{pose(i:number,at:number,yaw=0){
    // For the checks and the portraits: a still of one moment.
    choose(i);slide=i;since=at;turn=yaw;clock=at+3
  }})
}
