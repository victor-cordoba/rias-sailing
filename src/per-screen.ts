// The PER training on screen: the list of lessons and the drill that asks
// for each part on the hull. The words and the order are in per.ts.
import './per.css'
import {fleet,type BoatId} from './fleet.ts'
import {anchor,drill,lessons,viewsOf,nextLesson,progress,termOf,terms,type Lesson,type LessonId,type Point,type TermId,type View} from './per.ts'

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

  function show(){
    const next=nextLesson(marks.passed)
    get('per-progress').textContent=marks.known()+' de '+terms.length+' términos acertados'+(next?'':' · Repite la que quieras')
    list.replaceChildren(...lessons.map((lesson,i)=>{
      const item=make('li'),done=marks.passed(lesson.id),best=marks.best(lesson.id)
      const b=button('',(done?'done ':'')+(lesson===next?'next':''),()=>{
        screen.close()
        begin(lesson)
      })
      b.dataset.lesson=lesson.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',lesson.title),
        make('em',done?best?best===1?'1 fallo':best+' fallos':'Sin fallos':lesson===next?'Empieza aquí':lesson.terms.length+' términos'),
        make('span',lesson.about))
      item.append(b)
      return item
    }))
  }

  type Spot={id:TermId,at:Point,el:HTMLButtonElement,wide?:number}
  let live:Spot[]=[],sitting:ReturnType<typeof drill>|undefined,lesson:Lesson|undefined
  let lent:BoatId|undefined,active=false,open=true,side:1|-1=1
  const look=([angle,elevation]:View)=>host.orient(angle,elevation)

  function place(ids:readonly TermId[],press?:(id:TermId)=>void){
    const boat=host.boat()
    live=ids.flatMap(id=>{
      const at=anchor(boat,id,side)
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
  const spot=(id:TermId)=>live.find(s=>s.id===id)?.el
  function fill(...parts:(Node|undefined)[]){card.replaceChildren(...parts.filter(p=>!!p) as Node[])}
  function paint(){bar.style.setProperty('--done',String(sitting?.progress??0))}

  function begin(next:Lesson){
    lesson=next
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('per')
    }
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
    look(viewsOf(l,side)[0])
    place(l.terms)
    for(const s of live)s.el.classList.add('named')
    fill(make('h3',first?'Mira primero':'Repasa los nombres'),
      make('p','Arrastra con el dedo para girar el barco'+(l.boat?', el '+fleet[l.boat].name:'')+'. Cuando los tengas, te los pregunto.'),
      button(first?'Empezar':'Otra vez','per-go',()=>{
        sitting=drill(l,host.boat(),Math.random,side)
        paint()
        ask()
      }),first?undefined:button('Volver a las lecciones','per-quiet',()=>{end();reopen()}))
  }
  function ask(){
    const q=sitting!.current
    if(!q)return finish()
    look(q.view)
    open=true
    const t=termOf(q.term)
    if(q.kind==='find'){
      place(sitting!.terms,answer)
      const p=make('p','','per-ask')
      p.append('Toca ',make('strong',t.name.replace(/^[A-ZÁÉÍÓÚ]/,c=>c.toLowerCase())))
      fill(p)
    }else{
      place([q.term])
      spot(q.term)!.classList.add('asked')
      const row=make('div','','per-options')
      for(const id of q.options){
        const b=button(termOf(id).name,'',()=>answer(id))
        b.dataset.option=id
        row.append(b)
      }
      fill(make('p','¿Cómo se llama lo señalado?','per-ask'),row)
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
    if(!ok&&q.kind==='find')spot(id)?.classList.add('named','wrong')
    const verdict=make('h3',ok?'✓ '+t.name:'✗ Era '+t.name.replace(/^[A-ZÁÉÍÓÚ]/,c=>c.toLowerCase()),ok?'per-ok':'per-ko')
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
    look(viewsOf(l,side)[0])
    const following=lessons[lessons.findIndex(x=>x.id===l.id)+1]
    fill(make('h3','Lección hecha','per-ok'),
      make('p',(misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),
      following?button('Siguiente: '+following.title,'per-go',()=>begin(following)):button('Volver a las lecciones','per-go',()=>{end();reopen()}),
      button('Repetir esta lección','per-quiet',()=>study(false)))
  }
  function end(){
    if(!active)return
    active=false
    sitting=lesson=undefined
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
    const seen:{s:Spot,x:number,y:number}[]=[]
    for(const s of live){
      const at=host.onScreen(s.at)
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
