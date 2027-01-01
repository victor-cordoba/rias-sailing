// Day shapes and sound signals on screen: the list inside the PER training,
// the ship with its question and the card that explains it. What is asked is
// in per-marcas.ts, the whistle in per-pito.ts and the hulls in per-marcas-view.ts.
import './per-marcas.css'
import type {PerspectiveCamera} from 'three/webgpu'
import type {Input,State} from './sim.ts'
import {rad} from './sim.ts'
import {caseIds,drawn,lessonOf,lessons,progress,sitting,type Question,type Shape,type SignalId,type SignalLesson} from './per-marcas.ts'
import {notes,sound,span,words} from './per-pito.ts'
import {hulls,type Afloat,type DayFleet} from './per-marcas-view.ts'

type Shoot=(camera:PerspectiveCamera,s:State,level:number)=>void
export type SignalHost={
  state:()=>State,input:()=>Input,fleet:DayFleet,
  film:(shoot?:Shoot)=>void,
  /** The hour of the sky, as its control calls it. */
  sky:()=>string,setSky:(light:string)=>void,
  /** Where sound goes, if it is on, and how to turn it on inside a tap. */
  audio:()=>{ctx:AudioContext,out:AudioNode}|undefined,listen:()=>Promise<boolean>,
  /** Stops the game and keeps the boat as she was; `leave` gives her back. */
  enter:()=>void,leave:()=>void,
  /** Opens the training dialog again. */
  back:()=>void
}
// Open water between Vigo and Rande, where the crossings meet.
const water={x:-1500,z:-1800},look=70,eyeHeight=2.6
const lengthOf=(hull:Question['hull'])=>hull==='velero'?8:hulls[hull].length

/** The shapes as a small drawing. Shared with the crossings. */
export function hoistIcon(hoist:readonly Shape[],label='',tall?:number){
  const {body,height,width}=drawn(hoist),box=document.createElement('span')
  box.className='marca-icon'
  box.innerHTML='<svg viewBox="-3 -3 '+(width+6)+' '+(height+6)+'"'+(tall?' height="'+tall+'"':'')+(label?' role="img" aria-label="'+label+'"':' aria-hidden="true"')+'>'+body+'</svg>'
  return box
}

