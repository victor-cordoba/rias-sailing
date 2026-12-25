// The PER crossings on screen: the list in the training dialog, the two
// boats sailing towards each other, the plan seen from above and the card
// that asks and explains. Rules, tracks and saved marks are in per-cruces.ts.
import './per-cruces.css'
import type {Input,State} from './sim.ts'
import {aftermath,boomFor,crossings,deadline,encounter,heelFor,progress,reasons,rules,sitting,caseIds,
  type CrossingId,type CrossingLesson,type Encounter,type Pose} from './per-cruces.ts'

export type CrossingHost={
  state:()=>State,input:()=>Input,
  /** Camera round the boat: degrees from astern towards port, and degrees up. */
  orient:(angle:number,elevation:number)=>void,
  /** Screen pixels of a point of the world, or nothing if out of view. */
  seen:(x:number,y:number,z:number)=>{x:number,y:number}|undefined,
  /** Draws the other boat, or hides her. */
  other:(pose:Pose|undefined,from?:number,wind?:number)=>void,
  /** Stops the game and keeps the boat as she was; `leave` gives her back. */
  enter:()=>void,leave:()=>void,
  /** Opens the training dialog again. */
  back:()=>void
}
// Open water between Vigo and Rande, clear of the regatta line.
const water={x:-1500,z:-1800},breeze=13
const rad=Math.PI/180

