import {stamped} from './assets.ts'
import type {WebGPURenderer} from 'three/webgpu'
import {crewStage} from './crew-stage.ts'
import {greetTime} from './crew-greet.ts'
import {pacer} from './express-pace.ts'
import type {SkipperId} from './skipper.ts'
import './crew-select.css'

// Looks only: everybody sails the same boat with the same hands.
export const roster:readonly {id:SkipperId,name:string,line:string}[]=[
  {id:'capitan',name:'O Capitán do Carallo',line:'Barba blanca y mil temporales a la espalda.'},
  {id:'gabi',name:'Gabi',line:'Si no acatas sus órdenes, terminarás en el fondo de la ría con Gaspar.'},
  {id:'infiesta',name:'Infiesta',line:'Pirata mediterráneo y cazador profesional de pulpos.'},
  {id:'patoso',name:'Grumete Patoso',line:'Nunca sabes si está dormido en su camarote o preparado para trasluchar.'},
  {id:'pirata',name:'Pirata Fracasado',line:'Va de capitán y no llega ni a grumete. Se le da mejor fardar que navegar. Los fines de semana trabaja con Sito Miñanco para sacarse un extra.'},
  {id:'nemo',name:'Capitán Nemo',line:'El auténtico Capitán Pescanova de toda la vida, pero con nombre de pez.'},
  {id:'gaspar',name:'Gaspar',line:'Antiguo espía de la KGB, ya jubilado. Ahora se dedica a beber albariño y escuchar a Snoop Dogg.'}
]
const greetings:Record<SkipperId,number>={...greetTime,gaspar:3.6}
const pause=6.5

