// Night sailing on screen: the list of lessons, the light on the horizon with
// its question, the card that explains it and the end of the passage. What is
// asked lives in noche.ts, the sailed part in noche-travesia.ts and what is
// drawn on the sea in noche-view.ts.
import './noche.css'
import type {PerspectiveCamera} from 'three/webgpu'
import type {Input,State} from './sim.ts'
import {rad} from './sim.ts'
import {riaBeacons as beacons,shining} from './beacons.ts'
import {caseIds,lessons,lessonOf,markTypes,periodOf,progress,sitting,toneNames,type MarkKind,type NightId,type NightLesson,type Question,type Rhythm,type ShipKind,type Tone} from './noche.ts'
import type {NightPassage,PlacedShip} from './noche-travesia.ts'
import type {NightView} from './noche-view.ts'

type Shoot=(camera:PerspectiveCamera,s:State,level:number)=>void
export type NightHost={
  state:()=>State,input:()=>Input,view:NightView,
  /** Places the camera, or only looks at it, once per drawn frame. */
  film:(shoot?:Shoot)=>void,
  /** Height of the ground, to raise a lighthouse to its lantern. */
  ground:(x:number,z:number)=>number,
  /** Stops the game and keeps the boat as she was; `leave` gives her back. */
  enter:()=>void,leave:()=>void,
  /** The hour of the sky, as its control calls it. */
  /** Dims the whole picture: a full moon hides what the lights have to tell. */
  dim:(share:number)=>void,
  sky:()=>string,setSky:(light:string)=>void,
  /** Starts the passage; `passage` is the one being sailed, if any. */
  sail:()=>void,passage:()=>NightPassage|undefined
}
// Open water between Vigo and Rande, where the PER crossings meet.
const water={x:-1500,z:-1800},eyeHeight=2.6
const far:Record<ShipKind,number>={vela:105,motor:120,buque:850,arrastre:150,pesca:150,singobierno:150,fondeado:150}
/** Share of the moonlit exposure that is left, and what the lamps get back. */
const dark=.32,lamps=1/dark
const hues:Record<Tone,string>={white:'#fff3d6',red:'#ff5a4d',green:'#3fd67c',yellow:'#ffc53d'}
const passage={id:'travesia' as const,title:'Travesía nocturna',about:'Navega tú: un faro, un canal, una cardinal y un arrastrero.'}

