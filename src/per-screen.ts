// The PER training on screen: the list of lessons and the drill that asks
// for each part on the hull or on a plate. The words and the order are in
// per.ts, the plates in per-laminas.ts and the test of the unit in per-test.ts.
import './per.css'
import {fleet,type BoatId} from './fleet.ts'
import {anchor,drill,lessons,lessonWith,onPlate,parts,viewsOf,nextLesson,progress,termOf,terms,type Lesson,type LessonId,type Point,type TermId,type View} from './per.ts'
import {plates,plateSize,type PlateId} from './per-laminas.ts'
import {exam,examShare,length as testLength,progress as testProgress} from './per-test.ts'

export type PerHost={
  /** Screen pixels of a point of the boat, or nothing if out of view. */
  onScreen:(p:Point)=>{x:number,y:number}|undefined,
  orient:(angle:number,elevation:number)=>void,
  boat:()=>BoatId,
  /** The high side, away from the sails: 1 for starboard, -1 for port. */
  windward:()=>1|-1,
  /** Asks for another hull. It may be refused: read `boat` afterwards. */
  setBoat:(id:BoatId)=>void,
  /** Stops the game on the view that orbits the boat, and gives it back. */
  enter:()=>void,
  leave:()=>void
}

export function installPer(host:PerHost){
  const get=(id:string)=>document.getElementById(id)!
  const screen=get('per-screen') as HTMLDialogElement,list=get('per-list')
  const stage=get('per-drill'),spots=get('per-spots'),card=get('per-card'),bar=get('per-bar')
  let store:Storage|undefined
  try{store=localStorage}catch{}
  const marks=progress(store),tests=testProgress(store)
  const plate=document.createElement('div')
  plate.id='per-plate'
  plate.hidden=true
  stage.prepend(plate)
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

  function show(){
    const next=nextLesson(marks.passed)
    get('per-progress').textContent=marks.known()+' de '+terms.length+' términos acertados'+(next?'':' · Repite la que quieras')
    let part=''
    list.replaceChildren(...(lessons as readonly Lesson[]).flatMap((lesson,i)=>{
      const title=lesson.part===part?[]:[make('li',lesson.part+' · '+parts[lesson.part],'per-part')]
      part=lesson.part
      const id=lesson.id as LessonId,item=make('li'),done=marks.passed(id),best=marks.best(id)
      const b=button('',(done?'done ':'')+(lesson===next?'next':''),()=>{
        screen.close()
        begin(lesson)
      })
      b.dataset.lesson=lesson.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',lesson.title),
        make('em',done?best?best===1?'1 fallo':best+' fallos':'Sin fallos':lesson===next?'Empieza aquí':lesson.terms.length+' términos'),
        make('span',lesson.about))
      item.append(b)
      return [...title,item]
    }),make('li','Ponte a prueba','per-part'),testItem())
  }
  function testItem(){
    const item=make('li'),best=tests.record.best
    const b=button('',best?'done':'',()=>{
      screen.close()
      quiz()
    })
    b.dataset.lesson='test'
    b.append(make('b',best?'✓':'?'),make('strong','Test de la unidad 1'),
      make('em',best?'Mejor: '+best.right+' de '+testLength:testLength+' preguntas'),
      make('span','Cuatro respuestas por pregunta, sobre todo lo anterior.'))
    item.append(b)
    return item
  }

  type Spot={id:TermId,at:Point|readonly [number,number],el:HTMLButtonElement,wide?:number}
  let live:Spot[]=[],sitting:ReturnType<typeof drill>|undefined,lesson:Lesson|undefined
  let lent:BoatId|undefined,active=false,open=true,side:1|-1=1
  const look=([angle,elevation]:View)=>host.orient(angle,elevation)

  /** Puts a drawing in front of the boat, or takes it away. */
  function draw(id?:PlateId){
    plate.hidden=!id
    fit=undefined
    if((plate.dataset.plate??'')===(id??''))return
    plate.dataset.plate=id??''
    plate.innerHTML=id?'<svg viewBox="0 0 '+plateSize.join(' ')+'" aria-hidden="true">'+plates[id].art+'</svg>':''
  }
  /** Lights the part itself, and not only its point. */
  function light(id?:TermId){
    for(const el of plate.querySelectorAll('.lit'))el.classList.remove('lit')
    if(id)for(const el of plate.querySelectorAll('.p-'+id))el.classList.add('lit')
  }
  function place(ids:readonly TermId[],press?:(id:TermId)=>void,on=lesson){
    const boat=host.boat()
    light()
    live=ids.flatMap(id=>{
      const at=on?.plate?onPlate(on,id):anchor(boat,id,side)
      if(!at)return []
      const t=termOf(id),el=button('','per-spot',()=>press?.(id))
      el.dataset.term=id
      el.disabled=!press
      el.setAttribute('aria-label',press?'Punto del barco':t.name)
      el.append(make('i'),make('span',t.name))
      if(t.hue)el.dataset.hue=t.hue
      return [{id,at,el}]
    })
    spots.replaceChildren(...live.map(s=>s.el))
    frame()
  }
  // Where the plate lies, between the title and the card. It slides to its
  // place when the card grows, so that nothing jumps under the finger.
  let fit:{x:number,y:number,k:number}|undefined
  const still=matchMedia('(prefers-reduced-motion:reduce)')
  function settle(){
    const art=plate.firstElementChild as SVGElement|null
    if(!art)return
    const top=stage.querySelector('header')!.getBoundingClientRect().bottom-10,box=card.getBoundingClientRect()
    const wide=innerWidth>innerHeight&&box.left>innerWidth*.4
    const w=(wide?box.left:innerWidth)-20,h=(wide?innerHeight:box.top)-top-12
    const k=Math.max(.3,Math.min(w/plateSize[0],h/plateSize[1],1.7))
    const to={k,x:10+(w-plateSize[0]*k)/2,y:top+(h-plateSize[1]*k)/2}
    const near=fit&&Math.abs(fit.x-to.x)+Math.abs(fit.y-to.y)+Math.abs(fit.k-to.k)*400<1
    if(!fit||near||still.matches)fit=to
    else for(const key of ['x','y','k'] as const)fit[key]+=(to[key]-fit[key])*.22
    art.style.transform='translate('+fit.x.toFixed(2)+'px,'+fit.y.toFixed(2)+'px) scale('+fit.k.toFixed(4)+')'
  }
  const seenAt=(at:Spot['at'])=>at.length===3?host.onScreen(at):fit&&{x:fit.x+at[0]*fit.k,y:fit.y+at[1]*fit.k}
  const spot=(id:TermId)=>live.find(s=>s.id===id)?.el
  function fill(...parts:(Node|undefined)[]){card.replaceChildren(...parts.filter(p=>!!p) as Node[])}
  function paint(){bar.style.setProperty('--done',String(sitting?.progress??0))}

  function raise(){
    if(active)return
    host.enter()
    active=true
    stage.hidden=false
    document.body.classList.add('per')
  }
  function begin(next:Lesson){
    lesson=next
    raise()
    draw(next.plate)
    if(next.boat&&host.boat()!==next.boat){
      lent??=host.boat()
      host.setBoat(next.boat)
    }
    get('per-title').textContent=next.title
    sitting=undefined
    paint()
    if(next.boat&&host.boat()!==next.boat){
      place([])
      fill(make('h3','Aquí no cabe el '+fleet[next.boat].name),
        make('p','Esta lección se hace en ese barco y ahora no hay sitio para cambiarlo. Aléjate del muelle o de la costa y vuelve a entrar.'),
        button('Volver a las lecciones','per-go',()=>{end();reopen()}))
      return
    }
    study(true)
  }
  /** Every name on the boat, to look around before or after the questions. */
  function study(first:boolean){
    const l=lesson!
    side=host.windward()
    if(!l.plate)look(viewsOf(l,side)[0])
    // A tap on a name tells what it is, before any question.
    place(l.terms,id=>{
      light(id)
      for(const s of live)s.el.classList.toggle('right',s.id===id)
      const t=termOf(id)
      hint.replaceChildren(make('strong',t.name+'. '),t.def)
    })
    for(const s of live){
      s.el.classList.add('named')
      s.el.setAttribute('aria-label',termOf(s.id).name)
    }
    const hint=make('p',(l.plate?'':'Arrastra con el dedo para girar el barco'+(l.boat?', el '+fleet[l.boat].name:'')+'. ')+'Toca un nombre para saber qué es. Cuando los tengas, te los pregunto.')
    hint.id='per-hint'
    fill(make('h3',first?'Mira primero':'Repasa los nombres'),hint,
      button(first?'Empezar':'Otra vez','per-go',()=>{
        sitting=drill(l,host.boat(),Math.random,side)
        paint()
        ask()
      }),first?undefined:button('Volver a las lecciones','per-quiet',()=>{end();reopen()}))
  }
  const inside=(name:string)=>name.replace(/^[A-ZÁÉÍÓÚ]/,c=>c.toLowerCase())
  function ask(){
    const q=sitting!.current
    if(!q)return finish()
    if(!lesson!.plate)look(q.view)
    open=true
    const t=termOf(q.term)
    if(q.kind==='find'){
      place(sitting!.terms,answer)
      const p=make('p','','per-ask')
      p.append('Toca ',make('strong',inside(t.name)))
      fill(p)
    }else{
      place([q.term])
      spot(q.term)!.classList.add('asked')
      light(q.term)
      const row=make('div','','per-options')
      for(const id of q.options){
        const b=button(termOf(id).name,'',()=>answer(id))
        b.dataset.option=id
        row.append(b)
      }
      fill(make('p',lesson!.id==='maniobra'||lesson!.id==='escora'?'¿Qué palabra es esta?':'¿Cómo se llama lo señalado?','per-ask'),row)
    }
  }
  function answer(id:TermId){
    const q=sitting?.current
    if(!q||!open)return
    open=false
    const ok=sitting!.answer(id),t=termOf(q.term)
    marks.note(q.term,ok)
    paint()
    for(const s of live)s.el.disabled=true
    const right=spot(q.term)!
    right.classList.remove('asked')
    right.classList.add('named','right')
    light(q.term)
    if(!ok&&q.kind==='find')spot(id)?.classList.add('named','wrong')
    const verdict=make('h3',ok?'✓ '+t.name:'✗ Era '+inside(t.name),ok?'per-ok':'per-ko')
    const go=button(sitting!.done?'Terminar':'Siguiente','per-go',ask)
    go.id='per-next'
    fill(verdict,make('p',t.def),ok?undefined:make('p','Te lo vuelvo a preguntar dentro de un momento.','per-small'),go)
    go.focus({preventScroll:true})
  }
  function finish(){
    const l=lesson!,misses=sitting!.misses
    marks.pass(l.id as LessonId,misses)
    place(l.terms)
    for(const s of live)s.el.classList.add('named')
    if(!l.plate)look(viewsOf(l,side)[0])
    const following=lessons[lessons.findIndex(x=>x.id===l.id)+1]
    fill(make('h3','Lección hecha','per-ok'),
      make('p',(misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),
      following?button('Siguiente: '+following.title,'per-go',()=>begin(following)):button('Hacer el test de la unidad','per-go',quiz),
      button('Repetir esta lección','per-quiet',()=>study(false)))
  }
  /** The test of the unit: nothing is pointed at until it is answered. */
  function quiz(){
    lesson=sitting=undefined
    raise()
    draw()
    side=host.windward()
    const test=exam(tests.record.cases)
    get('per-title').textContent='Test de la unidad 1'
    const done=()=>bar.style.setProperty('--done',String(test.progress))
    const next=()=>{
      const q=test.current
      if(!q)return result()
      draw()
      place([])
      const row=make('div','','per-options'),number=test.number
      for(const text of test.options){
        const b=button(text,'',()=>{
          const ok=test.answer(text),home=lessonWith(q.term),t=termOf(q.term)
          tests.note(q.id,ok)
          done()
          // The answer is shown on its plate, or on the hull being sailed.
          draw(home.plate)
          place([q.term],undefined,home)
          light(q.term)
          const mark=spot(q.term)
          if(mark&&!home.plate)look(viewsOf(home,side).find(v=>Math.sign(v[0])===-Math.sign(anchor(host.boat(),q.term,side)![0]))??viewsOf(home,side)[0])
          mark?.classList.add('named','right')
          const go=button(test.current?'Siguiente':'Ver el resultado','per-go',next)
          go.id='per-next'
          fill(make('h3',ok?'✓ '+q.right:'✗ Era: '+q.right,ok?'per-ok':'per-ko'),make('p',q.why),
            home.plate||mark?undefined:make('p',t.name+': '+t.def,'per-small'),go)
          go.focus({preventScroll:true})
        })
        b.dataset.option=text
        row.append(b)
      }
      fill(make('p','Pregunta '+number+' de '+test.list.length,'per-small'),make('p',q.ask,'per-question'),row)
      card.dataset.question=q.id
    }
    const result=()=>{
      tests.finish(test.right)
      delete card.dataset.question
      draw()
      place([])
      const again=[...new Set(test.missed.map(q=>lessonWith(q.term)))]
      fill(make('h3',test.right+' de '+test.list.length,test.missed.length?undefined:'per-ok'),
        make('p',again.length?'Repasa: '+again.map(l=>l.title).join(' · ')+'.':'Todas bien.'),
        make('p','En el examen, la unidad 1 son '+examShare+' preguntas. Estas las hemos escrito para el juego: no son de examen oficial.','per-small'),
        again.length?button('Repasar: '+again[0].title,'per-go',()=>begin(again[0])):undefined,
        button('Hacer otro test',again.length?'':'per-go',quiz),
        button('Volver a las lecciones','per-quiet',()=>{end();reopen()}))
    }
    done()
    next()
  }
  function end(){
    if(!active)return
    active=false
    sitting=lesson=undefined
    draw()
    delete card.dataset.question
    live=[]
    spots.replaceChildren()
    card.replaceChildren()
    stage.hidden=true
    document.body.classList.remove('per')
    if(lent&&host.boat()!==lent)host.setBoat(lent)
    lent=undefined
    host.leave()
  }
  function reopen(){
    show()
    if(!screen.open)screen.showModal()
  }
  /** Keeps each point over its place on the hull. Once per drawn frame. */
  function frame(){
    if(!active)return
    if(!plate.hidden)settle()
    const seen:{s:Spot,x:number,y:number}[]=[]
    for(const s of live){
      const at=seenAt(s.at)
      s.el.hidden=!at
      if(!at)continue
      s.el.style.transform='translate('+at.x.toFixed(1)+'px,'+at.y.toFixed(1)+'px)'
      seen.push({s,...at})
    }
    // Each name goes under its point, or wherever it covers no other name
    // and no other point: above, to the right or to the left.
    const taken:[number,number,number,number][]=[]
    for(const {s,x,y} of seen.sort((a,b)=>a.y-b.y)){
      if(!s.el.classList.contains('named'))continue
      const label=s.el.lastElementChild as HTMLElement
      const w=(s.wide??=label.getBoundingClientRect().width)/2,h=13
      const tries=[[0,26],[0,-26],[16+w,0],[-16-w,0],[w*.75,26],[-w*.75,26],[w*.75,-26],[-w*.75,-26],[0,52],[0,-52]]
      const free=([dx,dy]:number[])=>{
        const cx=x+dx,cy=y+dy
        return cx-w>4&&cx+w<innerWidth-4&&!taken.some(([l,t,r,b])=>cx-w<r&&cx+w>l&&cy-h<b&&cy+h>t)&&
          !seen.some(o=>o.s!==s&&Math.abs(o.x-cx)<w+9&&Math.abs(o.y-cy)<h+9)
      }
      const [dx,dy]=tries.find(free)??tries[0],cx=x+dx,cy=y+dy
      label.style.transform='translate('+(dx-w).toFixed(0)+'px,'+(dy-h).toFixed(0)+'px)'
      taken.push([cx-w,cy-h,cx+w,cy+h])
    }
  }
  get('per-close').onclick=()=>screen.close()
  get('per-leave').onclick=()=>{end();reopen()}
  screen.onclick=e=>{if(e.target===screen)screen.close()}
  return {open:reopen,frame,get active(){return active}}
}