// `heed` hears who is on show, and nobody once it closes: Gaspar brings a song.
// With a `partner` the boat carries two: a switch says whose place is being
// filled, and one press of the big button takes both aboard.
export function crewSelect(renderer:WebGPURenderer,current:SkipperId,leave:(chosen?:SkipperId,second?:SkipperId)=>void,heed?:(shown?:SkipperId)=>void,partner?:SkipperId){
  const stage=crewStage(renderer,roster.map(r=>r.id),roster.map(r=>r.name)),gui=document.createElement('dialog')
  gui.id='crew-select'
  gui.tabIndex=-1
  gui.setAttribute('aria-label','Elige tripulante')
  gui.innerHTML=`
    <div id="crew-still" hidden><i><img alt="" width="96" height="96" draggable="false"></i><strong aria-hidden="true"></strong><span id="crew-wait" hidden>Subiendo a bordo…</span></div>
    <button id="crew-back" class="round" aria-label="Volver sin cambiar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button id="crew-hello" class="round" aria-label="Que salude otra vez"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 12.5 5.700 9.300a1.300 1.300 0 0 1 2.300-1.300l2.200 3.700L7.600 6.900a1.300 1.300 0 0 1 2.300-1.300l2.700 4.700-1.900-4.100a1.300 1.300 0 0 1 2.400-1l2.600 5.600.6-2.600a1.300 1.300 0 0 1 2.600.4c-.2 3.800-.2 7.300-3.200 9.300-3 1.900-6 .6-7.900-2.700ZM3.500 15.500a8 8 0 0 0 3 4M17 3.500a7 7 0 0 1 3 2.500"/></svg></button>
    <button id="crew-prev" class="step" aria-label="Anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.500 3.500 7 12l8.500 8.500"/></svg></button>
    <button id="crew-next" class="step" aria-label="Siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 3.500 17 12l-8.500 8.500"/></svg></button>
    <div id="crew-panel">
      <div id="crew-title" role="status"><h2></h2><p></p></div>
      <div id="crew-role" role="group" aria-label="Puesto a bordo"${partner?'':' hidden'}><button aria-pressed="true">Al timón</button><button aria-pressed="false">De segundo</button></div>
      <div id="crew-cards" role="group" aria-label="Tripulantes">${roster.map(r=>
        `<button data-id="${r.id}" aria-label="${r.name}"><i><img src="${stamped('./tripulacion/'+r.id+'-cara.webp')}" alt="" width="96" height="96" draggable="false"></i><b aria-hidden="true"></b></button>`).join('')}</div>
      <button id="crew-go">¡A bordo!</button>
    </div>`
  document.body.append(gui)
  const el=(id:string)=>gui.querySelector<HTMLButtonElement>('#'+id)!
  const cards=Array.from(gui.querySelectorAll<HTMLButtonElement>('#crew-cards button'))
  let chosen=Math.max(0,roster.findIndex(r=>r.id===current)),slide=chosen,clock=0,since=-.35
  // Who holds each place, helm first, and the place the cards fill now.
  const places=[chosen,partner?roster.findIndex(r=>r.id===partner):-1],roles=Array.from(gui.querySelectorAll<HTMLButtonElement>('#crew-role button'))
  let role=0
  let turn=0,spin=0,grab:{id:number,x:number,from:number,at:number,moved:boolean}|undefined,closed=false,waited=0
  // Never an empty window: while the sailor loads, or if the phone takes the
  // graphics away, the portrait stands in, with the name when there is no sign.
  const still=gui.querySelector<HTMLElement>('#crew-still')!,faces=cards.map(c=>c.querySelector('img')!.src)
  let lost=false
  const lose=()=>{lost=true;gui.classList.add('flat')}
  const pace=pacer(devicePixelRatio),ratio=renderer.getPixelRatio(),canvas=renderer.domElement
  const sharpen=()=>{if(!closed)renderer.setPixelRatio(pace.ratio)}
  const resharpen=()=>requestAnimationFrame(sharpen)
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches

  function choose(i:number,way=1){
    chosen=(i+roster.length)%roster.length
    if(partner){
      // The second never takes the helm's card. A new helm who was going
      // second swaps places with the old one.
      if(role&&chosen===places[0])chosen=(chosen+way+roster.length)%roster.length
      if(!role&&chosen===places[1])places[1]=places[0]
      places[role]=chosen
      cards.forEach((c,j)=>{
        const other=j===places[1-role]
        c.classList.toggle('taken',other)
        c.disabled=other&&role===1
        c.querySelector('b')!.textContent=other?(role?'Timón':'2.º'):''
        c.setAttribute('aria-label',roster[j].name+(other?(role?', al timón':', de segundo'):''))
      })
    }
    const {id,name,line}=roster[chosen],title=gui.querySelector<HTMLElement>('#crew-title')!
    title.querySelector('h2')!.textContent=name
    title.querySelector('p')!.textContent=line
    still.querySelector('img')!.src=faces[chosen]
    still.querySelector('strong')!.textContent=name
    title.classList.remove('new')
    void title.offsetWidth
    title.classList.add('new')
    el('crew-go').setAttribute('aria-label',partner?`¡A bordo! ${roster[places[0]].name} al timón y ${roster[places[1]].name} de segundo`:
      '¡A bordo! '+(id===current?'Seguir con ':'Elegir a ')+name)
    cards.forEach((c,j)=>c.setAttribute('aria-pressed',String(j===chosen)))
    heed?.(id)
    turn=spin=0
    // Start the greeting as the camera arrives.
    since=calm?0:-.3
    waited=0
  }
  function hello(){since=0;spin=0}
  roles.forEach((b,i)=>{b.onclick=()=>{
    if(role===i)return
    role=i
    roles.forEach((r,j)=>r.setAttribute('aria-pressed',String(j===i)))
    choose(places[i])
  }})
  // With one aboard only `chosen` moves: `places` belongs to the pair.
  const aboard=()=>partner?exit(roster[places[0]].id,roster[places[1]].id):exit(roster[chosen].id)
  function exit(id?:SkipperId,second?:SkipperId){
    if(closed)return
    closed=true
    window.removeEventListener('resize',resharpen)
    canvas.removeEventListener('webglcontextlost',lose)
    gui.close();gui.remove();stage.dispose()
    renderer.setPixelRatio(ratio)
    heed?.()
    leave(id,second)
  }
  gui.oncancel=e=>{e.preventDefault();exit()}
  el('crew-back').onclick=()=>exit()
  el('crew-go').onclick=aboard
  el('crew-hello').onclick=hello
  el('crew-prev').onclick=()=>choose(chosen-1,-1)
  el('crew-next').onclick=()=>choose(chosen+1)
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
    else if(e.timeStamp-at<280&&Math.abs(way)>44)choose(chosen-Math.sign(way),-Math.sign(way))
  })
  gui.addEventListener('pointercancel',()=>{grab=undefined})
  gui.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Enter'&&e.target===gui)return aboard()
    const way=e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0
    if(!way)return
    e.preventDefault()
    choose(chosen+way,way)
  }
  gui.onkeyup=e=>e.stopPropagation()
  window.addEventListener('resize',resharpen)
  canvas.addEventListener('webglcontextlost',lose)
  if('isWebGLBackend' in renderer.backend&&(renderer.getContext() as unknown as WebGL2RenderingContext).isContextLost())lose()
  gui.showModal()
  // Focus on the dialog itself: no ring until somebody uses the keyboard.
  gui.focus({preventScroll:true})
  choose(chosen)
  sharpen()

  // The panels leave a window; the person has to fit inside it.
  function room(w:number,h:number){
    const panel=el('crew-panel').getBoundingClientRect(),words=el('crew-title').getBoundingClientRect()
    if(h<=540)return {x:0,y:8,width:panel.left,height:h-14}
    const back=el('crew-back'),top=back.offsetTop+back.offsetHeight*.8
    return {x:0,y:top,width:w,height:Math.max(120,words.top-top-4)}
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
    const free=room(w,h)
    const ready=!lost&&stage.draw({chosen,slide,clock,since,turn,company:Math.min(w,h)>=600&&w>h*.9},free,w,h)
    // Nobody greets an empty pontoon: hold the clock until the file lands.
    if(ready)since+=dt
    waited=ready?0:waited+dt
    el('crew-wait').hidden=lost||waited<.35
    still.hidden=!lost&&waited<.35
    if(!still.hidden)Object.assign(still.style,{left:free.x+'px',top:free.y+'px',width:free.width+'px',height:free.height+'px'})
    if(since>greetings[roster[chosen].id]+pause&&!grab)since=0
  }
  return Object.assign(tick,{pose(i:number,at:number,yaw=0){
    // For the checks and the portraits: a still of one moment.
    choose(i);slide=i;since=at;turn=yaw;clock=at+3
  }})
}