export function installNight(host:NightHost){
  const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{
    const el=document.createElement(tag)
    el.textContent=text
    if(cls)el.className=cls
    return el
  }
  const button=(text:string,cls:string,press:()=>void)=>{
    const b=make('button',text,cls)
    b.type='button'
    b.onclick=press
    return b
  }
  let store:Storage|undefined
  try{store=localStorage}catch{}
  const marks=progress(store)

  // ---- The list ----
  const screen=make('dialog'),list=make('ol'),known=make('p','','noche-count')
  screen.id='noche-screen'
  screen.setAttribute('aria-labelledby','noche-heading')
  const heading=make('h2','Navegación nocturna'),head=make('header'),close=button('✕','',()=>screen.close())
  heading.id='noche-heading'
  list.id='noche-list'
  close.id='noche-close'
  close.setAttribute('aria-label','Cerrar la navegación nocturna')
  head.append(heading,close)
  screen.append(head,known,list,make('p','Luces de los barcos, del Reglamento Internacional para Prevenir los Abordajes (RIPA), en el texto consolidado del BOE. Boyas, del sistema IALA, región A, adoptado en España por el Real Decreto 1835/1983. Las boyas de estas prácticas son del juego y no están en la carta real. Es un juego: no sirve para navegar. Tu progreso se guarda solo en este dispositivo.','noche-source'))
  // ---- The stage ----
  const stage=make('div'),bar=make('div'),title=make('h2'),top=make('header'),card=make('div'),ring=make('p'),plan=make('figure')
  stage.id='noche-stage'
  stage.hidden=true
  bar.id='noche-bar'
  bar.setAttribute('aria-hidden','true')
  card.id='noche-card'
  card.setAttribute('role','group')
  card.setAttribute('aria-live','polite')
  card.setAttribute('aria-label','Pregunta')
  ring.id='noche-ring'
  plan.id='noche-plan'
  plan.hidden=true
  const leave=button('✕','',()=>{end();open()})
  leave.id='noche-leave'
  leave.setAttribute('aria-label','Salir de la lección')
  top.append(make('p','Navegación nocturna'),title,leave,bar)
  stage.append(top,plan,ring,card)
  document.body.append(screen,stage)
  const fill=(...parts:(Node|undefined)[])=>card.replaceChildren(...parts.filter(p=>!!p) as Node[])

  function show(){
    const all:{id:NightId,title:string,about:string}[]=[...lessons,passage],next=all.find(l=>!marks.passed(l.id))
    known.textContent=marks.known()+' de '+caseIds.length+' luces reconocidas'
    list.replaceChildren(...all.map((lesson,i)=>{
      const item=make('li'),done=marks.passed(lesson.id),best=marks.best(lesson.id),cases=lessonOf(lesson.id)?.cases.length
      const b=button('',(done?'done ':'')+(lesson===next?'next':''),()=>{
        screen.close()
        if(lesson.id==='travesia')setSail()
        else begin(lessonOf(lesson.id)!)
      })
      b.dataset.night=lesson.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',lesson.title),
        make('em',done?best?best===1?'1 fallo':best+' fallos':'Sin fallos':lesson===next?'Empieza aquí':cases?cases+' luces':'7 min'),
        make('span',lesson.about))
      item.append(b)
      return item
    }))
  }
  function open(){
    show()
    screen.showModal()
  }

  // ---- The hour ----
  let sky:string|undefined
  const dusk=()=>{
    sky??=host.sky()
    if(host.sky()!=='night')host.setSky('night')
    host.dim(dark)
  }
  const dawn=()=>{
    host.dim(1)
    if(sky!==undefined&&sky!=='night')host.setSky(sky)
    sky=undefined
  }

  // ---- A question ----
  type Phase='brief'|'ask'|'solved'
  let active=false,lesson:NightLesson|undefined,turn:ReturnType<typeof sitting>|undefined
  let q:Question|undefined,phase:Phase='brief',last=0,since=0,watch=0,ship:PlacedShip|undefined
  let clock:HTMLElement|undefined,cursor:HTMLElement|undefined
  const eye={x:0,z:0},aim={x:0,y:0,z:0}
  const rhythmOf=(q:Question):{rhythm:Rhythm,tone:Tone}|undefined=>q.scene==='boya'?markTypes[q.mark]:
    q.scene==='faro'?(b=>({rhythm:b.rhythm as Rhythm,tone:b.colour}))(beacons.find(b=>b.name===q.beacon)!):undefined

  function begin(next:NightLesson){
    lesson=next
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('noche')
      host.film(shoot)
    }
    dusk()
    title.textContent=next.title
    turn=sitting(next)
    paint()
    set(next.cases[0],'brief')
    fill(make('h3','Antes de empezar'),make('p',next.brief),make('p',next.note,'noche-small'),button('Empezar','noche-go',ask))
  }
  function set(next:Question,to:Phase){
    q=next
    phase=to
    since=0
    stage.dataset.case=next.id
    stage.dataset.phase=to
    plan.hidden=true
    clock=cursor=undefined
    const s=host.state()
    ship=undefined
    if(next.scene==='faro'){
      const b=beacons.find(b=>b.name===next.beacon)!
      Object.assign(eye,{x:next.x,z:next.z})
      Object.assign(aim,{x:b.x,z:b.z,y:Math.max(b.y,host.ground(b.x,b.z)+3)})
    }else{
      const d=next.scene==='boya'?130:far[next.ship]
      Object.assign(eye,water)
      Object.assign(aim,{x:water.x+Math.sin(next.look*rad)*d,z:water.z-Math.cos(next.look*rad)*d,y:next.scene==='boya'?3.4:next.ship==='buque'?14:next.ship==='vela'?1.6:next.ship==='motor'?2.4:4})
      if(next.scene==='barco')ship={kind:next.ship,x:aim.x,z:aim.z,heading:(next.look+180-next.relative+360)%360,
        speed:next.ship==='fondeado'||next.ship==='singobierno'?0:next.ship==='buque'?6:2.6}
    }
    // The player's boat waits behind the eye, out of the picture.
    const h=Math.atan2(aim.x-eye.x,eye.z-aim.z)
    ring.style.setProperty('--wide',next.scene!=='barco'?'56px':next.ship==='buque'?'min(330px,88vw)':next.ship==='vela'?'120px':'170px')
    ring.dataset.says=next.scene==='barco'?'Este barco':'Esta luz'
    Object.assign(s,{x:eye.x-Math.sin(h)*30,z:eye.z+Math.cos(h)*30,heading:(h/rad+360)%360,speed:0,yaw:0,leeway:0,sway:0,heel:0})
    // A chosen instant, so that no rhythm is caught always at its start.
    s.time+=Math.random()*20
  }
  function ask(){
    const next=turn!.current
    if(!next)return finish()
    set(next,'ask')
    const row=make('div','','noche-options'+(next.options.length===3?'':' two'))
    for(const text of turn!.choices(next)){
      const b=button(text,'',()=>answer(text))
      b.dataset.answer=text
      row.append(b)
    }
    let stop:HTMLElement|undefined
    if(rhythmOf(next)&&!next.id.startsWith('paso-')){
      watch=0
      stop=button('','noche-watch',()=>{watch=0})
      clock=make('b','0,0 s')
      stop.append(clock,make('span','Toca para volver a cero'))
      stop.setAttribute('aria-label','Cronómetro. Toca para volver a cero')
    }
    fill(make('p',next.ask,'noche-ask'),stop,row)
  }
  function answer(text:string){
    if(phase!=='ask'||!q||!turn)return
    const now=q,ok=turn.answer(text)
    marks.note(now.id,ok)
    phase='solved'
    since=0
    stage.dataset.phase=phase
    paint()
    clock=undefined
    const why=make('ul','','noche-why')
    why.append(...now.why.map(w=>make('li',w)))
    const forward=button(turn.current===undefined?'Terminar':'Seguir','noche-go',ask)
    forward.id='noche-next'
    fill(make('h3',(ok?'✓ ':'✗ No: ')+now.right,ok?'noche-ok':'noche-ko'),strip(now),why,
      now.cite?make('p',now.cite,'noche-small'):undefined,forward)
    drawPlan(now)
  }
  /** One turn of the rhythm as a band, with a mark that runs along it. */
  function strip(now:Question){
    const light=rhythmOf(now)
    if(!light)return
    const {rhythm,tone}=light,period=periodOf(rhythm),band=make('div','','noche-strip')
    // A very short rhythm is told several times over.
    const turns=Math.max(1,Math.ceil(5/period))
    for(let i=0;i<turns;i++)for(const [on,off] of rhythm){
      const flash=make('i'),dark=make('u')
      flash.style.flexGrow=String(on)
      flash.style.background=hues[tone]
      dark.style.flexGrow=String(off)
      band.append(flash,dark)
    }
    cursor=make('s')
    band.append(cursor)
    band.dataset.period=String(period*turns)
    band.setAttribute('role','img')
    band.setAttribute('aria-label','Ritmo de la luz '+toneNames[tone])
    return band
  }
  function finish(){
    const l=lesson!,misses=turn!.misses,following=lessons[lessons.findIndex(x=>x.id===l.id)+1] as NightLesson|undefined
    marks.pass(l.id as NightId,misses)
    phase='brief'
    stage.dataset.phase='done'
    plan.hidden=true
    fill(make('h3','Lección hecha','noche-ok'),
      make('p',(misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),
      make('p',l.note),
      following?button('Siguiente: '+following.title,'noche-go',()=>begin(following)):button('Siguiente: '+passage.title,'noche-go',()=>{end();setSail()}),
      button('Volver a la lista','noche-quiet',()=>{end();open()}))
  }
  function paint(){bar.style.setProperty('--done',String(turn?.progress??0))}
  function end(){
    if(!active)return
    active=false
    lesson=turn=q=ship=undefined
    card.replaceChildren()
    plan.hidden=stage.hidden=true
    document.body.classList.remove('noche')
    host.film()
    host.view.draw(undefined,host.state(),undefined)
    dawn()
    host.leave()
  }

  // ---- What the light was, from above ----
  function drawPlan(now:Question){
    if(now.scene==='faro')return
    plan.hidden=false
    const wedge=(from:number,to:number,r:number,fill:string,opacity=.8)=>{
      const p=(a:number)=>(r*Math.sin(a*rad)).toFixed(1)+' '+(-r*Math.cos(a*rad)).toFixed(1)
      return '<path d="M0 0L'+p(from)+'A'+r+' '+r+' 0 '+(to-from>180?1:0)+' 1 '+p(to)+'Z" fill="'+fill+'" opacity="'+opacity+'"/>'
    }
    const hull='<path d="M0-17C8-6 8 8 5 15H-5C-8 8-8-6 0-17Z" fill="#f4eedf" stroke="#0d263e"/>'
    const you=(x:number,y:number,a=0)=>'<g transform="translate('+x+' '+y+') rotate('+a+')"><path d="M0-9C5-3 5 5 3 9H-3C-5 5-5-3 0-9Z" fill="var(--amber)"/></g>'
    const dot=(x:number,y:number,tone:string)=>'<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+tone+'" stroke="#0d263e"/>'
    let art='',name=''
    if(now.scene==='barco'){
      const under=now.ship!=='fondeado'&&now.ship!=='singobierno'
      art='<g transform="translate(0 -14) rotate('+(180-now.relative)+')">'+(!under?'<circle r="38" fill="'+(now.ship==='fondeado'?hues.white:hues.red)+'" opacity=".6"/>':'')+(under?wedge(0,112.5,38,hues.green)+wedge(-112.5,0,38,hues.red)+wedge(112.5,247.5,38,hues.white,.55):'')+hull+'</g>'+you(0,46)+'<text x="12" y="50">Tú</text>'
      name='El otro barco desde arriba, con el arco de cada luz'
    }else{
      const k:MarkKind=now.mark,m=markTypes[k],side={norte:0,este:90,sur:180,oeste:270}[k as 'norte']
      if(side!==undefined){
        art=wedge(side-45,side+45,46,'#3fd67c',.55)+wedge(side+45,side+315,30,'#ff5a4d',.35)+dot(0,0,hues.white)+
          '<text x="0" y="-48" text-anchor="middle">N</text><text x="49" y="4">E</text><text x="0" y="56" text-anchor="middle">S</text><text x="-57" y="4">O</text>'
        name='Verde: el lado del agua buena'
      }else if(k==='peligro'||k==='aguas'||k==='especial'){
        art='<circle r="44" fill="'+(k==='especial'?'#ffc53d':'#3fd67c')+'" opacity=".35"/>'+(k==='peligro'?'<circle r="19" fill="#ff5a4d" opacity=".75"/>':'')+dot(0,0,hues[m.tone])
        name=k==='peligro'?'Agua navegable alrededor de un peligro pequeño':m.name
      }else{
        const out=now.id==='paso-verde',fork=k.startsWith('canal-'),red=k==='babor'||k==='canal-estribor'
        const x=(red?-1:1)*(out?-1:1)
        if(fork){
          const way=k==='canal-estribor'?1:-1
          art='<path d="M0 50V14C0-10 '+way*26+'-16 '+way*28+'-46" stroke="#3fd67c" stroke-width="15" fill="none" opacity=".5"/><path d="M0 8C0-10 '+-way*22+'-20 '+-way*26+'-40" stroke="#bfe0e2" stroke-width="7" fill="none" opacity=".35"/>'+dot(-way*4,-16,hues[m.tone])+you(0,40)
        }else art='<path d="M0 52V-52" stroke="#3fd67c" stroke-width="30" opacity=".35"/>'+dot(x*24,-12,hues[m.tone])+dot(-x*24,-12,hues[red?'green':'red'])+you(0,34)
        art+='<text x="0" y="-52" text-anchor="middle">'+(out?'Mar':'Puerto')+'</text>'
        name='Desde arriba, '+(out?'saliendo a la mar':'entrando a puerto')
      }
    }
    plan.innerHTML='<svg viewBox="-60 -62 120 124" role="img" aria-label="'+name+'">'+art+'</svg>'
  }

  // ---- The camera of a question ----
  /** A little towards the eye, clear of the tower that holds the lantern. */
  function farLight(name:string,from:{x:number,z:number}){
    const b=beacons.find(b=>b.name===name)!,k=14/Math.hypot(b.x-from.x,b.z-from.z)
    return {x:b.x+(from.x-b.x)*k,z:b.z+(from.z-b.z)*k,y:Math.max(b.y,host.ground(b.x,b.z)+3),tone:b.colour,rhythm:b.rhythm}
  }
  const ease=(u:number)=>{const k=Math.min(1,Math.max(0,u));return k*k*(3-2*k)}
  function shoot(camera:PerspectiveCamera,s:State,level:number){
    if(!q)return
    const open=phase==='solved'?ease(since/1.8):0
    const dx=aim.x-eye.x,dz=aim.z-eye.z,d=Math.hypot(dx,dz)
    // Once answered, the eye goes near enough to see what held the light.
    const near=q.scene==='boya'?25:q.scene==='faro'?d:q.ship==='buque'?520:q.ship==='vela'?52:q.ship==='motor'?48:66
    const go=(d-near)*open,ship0=ship
    camera.position.set(eye.x+dx/d*go,level+eyeHeight+(q.scene==='faro'?3:0)+(q.scene==='barco'&&q.ship==='buque'?22*open:0),eye.z+dz/d*go)
    camera.fov=q.scene==='faro'?13:q.scene==='boya'?26:q.ship==='buque'?20+6*open:18+12*open
    camera.near=1.4
    camera.updateProjectionMatrix()
    camera.up.set(0,1,0)
    const lift=q.scene==='boya'?-.75*open:0
    // Follow her most of the way, so that she is seen to move and stays in.
    const lead=.85,fx=ship?(ship.x-aim.x)*lead:0,fz=ship?(ship.z-aim.z)*lead:0
    camera.lookAt(aim.x+fx,level+aim.y+lift,aim.z+fz)
    // Leave the light clear of the card: below it on a tall screen, beside it on a wide one.
    // A ship that is explained sits lower, with her mast clear of the plan.
    if(camera.aspect<1)camera.rotateX(-camera.fov*rad*(q.scene==='barco'?.17-.07*open:.17))
    else camera.rotateY(-camera.fov*rad*camera.aspect*.16)
    camera.updateMatrixWorld()
    const c=host.input()
    host.view.draw({marks:q.scene==='boya'?[{kind:q.mark,x:aim.x,z:aim.z}]:[],ship:ship0,beacon:q.scene==='faro'?farLight(q.beacon,eye):undefined},s,
      {position:camera.position,lens:camera.projectionMatrix.elements[5]},q.scene==='barco'&&open<.12?-1:open*lamps*.6,c,lamps)
    // The ring says which of all the lights is asked about.
    const v=camera.position.clone().set(aim.x,level+aim.y,aim.z).project(camera)
    ring.style.transform='translate('+((v.x+1)*innerWidth/2).toFixed(1)+'px,'+((1-v.y)*innerHeight/2).toFixed(1)+'px)'
  }

  // ---- The passage ----
  let sailing:NightPassage|undefined
  function setSail(){
    dusk()
    host.sail()
    sailing=host.passage()
    host.film(follow)
  }
  const follow:Shoot=(camera,s)=>{
    if(!sailing)return
    host.view.draw({marks:sailing.marks,ship:sailing.ship,beacon:farLight('A Guía',s)},s,{position:camera.position,lens:camera.projectionMatrix.elements[5]},0,host.input(),lamps,24)
  }
  /** Tidies up when the passage is over, or another mode took its place. */
  function ashore(){
    if(!sailing)return
    sailing=undefined
    host.film()
    host.view.draw(undefined,host.state(),undefined)
    dawn()
  }
  function report(done:NightPassage){
    sailing=undefined
    host.film()
    host.view.draw(undefined,host.state(),undefined)
    marks.pass('travesia',done.misses)
    host.enter()
    active=true
    stage.hidden=false
    stage.dataset.phase='done'
    delete stage.dataset.case
    document.body.classList.add('noche')
    title.textContent=passage.title
    bar.style.setProperty('--done','1')
    const rows=make('ul','','noche-why plain')
    rows.append(...done.checks.map(k=>make('li',(k.ok?'✓ ':'✗ ')+k.name+'. '+k.note,k.ok?'noche-ok':'noche-ko')))
    fill(make('h3',done.misses?'Has llegado, con '+(done.misses===1?'1 fallo':done.misses+' fallos'):'Has llegado sin un fallo','noche-ok'),rows,
      button('Repetir la travesía','noche-go',()=>{closeReport(true);setSail()}),button('Volver a la lista','noche-quiet',()=>{closeReport();open()}))
  }
  function closeReport(again=false){
    active=false
    card.replaceChildren()
    stage.hidden=true
    document.body.classList.remove('noche')
    host.leave()
    if(!again)dawn()
  }

  function frame(now:number){
    const dt=last?Math.min(.5,(now-last)/1000):0
    last=now
    if(sailing&&!active){
      const mine=host.passage()
      // «Reiniciar» starts another passage; any other mode ends this one.
      if(!mine)ashore()
      else{
        sailing=mine
        if(mine.score.done)report(mine)
      }
    }
    if(!active)return
    if(host.sky()!=='night')dusk()
    const s=host.state()
    // Read before the clock moves on: this is the instant just drawn.
    const light=q&&rhythmOf(q)
    stage.dataset.lit=!light||shining(light.rhythm as Parameters<typeof shining>[0],s.time)>.9?'yes':'no'
    s.time+=dt
    if(!q)return
    since+=dt
    watch+=dt
    if(clock)clock.textContent=watch.toFixed(1).replace('.',',')+' s'
    if(cursor){
      const period=+cursor.parentElement!.dataset.period!
      cursor.style.left=(100*(s.time%period)/period).toFixed(2)+'%'
    }
    // Her way is shown once answered: she moves off along her course.
    if(ship&&phase==='solved'&&since>1.2&&since<8){
      const v=ship.speed*(ship.kind==='buque'?2:1)
      ship.x+=Math.sin(ship.heading*rad)*v*dt
      ship.z-=Math.cos(ship.heading*rad)*v*dt
    }
  }
  return {open,frame,get active(){return active},
    /** For the recorder and the tests: the question on screen. */
    get now(){return q&&{id:q.id,phase,right:q.right}}}
}