export function installCrossings(host:CrossingHost){
  const get=(id:string)=>document.getElementById(id)!
  const screen=get('per-screen') as HTMLDialogElement,list=get('cruce-list')
  const stage=get('cruce-stage'),card=get('cruce-card'),bar=get('cruce-bar'),mark=get('cruce-mark'),plan=get('cruce-plan')
  let store:Storage|undefined
  try{store=localStorage}catch{}
  const marks=progress(store)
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
  const fill=(...parts:(Node|undefined)[])=>card.replaceChildren(...parts.filter(p=>!!p) as Node[])
  const quote=(id:keyof typeof rules)=>make('p','RIPA, '+rules[id].cite+': «'+rules[id].text+'».','per-small')

  function show(){
    const next=crossings.find(l=>!marks.passed(l.id))
    get('cruce-progress').textContent=marks.known()+' de '+caseIds.length+' cruces acertados'
    list.replaceChildren(...crossings.map((lesson,i)=>{
      const item=make('li'),done=marks.passed(lesson.id),best=marks.best(lesson.id)
      const b=button('',(done?'done ':'')+(lesson===next?'next':''),()=>{
        screen.close()
        begin(lesson)
      })
      b.dataset.crossing=lesson.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',lesson.title),
        make('em',done?best?best===1?'1 fallo':best+' fallos':'Sin fallos':lesson===next?'Empieza aquí':lesson.cases.length+' cruces'),
        make('span',lesson.about))
      item.append(b)
      return item
    }))
  }

  type Phase='brief'|'approach'|'after'|'still'
  let active=false,lesson:CrossingLesson|undefined,turn:ReturnType<typeof sitting>|undefined
  let meet:Encounter|undefined,phase:Phase='still',t=0,act:number|undefined,last=0,look=0
  let explain:(()=>void)|undefined

  function begin(next:CrossingLesson){
    lesson=next
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('per')
    }
    get('cruce-title').textContent=next.title
    turn=sitting(next)
    paint()
    set(next.cases[0],'brief')
    fill(make('h3','Antes de empezar'),make('p',next.brief),quote(next.rule),
      make('p','Arriba a la derecha ves los dos barcos desde lo alto, con el viento llegando desde arriba.','per-small'),
      button('Empezar','per-go',ask))
  }
  /** Puts both boats at the start of a meeting. */
  function set(c:Parameters<typeof encounter>[0],to:Phase){
    meet=encounter(c)
    t=0
    act=explain=undefined
    phase=to
    last=0
    look=NaN
    plan.classList.remove('solved')
    stage.dataset.case=c.id
    stage.dataset.phase=to
    place()
  }
  function ask(){
    const c=turn!.current
    if(!c)return finish()
    set(c,'approach')
    const row=make('div','','per-options'),clock=make('div','','cruce-clock')
    const give=button('Cedo el paso','',()=>answer(true)),hold=button('Sigo a rumbo','',()=>answer(false))
    give.dataset.answer='cedo'
    hold.dataset.answer='sigo'
    row.append(give,hold)
    clock.id='cruce-clock'
    fill(make('p','Os vais a encontrar. ¿Qué haces?','per-ask'),row,clock)
  }
  function answer(gives:boolean|undefined){
    if(phase!=='approach'||!meet||!turn)return
    const e=meet,mine=e.gives==='me'
    const ok=turn.answer(gives)
    marks.note(e.case.id,ok)
    act=t
    phase='after'
    stage.dataset.phase=phase
    paint()
    plan.classList.add('solved')
    const duty=mine?'cedes el paso':'sigues a rumbo'
    const title=ok?'✓ Bien, '+duty:gives===undefined?'✗ Sin tiempo: aquí '+duty:'✗ No: aquí '+duty
    const m=e.manoeuvre(t),who=mine?'Tú':'Él'
    const how=m.way==='slow'?(mine?'Aflojas escotas, pierdes arrancada y le dejas pasar por delante.':'Afloja escotas, pierde arrancada y te deja pasar por delante.')
      :e.rule==='13'?(mine?'Cambias el rumbo con decisión y lo adelantas bien abierto.':'Cambia el rumbo con decisión y te adelanta bien abierto.')
      :(m.luffs?(mine?'Orzas':'Orza'):(mine?'Caes':'Cae'))+' con decisión y '+(mine?'pasas por su popa.':'pasa por tu popa.')
    const go=button(turn.done?'Terminar':'Siguiente','per-go',ask)
    go.id='cruce-next'
    const why=make('ul','','cruce-why')
    for(const line of reasons(e))why.append(make('li',line))
    const head=make('h3',title,ok?'per-ok':'per-ko'),done=make('p',who+' '+how[0].toLowerCase()+how.slice(1))
    // First a short card, to watch the manoeuvre. The reasons come when it
    // is over, or as soon as they are asked for.
    explain=()=>{
      explain=undefined
      fill(head,why,done,quote(e.rule),ok?undefined:make('p','Este cruce vuelve a salir dentro de un momento.','per-small'),go)
      go.focus({preventScroll:true})
    }
    const soon=button('Ver por qué','per-quiet',()=>explain?.())
    soon.id='cruce-soon'
    fill(head,done,soon)
    card.dataset.case=e.case.id
  }
  function finish(){
    const l=lesson!,misses=turn!.misses
    marks.pass(l.id as CrossingId,misses)
    phase='still'
    const following=crossings[crossings.findIndex(x=>x.id===l.id)+1]
    fill(make('h3','Lección hecha','per-ok'),
      make('p',(misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),
      make('p','Quien cede el paso maniobra pronto y de forma clara. Quien sigue a rumbo mantiene rumbo y velocidad, y solo maniobra si ve que el otro no se aparta.'),
      quote('16'),quote('17'),
      following?button('Siguiente: '+following.title,'per-go',()=>begin(following)):button('Volver al entrenamiento','per-go',()=>{end();reopen()}),
      button('Repetir esta lección','per-quiet',()=>begin(l)))
  }
  function paint(){bar.style.setProperty('--done',String(turn?.progress??0))}
  function end(){
    if(!active)return
    active=false
    lesson=turn=meet=undefined
    phase='still'
    card.replaceChildren()
    stage.hidden=true
    mark.hidden=true
    document.body.classList.remove('per')
    host.other(undefined)
    host.leave()
  }
  function reopen(){
    show()
    host.back()
  }

  const svg=(id:string)=>get(id) as unknown as SVGGraphicsElement
  /** Writes both boats where the meeting has them now, and draws the plan. */
  function place(){
    const e=meet
    if(!e)return
    const {me,them}=e.at(t,act),s=host.state(),c=host.input(),from=e.from
    Object.assign(s,{x:water.x+me.x,z:water.z+me.z,heading:me.heading,speed:me.speed,boom:boomFor(from,me.heading),heel:heelFor(from,me.heading),
      yaw:0,leeway:0,sway:0,chopFrom:from})
    Object.assign(c,{from,wind:breeze,tiller:0})
    const there={...them,x:water.x+them.x,z:water.z+them.z}
    host.other(there,from,breeze)
    // The camera looks past the boat towards the other one, without jumps.
    // The chase view already aims some 11 degrees to one side of the boat;
    // 8 more keep the other boat beside the sails, not behind them.
    const b=Math.atan2(them.x-me.x,me.z-them.z)/rad-me.heading,off=(b%360+540)%360-180,want=off+11-Math.sign(off)*8
    look=Number.isNaN(look)?want:look+(want-look)*.06
    host.orient(look,13)
    const at=host.seen(there.x,9.5,there.z)
    mark.hidden=!at||at.y>card.getBoundingClientRect().top-4&&!!card.childElementCount
    // The name stays whole on a narrow screen: only its stem follows her.
    if(at)mark.style.transform='translate('+Math.min(innerWidth-62,Math.max(62,at.x)).toFixed(1)+'px,'+at.y.toFixed(1)+'px) translate(-50%,-100%)'
    // The plan: the wind comes from the top, the meeting point in the middle.
    const m=e.at(24),centre=m.me,reach=Math.max(...[e.start.me,e.start.them].map(p=>Math.hypot(p.x-centre.x,p.z-centre.z)))
    const k=44/reach,f=from*rad,cos=Math.cos(f),sin=Math.sin(f)
    const flat=(p:{x:number,z:number})=>{
      const dx=p.x-centre.x,dz=p.z-centre.z
      return [(dx*cos+dz*sin)*k,(-dx*sin+dz*cos)*k]
    }
    // A hull drawn 18 long stands for 8 m, a little enlarged to be read.
    const size=Math.min(1,Math.max(.72,k*8/18*1.5))
    for(const [id,p] of [['me',me],['them',them]] as const){
      const [x,y]=flat(p),boom=boomFor(from,p.heading)*rad
      const g=svg('cruce-'+id)
      g.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+(p.heading-from).toFixed(1)+') scale('+size.toFixed(2)+')')
      const ex=Math.sin(boom)*9,ey=-2+Math.cos(boom)*9
      g.querySelector('.sail')!.setAttribute('d','M0-2Q'+(ex*.5+Math.sign(ex)*2.2*Math.cos(boom)).toFixed(1)+' '+(-2+(ey+2)*.5-Math.abs(Math.sin(boom))*2.2).toFixed(1)+' '+ex.toFixed(1)+' '+ey.toFixed(1))
      const tag=svg('cruce-tag-'+id)
      tag.setAttribute('x',(x+(x>30?-13:9)).toFixed(1))
      tag.setAttribute('y',(y+(y>40?-9:12)).toFixed(1))
      // Where she is bound if nobody acts: both lines end at the same point.
      const way=svg('cruce-way-'+id)
      way.setAttribute('d','M'+x.toFixed(1)+' '+y.toFixed(1)+'L0 0')
    }
  }
  /** Moves the meeting on. Once per frame of the game. */
  function frame(now:number){
    if(!active||!meet)return
    const dt=last?Math.min(.5,(now-last)/1000):0
    last=now
    const s=host.state()
    // The sea keeps moving even with the boats waiting.
    s.time+=dt
    if(phase==='approach'||phase==='after'&&t<act!+aftermath)t+=dt
    if(phase==='after'&&t>=act!+aftermath)explain?.()
    if(phase==='approach'){
      const clock=document.getElementById('cruce-clock')
      clock?.style.setProperty('--left',String(Math.max(0,1-t/deadline)))
      if(t>=deadline)answer(undefined)
    }
    place()
  }
  get('cruce-leave').onclick=()=>{end();reopen()}
  show()
  return {frame,show,get active(){return active},
    /** For the recorder and the tests: the meeting on screen. */
    get now(){return meet&&{id:meet.case.id,phase,t,gives:meet.gives,rule:meet.rule}}}
}