export function installSignals(host:SignalHost){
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
  try{store=localStorage}catch{/* Private mode: nothing is kept. */}
  const marks=progress(store)

  // ---- The list, after the crossings ----
  const screen=document.getElementById('per-screen') as HTMLDialogElement
  const heading=make('h3','Marcas y señales'),known=make('p'),list=make('ol')
  heading.id='marcas-heading'
  known.id='marcas-progress'
  list.id='marcas-list'
  document.getElementById('cruce-list')!.after(heading,known,list)
  // ---- The stage ----
  const stage=make('div'),bar=make('div'),title=make('h2'),top=make('header'),card=make('div'),figure=make('figure')
  stage.id='marcas-stage'
  stage.hidden=true
  bar.id='marcas-bar'
  bar.setAttribute('aria-hidden','true')
  card.id='marcas-card'
  card.setAttribute('role','group')
  card.setAttribute('aria-live','polite')
  card.setAttribute('aria-label','Pregunta')
  figure.id='marcas-figure'
  figure.hidden=true
  const leave=button('✕','',()=>{end();show();host.back()})
  leave.id='marcas-leave'
  leave.setAttribute('aria-label','Salir de la lección')
  top.append(make('p','Entrenamiento PER'),title,leave,bar)
  stage.append(top,figure,card)
  document.body.append(stage)
  const fill=(...parts:(Node|undefined)[])=>card.replaceChildren(...parts.filter(p=>!!p) as Node[])

  function show(){
    const next=lessons.find(l=>!marks.passed(l.id))
    known.textContent=marks.known()+' de '+caseIds.length+' marcas y señales acertadas'
    list.replaceChildren(...(lessons as readonly SignalLesson[]).map((lesson,i)=>{
      const id=lesson.id as SignalId,item=make('li'),done=marks.passed(id),best=marks.best(id)
      const b=button('',(done?'done ':'')+(lesson===next?'next':''),()=>{
        screen.close()
        begin(lesson)
      })
      b.dataset.signal=lesson.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',lesson.title),
        make('em',done?best?best===1?'1 fallo':best+' fallos':'Sin fallos':lesson===next?'Empieza aquí':lesson.cases.length+' '+lesson.unit),
        make('span',lesson.about))
      item.append(b)
      return item
    }))
  }

  // ---- A question ----
  type Phase='brief'|'ask'|'solved'
  let active=false,lesson:SignalLesson|undefined,turn:ReturnType<typeof sitting>|undefined
  let q:Question|undefined,phase:Phase='brief',last=0,since=0,sky:string|undefined
  let heard=Infinity,hush:(()=>void)|undefined,strip:HTMLElement|undefined
  const eye={x:0,z:0},ship={x:0,z:0,heading:0,speed:0},start={x:0,z:0,heading:0}

  function begin(next:SignalLesson){
    lesson=next
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('per')
      sky=host.sky()
      host.film(shoot)
    }
    // By day, or inside the fog. The player's own hour comes back at the end.
    const light=next.id==='niebla'?'fog':'noon'
    if(host.sky()!==light)host.setSky(light)
    title.textContent=next.title
    turn=sitting(next)
    paint()
    set(next.cases[0],'brief')
    const blown=next.cases[0].scene!=='marca'
    const mute=blown&&!host.audio()?button('Activar el sonido','',()=>{void host.listen().then(on=>{mute!.textContent=on?'✓ Sonido activado':'El sonido no arranca';mute!.disabled=on})}):undefined
    if(mute)mute.id='marcas-sound'
    fill(make('h3','Antes de empezar'),make('p',next.brief),
      blown?make('p','Cada señal se oye y también se dibuja: barra larga, pitada larga; barra corta, pitada corta; rayada, campana.','per-small'):undefined,
      mute,button('Empezar','per-go',ask))
  }
  function set(next:Question,to:Phase){
    quiet()
    q=next
    phase=to
    since=0
    strip=undefined
    stage.dataset.case=next.id
    stage.dataset.phase=to
    figure.hidden=true
    Object.assign(eye,water)
    const d=away(next)
    Object.assign(start,{x:water.x+Math.sin(look*rad)*d,z:water.z-Math.cos(look*rad)*d,heading:(look+180-next.relative+360)%360})
    Object.assign(ship,start,{speed:next.scene==='marca'&&['marca-pesca','marca-motorsailer','marca-calado','marca-remolque'].includes(next.id)?1.6:
      next.scene!=='marca'&&next.move!=='quieto'?2.4:0})
    // The player's boat waits behind the eye, out of the picture.
    Object.assign(host.state(),{x:eye.x-Math.sin(look*rad)*40,z:eye.z+Math.cos(look*rad)*40,heading:look,speed:0,yaw:0,leeway:0,sway:0,heel:0})
  }
  /** Far enough for the whole ship to fit across a phone. */
  const away=(q:Question)=>Math.max(38,24+lengthOf(q.hull)*2.6)
  function quiet(){
    hush?.()
    hush=undefined
    heard=Infinity
  }
  function play(){
    if(!q||q.scene==='marca')return
    quiet()
    heard=0
    const graph=host.audio()
    if(graph)hush=sound(graph,q.signal,lengthOf(q.hull)>50)
  }
  /** The signal as a band: what has sounded so far, or the whole of it. */
  function band(signal:string){
    const box=make('div','','marcas-band')
    for(const n of notes(signal)){
      const i=make('i','',n.kind)
      i.style.left=100*n.at/span+'%'
      i.style.width=100*n.long/span+'%'
      box.append(i)
    }
    box.setAttribute('role','img')
    return box
  }
  function ask(){
    const next=turn!.current
    if(!next)return finish()
    set(next,'ask')
    const row=make('div','','per-options')
    for(const text of turn!.choices(next)){
      const b=button(text,'',()=>answer(text))
      b.dataset.answer=text
      row.append(b)
    }
    if(next.scene==='marca')return fill(make('p',next.ask,'per-ask'),row)
    strip=band(next.signal)
    strip.setAttribute('aria-label','Señal: '+words(next.signal))
    const again=button('Repetir la señal','per-quiet',play)
    again.id='marcas-again'
    fill(make('p',next.ask,'per-ask'),strip,row,again)
    play()
  }
  function answer(text:string){
    if(phase!=='ask'||!q||!turn)return
    const now=q,ok=turn.answer(text)
    marks.note(now.id,ok)
    quiet()
    phase='solved'
    since=0
    stage.dataset.phase=phase
    paint()
    const why=make('ul','','cruce-why')
    why.append(...now.why.map(w=>make('li',w)))
    const go=button(turn.current?'Siguiente':'Terminar','per-go',ask)
    go.id='marcas-next'
    strip=undefined
    let shown:HTMLElement|undefined
    if(now.scene!=='marca'){
      shown=band(now.signal)
      shown.classList.add('whole')
      shown.setAttribute('aria-label','Señal: '+words(now.signal))
    }
    if(now.hoist){
      figure.hidden=false
      figure.replaceChildren(hoistIcon(now.hoist,'Su marca, de cerca'))
    }
    fill(make('h3',(ok?'✓ ':'✗ No: ')+now.right,ok?'per-ok':'per-ko'),shown,why,make('p','RIPA, '+now.cite+': «'+now.quote+'».','per-small'),
      ok?undefined:make('p','Vuelve a salir dentro de un momento.','per-small'),go)
    go.focus({preventScroll:true})
  }
  function finish(){
    const l=lesson!,misses=turn!.misses,following=lessons[lessons.findIndex(x=>x.id===l.id)+1] as SignalLesson|undefined
    marks.pass(l.id as SignalId,misses)
    quiet()
    phase='brief'
    stage.dataset.phase='done'
    figure.hidden=true
    fill(make('h3','Lección hecha','per-ok'),
      make('p',(misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),make('p',l.note),
      following?button('Siguiente: '+following.title,'per-go',()=>begin(following)):button('Volver al entrenamiento','per-go',()=>{end();show();host.back()}),
      button('Repetir esta lección','per-quiet',()=>begin(l)))
  }
  function paint(){bar.style.setProperty('--done',String(turn?.progress??0))}
  function end(){
    if(!active)return
    active=false
    quiet()
    lesson=turn=q=strip=undefined
    card.replaceChildren()
    figure.hidden=stage.hidden=true
    document.body.classList.remove('per')
    host.film()
    host.fleet.draw([],host.state())
    if(sky!==undefined&&host.sky()!==sky)host.setSky(sky)
    sky=undefined
    host.leave()
  }

  // ---- The camera ----
  const ease=(u:number)=>{const k=Math.min(1,Math.max(0,u));return k*k*(3-2*k)}
  function shoot(camera:PerspectiveCamera,s:State,level:number){
    if(!q)return
    const lost=q.scene==='niebla'&&phase!=='solved',length=lengthOf(q.hull)
    const list:Afloat[]=[{hull:q.hull,pose:ship,hoist:q.hoist,hidden:lost}]
    if(q.scene==='marca'&&q.tow){
      // More than 200 m from stern to stern, with the same shape on the tow.
      const h=ship.heading*rad
      list.push({hull:'arrastrero',pose:{...ship,x:ship.x-Math.sin(h)*222,z:ship.z+Math.cos(h)*222},hoist:q.hoist})
    }
    host.fleet.draw(list,s,[],host.input(),q.scene==='marca'&&q.tow)
    // Fog: the eye goes near enough to see who it was.
    const d=away(q),near=q.scene==='niebla'&&phase==='solved'?ease(since/2)*.25:0
    const dx=start.x-eye.x,dz=start.z-eye.z
    camera.position.set(eye.x+dx*near,level+eyeHeight+length*.03,eye.z+dz*near)
    // The glasses come up to the shapes, and down again once it is answered.
    const wide=2*Math.atan((length*.44+3.5)/d/Math.min(1,camera.aspect))/rad
    const close=q.scene==='marca'&&phase!=='brief'?phase==='ask'?ease((since-1.2)/1.6):1-ease((since-.3)/1.6):0
    const c=host.fleet.centre(),tall=q.hoist?8+length*.1:8
    const tight=2*Math.atan(tall/d/2/Math.min(.62,1))/rad
    camera.fov=Math.min(64,wide+(tight-wide)*close)
    camera.near=1.2
    camera.updateProjectionMatrix()
    camera.up.set(0,1,0)
    const mid=level+Math.min(9,length*.13)
    camera.lookAt(ship.x+(c.x-ship.x)*close,mid+(c.y-mid)*close,ship.z+(c.z-ship.z)*close)
    // Leave her clear of the card: above it on a tall screen, beside it on a wide one.
    if(camera.aspect<1)camera.rotateX(-camera.fov*rad*.15)
    else camera.rotateY(-camera.fov*rad*camera.aspect*.16)
    camera.updateMatrixWorld()
  }
  /** Moves the sea, the signal and the ship on. Once per frame of the game. */
  function frame(now:number){
    if(!active||!q)return
    const dt=last?Math.min(.5,(now-last)/1000):0
    last=now
    since+=dt
    host.state().time+=dt
    if(heard<Infinity)heard+=dt
    strip?.style.setProperty('--heard',Math.min(100,100*heard/span).toFixed(1)+'%')
    // While she is asked about she keeps her place. Then she does what she said.
    if(phase!=='solved'||since>14)return
    const move=q.scene==='marca'?'avante':q.move,turn=Math.min(1,since/3)
    if(move==='estribor'||move==='babor')ship.heading+=(move==='estribor'?1:-1)*9*turn*dt*(since<7?1:0)
    if(move==='atras')ship.speed=Math.max(-1.3,ship.speed-1.1*dt)
    ship.x+=Math.sin(ship.heading*rad)*ship.speed*dt
    ship.z-=Math.cos(ship.heading*rad)*ship.speed*dt
  }
  show()
  return {frame,show,lessonOf,get active(){return active},
    /** For the recorder and the tests: the question on screen. */
    get now(){return q&&{id:q.id,phase,right:q.right}}}
}
