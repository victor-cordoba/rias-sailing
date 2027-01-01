// The star lessons on screen: the list, the sky under the finger with its
// lines and names, the card that asks and explains, and the leg at the helm.
// What is asked, what is true and what is kept are in estrellas.ts.
import './estrellas.css'
import {apparent,step,type Input,type State} from './sim.ts'
import {altitude,azimuth,beyond,courseName,figures,helm,tend,legs,lessonIds,lessonOf,lessons,polarisSide,progress,sitting,steering,toVec,touched,
  type FigureId,type Helm,type LessonId,type Question,type QuestionLessonId,type Sky,type Vec} from './estrellas.ts'

export type StarHost={
  state:()=>State,input:()=>Input,sky:Sky,
  /** A clear night at this moment. */
  show:(utc:number)=>void,
  /** Turns the eye to a direction of the sky: degrees, and field of view. */
  look:(az:number,alt:number,fov:number)=>void,
  /** Screen pixels of a direction of the sky, or nothing if out of view. */
  spot:(v:Vec)=>{x:number,y:number}|undefined,
  /** Direction of the sky under a point of the screen. */
  under:(x:number,y:number)=>Vec|undefined,
  /** Stops the game and keeps boat, light and camera; `leave` gives them back. */
  enter:()=>void,leave:()=>void
}
// Open water between Vigo and Rande, clear of the regatta line.
const water={x:-1500,z:-1800},breeze=12
const signed=(a:number)=>((a+180)%360+360)%360-180
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))
const wide=78,runSeconds=9
const ns='http://www.w3.org/2000/svg'

export function installStars(host:StarHost){
  const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='',id='')=>{
    const el=document.createElement(tag)
    el.textContent=text
    if(cls)el.className=cls
    if(id)el.id=id
    return el
  }
  const button=(text:string,cls:string,press:()=>void,id='')=>{
    const b=make('button',text,cls,id)
    b.type='button'
    b.onclick=press
    return b
  }
  const draw=<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string|number>,text='')=>{
    const el=document.createElementNS(ns,tag)
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v))
    if(text)el.textContent=text
    return el
  }
  // The list of lessons.
  const dialog=make('dialog','','','star-screen'),list=make('ol','','','star-list'),done=make('p','','','star-progress')
  dialog.setAttribute('aria-labelledby','star-heading')
  const head=make('header'),shut=button('✕','',()=>dialog.close(),'star-close')
  shut.setAttribute('aria-label','Cerrar las lecciones de estrellas')
  head.append(make('h2','Guiarse por las estrellas','','star-heading'),shut)
  dialog.append(head,done,list,make('p','El cielo es el real de la ría en cada fecha y hora. Es un juego para aprender, no una ayuda a la navegación. Tu progreso se guarda solo en este dispositivo.','','star-source'))
  // The lesson, over the sky.
  const stage=make('div','','','star-stage'),title=make('h2'),bar=make('div','','','star-bar'),card=make('div','','','star-card')
  stage.hidden=true
  bar.setAttribute('aria-hidden','true')
  card.setAttribute('role','group')
  card.setAttribute('aria-live','polite')
  card.setAttribute('aria-label','Pregunta')
  const top=make('header'),out=button('✕','',()=>{end();open()},'star-leave')
  out.setAttribute('aria-label','Salir de la lección')
  top.append(make('p','Guiarse por las estrellas'),title,out,bar)
  const field=draw('svg',{id:'star-field','aria-hidden':'true'})
  const clock=make('p','','','star-clock')
  // The boat from above, her bow up, with Polaris round her.
  const plan=draw('svg',{id:'star-plan',viewBox:'-60 -60 120 120','aria-hidden':'true'})
  const turns=make('div','','','star-helm')
  stage.append(field,top,clock,plan,turns,card)
  document.body.append(dialog,stage)

  let store:Storage|undefined
  try{store=localStorage}catch{}
  const marks=progress(store)
  const fill=(...parts:(Node|undefined)[])=>card.replaceChildren(...parts.filter(p=>!!p) as Node[])
  const all=[...lessons,steering]
  function show(){
    const next=all.find(l=>!marks.passed(l.id))
    done.textContent=marks.done()+' de '+lessonIds.length+' lecciones hechas'
    list.replaceChildren(...all.map((l,i)=>{
      const item=make('li'),passed=marks.passed(l.id),best=marks.best(l.id)
      const b=button('',(passed?'done ':'')+(l===next?'next':''),()=>{dialog.close();begin(l.id)})
      b.dataset.lesson=l.id
      b.append(make('b',passed?'✓':String(i+1)),make('strong',l.title),
        make('em',passed?best?best===1?'1 fallo':best+' fallos':'Hecha':l===next?'Empieza aquí':l.id==='gobernar'?'2 travesías':'questions' in l?l.questions.length+' preguntas':''),
        make('span',l.about))
      item.append(b)
      return item
    }))
  }
  function open(){
    show()
    dialog.showModal()
  }

  let active=false,lesson:LessonId='carro',turn:ReturnType<typeof sitting>|undefined,run:Helm|undefined,leg=0,wrong=0
  let question:Question|undefined,solved=false,waiting=false,utc=0,passing=0,last=0,lag=0,rudder=0,note='',shown=''
  const eye={az:0,alt:40,fov:wide}
  let aim:{az:number,alt:number}|undefined

  function place(heading:number,from:number){
    Object.assign(host.state(),{x:water.x,z:water.z,heading,speed:2.4,yaw:0,leeway:0,sway:0,heel:0,boom:signed(from-heading)>0?-33:33,chopFrom:from})
    Object.assign(host.input(),{from,wind:breeze,tiller:0})
  }
  function begin(id:LessonId){
    lesson=id
    run=undefined
    question=undefined
    solved=waiting=false
    wrong=leg=0
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('estrellas')
    }
    last=0
    stage.dataset.phase='brief'
    turn=id==='gobernar'?undefined:sitting(lessonOf(id))
    title.textContent=all.find(l=>l.id===id)!.title
    bar.style.setProperty('--done','0')
    const first=turn?.current
    utc=first?.utc??legs[0].utc
    place(first?.kind==='elige'&&first.heading!==undefined?first.heading:0,90)
    Object.assign(eye,first?.look??{az:0,alt:34})
    aim=undefined
    fill(make('h3','Antes de empezar'),make('p',id==='gobernar'?steering.brief:lessonOf(id).brief),
      button('Empezar','star-go',()=>id==='gobernar'?sail():ask()))
  }
  function ask(){
    const q=turn!.current
    if(!q)return finish(turn!.misses)
    question=q
    solved=false
    utc=q.utc
    passing=q.run?0:NaN
    waiting=!!q.run
    aim=q.look
    stage.dataset.phase=waiting?'pasa':'pregunta'
    stage.dataset.question=q.id
    place(q.kind==='elige'&&q.heading!==undefined?q.heading:q.look.az,q.look.az+90)
    if(waiting)fill(make('p','Mira cómo gira el cielo.','star-ask'))
    else put(q)
  }
  function put(q:Question){
    stage.dataset.phase='pregunta'
    if(q.kind==='toca')return fill(make('p',q.ask,'star-ask'),make('p','Arrastra para mirar alrededor.','star-small'))
    const row=make('div','','star-options')
    for(const text of q.options){
      const b=button(text[0].toUpperCase()+text.slice(1),'',()=>answer(text))
      b.dataset.answer=text
      row.append(b)
    }
    fill(make('p',q.ask,'star-ask'),row)
  }
  function answer(given:string){
    if(!question||!turn||solved||waiting)return
    const q=question,ok=turn.answer(given)
    marks.note(q.id,ok)
    solved=true
    stage.dataset.phase='explica'
    bar.style.setProperty('--done',String(turn.progress))
    const go=button(turn.done?'Terminar':'Siguiente','star-go',ask,'star-next')
    fill(make('h3',ok?'✓ Bien':q.kind==='toca'?'✗ No es esa':'✗ No',ok?'star-ok':'star-ko'),make('p',q.why),
      ok?undefined:make('p','Esta pregunta vuelve a salir dentro de un momento.','star-small'),go)
    go.focus({preventScroll:true})
    if(q.kind!=='toca')return
    // The eye only moves if the star would be left out of view: the figure
    // that leads to it is part of the answer.
    const v=host.sky.at(q.target,utc),p=host.spot(v)
    if(!p||p.x<40||p.x>innerWidth-70||p.y<top.getBoundingClientRect().bottom||p.y>card.getBoundingClientRect().top-24)aim={az:azimuth(v),alt:altitude(v)-9}
  }
  function finish(misses:number){
    marks.pass(lesson,misses)
    question=run=undefined
    stage.dataset.phase='fin'
    bar.style.setProperty('--done','1')
    const next=all[all.findIndex(l=>l.id===lesson)+1]
    fill(make('h3','Lección hecha','star-ok'),
      make('p',(lesson==='gobernar'?'Has gobernado de noche sin compás, solo con el cielo.':misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),
      next?button('Siguiente: '+next.title,'star-go',()=>begin(next.id)):button('Volver a las lecciones','star-go',()=>{end();open()}),
      button('Repetir esta lección','star-quiet',()=>begin(lesson)))
  }

  // The leg at the helm.
  function sail(){
    run=helm(legs[leg],host.sky)
    utc=run.utc
    note=shown=''
    lag=rudder=0
    place(run.leg.heading,run.leg.wind)
    glance('polar')
    stage.dataset.question=run.leg.id
  }
  /** Turns the eye to Polaris, or back over the bow. */
  function glance(to:'polar'|'proa'){
    gaze=to
    aim=undefined
    shown=''
  }
  let gaze:'polar'|'proa'|'libre'='polar'
  function orders(){
    if(!run)return
    if(run.stage==='fin'){
      marks.note(run.leg.id,true)
      if(++leg<legs.length){
        const h=make('h3','✓ Dos horas al '+courseName(run.leg.course),'star-ok')
        run=undefined
        stage.dataset.phase='explica'
        fill(h,make('p','Has comprobado con la Polar y has cambiado de estrella al correrse la primera. Ahora, hacia el '+courseName(legs[leg].course)+'.'),
          button('Seguir','star-go',sail,'star-next'))
      }else finish(wrong)
      return
    }
    const text=run.text()+note
    if(text===shown)return
    if(run.stage!==stage.dataset.phase){
      stage.dataset.phase=run.stage
      gaze=run.stage==='rumbo'||run.stage==='comprueba'?'polar':'proa'
      aim=undefined
    }
    shown=run.text()+note
    fill(make('p',run.text(),'star-ask'),note?make('p',note,'star-ko'):undefined,
      button(gaze==='polar'?'Mirar a la proa':'Mirar a la Polar','star-quiet',()=>{glance(gaze==='polar'?'proa':'polar')},'star-glance'))
    // The two buttons ride on the card, however many lines it takes.
    turns.style.setProperty('--card',card.offsetHeight+'px')
  }
  const hold=(text:string,label:string,way:number)=>{
    const b=button(text,'',()=>{})
    b.dataset.turn=String(way)
    b.setAttribute('aria-label',label)
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);rudder=way}
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{rudder=0}
    b.onkeydown=e=>{if(e.key===' '||e.key==='Enter')rudder=way}
    b.onkeyup=b.onblur=()=>{rudder=0}
    b.oncontextmenu=e=>e.preventDefault()
    return b
  }
  turns.append(hold('◀ Babor','Llevar la proa a babor',-1),hold('Estribor ▶','Llevar la proa a estribor',1))

  // A drag looks around; a tap picks the star under it.
  let grab:{x:number,y:number,moved:boolean}|undefined
  field.onpointerdown=e=>{grab={x:e.clientX,y:e.clientY,moved:false};field.setPointerCapture(e.pointerId)}
  field.onpointermove=e=>{
    if(!grab)return
    const dx=e.clientX-grab.x,dy=e.clientY-grab.y
    if(!grab.moved&&Math.hypot(dx,dy)<9)return
    const k=eye.fov/innerHeight
    eye.az-=dx*k/Math.max(.35,Math.cos(eye.alt*Math.PI/180))
    eye.alt=clamp(eye.alt+dy*k,-5,80)
    aim=undefined
    if(run&&gaze!=='libre'){gaze='libre';shown=''}
    Object.assign(grab,{x:e.clientX,y:e.clientY,moved:true})
  }
  field.onpointerup=e=>{
    const tapped=grab&&!grab.moved
    grab=undefined
    if(!tapped)return
    const v=host.under(e.clientX,e.clientY)
    if(!v)return
    const star=touched(host.sky,utc,v,eye.fov/innerHeight*34)
    if(question?.kind==='toca'&&!solved&&!waiting){
      if(star)answer(star.id)
    }else if(run?.stage==='estrella'){
      note=star?run.choose(star.id,host.state().heading)??'':'Ahí no hay ninguna estrella clara. Prueba otra vez.'
      if(note)wrong++
      shown=''
    }
  }
  field.onpointercancel=()=>{grab=undefined}

  const bits:string[]=[]
  /** The last point in view on the way from `a`, in view, to `b`, out of it. */
  const edge=(a:Vec,b:Vec)=>{
    let near=0,far=1,p=host.spot(a)
    for(let i=0;i<7;i++){
      const k=(near+far)/2,q=host.spot(beyond(a,b,k-1))
      if(q){near=k;p=q}else far=k
    }
    return p
  }
  const line=(a:Vec,b:Vec,cls:string)=>{
    let p=host.spot(a),q=host.spot(b)
    if(!p&&!q)return
    // The figures stop short of their stars, so that these show round.
    const gap=cls==='figure'?5:0,ends=[p,q]
    p??=edge(b,a)
    q??=edge(a,b)
    if(p&&q&&gap){
      const l=Math.hypot(q.x-p.x,q.y-p.y),k=Math.min(.25,gap/l),dx=(q.x-p.x)*k,dy=(q.y-p.y)*k
      if(ends[0])p={...p,x:p.x+dx,y:p.y+dy}
      if(ends[1])q={...q,x:q.x-dx,y:q.y-dy}
    }
    if(p&&q)bits.push(`<path class="${cls}" d="M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}"/>`)
  }
  const dots=(a:Vec,b:Vec)=>{
    for(let i=0;i<12;i++)line(beyond(a,b,i/12-1),beyond(a,b,(i+.45)/12-1),'way')
  }
  const ring=(v:Vec,cls:string,text='')=>{
    const p=host.spot(v)
    if(!p)return
    bits.push(`<circle class="${cls}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="13"/>`)
    if(text){
      const right=p.x>innerWidth-90
      bits.push(`<text x="${(p.x+(right?-18:18)).toFixed(1)}" y="${(p.y+5).toFixed(1)}"${right?' text-anchor="end"':''}>${text}</text>`)
    }
  }
  function figure(id:FigureId,guide:boolean){
    const at=(s:string)=>host.sky.at(s,utc)
    for(const [a,b] of figures[id].lines)line(at(a),at(b),'figure')
    if(!guide)return
    if(id==='carro')dots(beyond(at('merak'),at('dubhe'),.16),beyond(at('merak'),at('dubhe'),4.7))
    else dots(beyond(at('navi'),at('polar'),-.97),beyond(at('navi'),at('polar'),-.12))
  }
  function paint(){
    bits.length=0
    const at=(s:string)=>host.sky.at(s,utc),q=question
    // The way each star has come since the hours began to pass.
    if(q?.run&&utc>q.utc)for(const star of host.sky.bright(utc)){
      if(star.magnitude>3||!host.spot(star))continue
      const n=Math.max(2,Math.ceil((utc-q.utc)/1500e3))
      for(let i=0;i<n;i++)line(host.sky.at(star.id,q.utc+(utc-q.utc)*i/n),host.sky.at(star.id,q.utc+(utc-q.utc)*(i+1)/n),'trail')
    }
    if(q?.kind==='toca'){
      const id=q.figure??(q.target==='polar'&&lesson==='carro'?'carro':q.target==='polar'&&lesson==='casiopea'?'casiopea':undefined)
      if(id&&(solved||q.figure))figure(id,solved||!!q.guide&&q.target==='polar')
      if(solved){
        ring(at(q.target),'right',q.target==='polar'?'Polar':q.target[0].toUpperCase()+q.target.slice(1))
        if(q.target==='dubhe')ring(at('merak'),'plain','Merak')
      }
    }else if(!q&&!run&&(lesson==='carro'||lesson==='casiopea')&&stage.dataset.phase==='brief')figure(lesson,true)
    const polar=q?.kind==='elige'&&lesson==='rumbos'||run||stage.dataset.phase==='brief'&&(lesson==='rumbos'||lesson==='gobernar')
    if(polar)ring(at('polar'),'plain','Polar')
    if(run?.star)ring(at(run.star),'right',host.sky.bright(utc).find(s=>s.id===run!.star)?.name||'Tu estrella')
    // The points of the compass on the horizon, never while they are the answer.
    if(solved||stage.dataset.phase==='brief'||q&&q.utc!==undefined&&lesson==='giro')
      for(const [i,name] of ['N','NE','E','SE','S','SO','O','NO'].entries()){
        const p=host.spot(toVec(i*45,0))
        if(p)bits.push(`<text class="wind" x="${p.x.toFixed(1)}" y="${(p.y-8).toFixed(1)}">${name}</text>`)
      }
    // Where the bow points, to hold the star over it.
    if(run){
      const p=host.spot(toVec(host.state().heading,0)),r=host.spot(toVec(host.state().heading,14))
      if(p&&r)bits.push(`<path class="bow" d="M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${r.x.toFixed(1)} ${r.y.toFixed(1)}"/><text class="wind" x="${p.x.toFixed(1)}" y="${(p.y+18).toFixed(1)}">Proa</text>`)
    }
    field.innerHTML=bits.join('')
    // The plan, for the lessons about courses.
    const heading=run?host.state().heading:q?.kind==='elige'&&lesson==='rumbos'?q.heading??(solved?Math.round(headingFor(q.id)):undefined):undefined
    plan.toggleAttribute('hidden',heading===undefined)
    if(heading!==undefined){
      const a=-heading*Math.PI/180,x=Math.sin(a)*42,y=-Math.cos(a)*42
      const rose=solved?['N','E','S','O'].map((n,i)=>{
        const b=(i*90-heading)*Math.PI/180
        return i?`<text x="${(Math.sin(b)*42).toFixed(1)}" y="${(4-Math.cos(b)*42).toFixed(1)}">${n}</text>`:''
      }).join(''):''
      plan.innerHTML=`<circle r="42"/><path class="hull" d="M0-20C10-8 10 9 6 18H-6C-10 9-10-8 0-20Z"/>${rose}<path class="star" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" d="M0-9 2.500-2.500 9 0 2.500 2.500 0 9-2.500 2.500-9 0-2.500-2.500Z"/>`
    }
  }
  const headingFor=(id:string)=>['norte','nordeste','este','sudeste','sur','sudoeste','oeste','noroeste'].findIndex(n=>id==='pongo-'+n)*45

  /** Once per frame of the game. */
  function frame(now:number){
    if(!active)return
    const dt=last?Math.min(.5,(now-last)/1000):0,s=host.state(),c=host.input()
    last=now
    if(run){
      // The boat really sails: the physics of the game, with the sheet minded.
      lag+=dt
      while(lag>=1/60){
        lag-=1/60
        c.tiller=tend(c.tiller,rudder)
        c.sheet=clamp(Math.abs(apparent(s,c).angle)*.48,8,88)
        step(s,c,1/60)
        run.update(s.heading,1/60)
      }
      utc=run.utc
      if(gaze!=='libre'){
        const v=gaze==='polar'?host.sky.at('polar',utc):toVec(s.heading,0)
        aim={az:azimuth(v),alt:gaze==='polar'?26:14}
      }
      bar.style.setProperty('--done',String((leg+(run.hours+(run.stage==='sigue'?run.share:0))/2)/legs.length))
      const before=run.stage
      if(before!==stage.dataset.phase)note=''
      orders()
    }else s.time+=dt
    if(waiting&&question){
      passing+=dt/runSeconds
      const f=clamp((passing-.12)/.76,0,1)
      utc=question.utc+question.run!*3600e3*f
      if(passing>=1){waiting=false;put(question)}
    }
    if(aim){
      const k=1-Math.exp(-dt*(run?6:4))
      eye.az+=signed(aim.az-eye.az)*k
      eye.alt+=(aim.alt-eye.alt)*k
    }
    host.show(utc)
    host.look(eye.az,eye.alt,eye.fov)
    // What the eye sees, for the simulated student.
    stage.dataset.eye=[eye.az,eye.alt,eye.fov,utc,s.heading].map(v=>+v.toFixed(3)).join(' ')
    stage.dataset.star=run?.star??''
    turns.hidden=!run
    clock.hidden=!(waiting||question&&lesson==='giro'||run)
    clock.textContent=new Date(utc).toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'})
    paint()
  }
  function end(){
    if(!active)return
    active=false
    run=turn=question=undefined
    rudder=0
    card.replaceChildren()
    stage.hidden=true
    document.body.classList.remove('estrellas')
    host.leave()
  }
  return {open,frame,end,get active(){return active},
    /** For the recorder and the simulated student. */
    get now(){return {lesson,phase:stage.dataset.phase,question:question?.id,utc,eye:{...eye},leg:run&&{stage:run.stage,star:run.star,off:run.off(host.state().heading),hours:run.hours,course:run.leg.course}}},
    polarisSide}
}
