// The chart lessons on screen: their list in the training dialog, the chart
// worked with a finger and the bearings taken on board. Cases, sums and saved
// marks are in carta.ts; the drawing is in carta-draw.ts. This module brings
// its own markup, so that index.html stays as it was.
import './carta.css'
import type {Input,State} from './sim.ts'
import {rad,signed} from './sim.ts'
import {lens} from './lens.ts'
import {boomFor,heelFor} from './per-cruces.ts'
import {aboard,compassSheet,along,apart,coordText,courseText,courseTo,cut,distance,fix,latText,lessonIds,lessons,lights,lonText,mile,milesText,minute,
  metresText,clock,tideDays,waterOver,place,progress,sights,sitting,slack,waters,type Case,type ChartLesson,type LessonId,type Point} from './carta.ts'
import {deviationCard,rowOf,signedText,toCompass,variationText,wholeVariation,yearOf} from './magnetic.ts'
import {loadSurvey} from './soundings.ts'
import {collar,magenta,painter,type View} from './carta-draw.ts'

export type ChartHost={
  height:(x:number,z:number)=>number,depth:(x:number,z:number)=>number,
  state:()=>State,input:()=>Input,
  /** Degrees the view points to, as last drawn. */
  sight:()=>number,
  /** Screen pixels of a point of the world, or nothing if out of view. */
  seen:(x:number,y:number,z:number)=>{x:number,y:number}|undefined,
  /** The binoculars, which hide the boat and show the shore. */
  glass:(on:boolean)=>void,
  enter:()=>void,leave:()=>void,back:()=>void
}
type Handle={get:()=>Point,move:(p:Point)=>void,loupe?:boolean}
/** `compass` is what the compass showed, when it has to be corrected. */
type Bearing={name:string,mark:Point,bearing:number,compass?:number,
  /** The other mark of a leading line, or of one that passes between both. */
  lined?:{name:string,mark:Point,between?:boolean}}
const green='#0d8a4a',red='#c8321f'

export function installChartLessons(host:ChartHost){
  const screen=document.getElementById('per-screen') as HTMLDialogElement
  const make=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='',id='')=>{
    const el=document.createElement(tag)
    el.textContent=text
    if(cls)el.className=cls
    if(id)el.id=id
    return el
  }
  const button=(text:string,cls:string,press:()=>void)=>{
    const b=make('button',text,cls)
    b.type='button'
    b.onclick=press
    return b
  }
  const count=make('p','','','carta-progress'),list=make('ol','','','carta-list')
  const credit=make('p','Carta de navegación: unidad 11 del mismo temario, apartados 11.1 a 11.7. Las tablas de mareas son inventadas. La carta la dibuja el juego con relieve del IGN y de la Xunta. Los fondos en cursiva son de EMODnet: un modelo, no sondas. En San Simón, sonda de 2012 del INTECMAR (Xunta de Galicia). Ritmo y alcance de los faros, según la Autoridad Portuaria de Vigo; posición, medida en la ortofoto PNOA del IGN. Declinación del modelo WMM-2025 (NOAA). La tablilla de desvíos es de un barco inventado. No sirve para navegar.','','carta-source')
  document.getElementById('per-source')!.before(make('h3','Cartas de navegación','','carta-heading'),count,list)
  document.getElementById('per-source')!.after(credit)

  const stage=make('div','','','carta-stage'),head=make('header'),title=make('h2','','','carta-title'),bar=make('div','','','carta-bar')
  const leave=button('✕','',()=>{end();show();host.back()})
  leave.id='carta-leave'
  leave.setAttribute('aria-label','Salir de la lección')
  bar.setAttribute('aria-hidden','true')
  head.append(make('p','Entrenamiento PER'),title,leave,bar)
  const desk=make('div','','','carta-desk'),canvas=make('canvas','','','carta-map')
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','Carta con el norte arriba. Arrastra para moverla y pellizca para ampliar. Con el teclado, las flechas mueven la herramienta.')
  const closer=button('+','',()=>zoom(1/1.5)),wider=button('−','',()=>zoom(1.5))
  closer.setAttribute('aria-label','Acercar la carta')
  wider.setAttribute('aria-label','Alejar la carta')
  const keys=make('div','','','carta-zoom')
  keys.append(closer,wider)
  desk.append(canvas,keys,make('p','Fondos en cursiva, orientativos · No sirve para navegar','','carta-note'))
  const watch=make('div','','','carta-watch'),reading=make('p','','','carta-reading')
  watch.append(reading)
  const card=make('div','','','carta-card')
  card.setAttribute('role','group')
  card.setAttribute('aria-live','polite')
  card.setAttribute('aria-label','Ejercicio')
  stage.append(head,desk,watch,card)
  stage.hidden=true
  document.body.append(stage)
  const fill=(...parts:(Node|undefined)[])=>card.replaceChildren(...parts.filter(p=>!!p) as Node[])

  let store:Storage|undefined
  try{store=localStorage}catch{}
  const marks=progress(store)
  const all:readonly {id:LessonId,title:string,about:string,size:string}[]=
    [...lessons.map(l=>({id:l.id,title:l.title,about:l.about,size:l.cases.length+' ejercicios'})),{id:aboard.id,title:aboard.title,about:aboard.about,size:'Navegando'}]
  function show(){
    const next=all.find(l=>!marks.passed(l.id))
    count.textContent=marks.known()+' de '+lessonIds.length+' lecciones hechas'
    list.replaceChildren(...all.map((l,i)=>{
      const item=make('li'),done=marks.passed(l.id),best=marks.best(l.id)
      const b=button('',(done?'done ':'')+(l===next?'next':''),()=>{screen.close();begin(l.id)})
      b.dataset.chart=l.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',l.title),
        make('em',done?best?best===1?'1 fallo':best+' fallos':'Sin fallos':l===next?'Empieza aquí':l.size),make('span',l.about))
      item.append(b)
      return item
    }))
  }

  // The view and what lies on the chart. Each exercise fills these in.
  const paint=painter(canvas,host)
  const view:View={x:-9000,z:3000,mpp:40}
  let handles:Handle[]=[],overlay:(()=>void)|undefined,after:(()=>void)|undefined,tapped:((p:Point,x:number,y:number)=>void)|undefined
  let active=false,sea=false,dirty=false,moving=false,held:Handle|undefined
  let lesson:ChartLesson|undefined,turn:ReturnType<typeof sitting>|undefined
  const redraw=()=>{dirty=true}
  const clear=()=>{handles=[];overlay=after=tapped=held=undefined;redraw()}
  const X=(p:Point)=>paint.X(view,p),Y=(p:Point)=>paint.Y(view,p)
  const ground=(x:number,y:number):Point=>({x:view.x+(x-paint.size.w/2)*view.mpp,z:view.z+(y-paint.size.h/2)*view.mpp})
  const bound=()=>{
    view.mpp=Math.min(75,Math.max(7,view.mpp))
    view.x=Math.min(12000,Math.max(-20000,view.x))
    view.z=Math.min(16500,Math.max(-9000,view.z))
  }
  function zoom(by:number){
    view.mpp*=by
    bound()
    redraw()
  }
  /** Fits points in the chart, clear of the border and of the keys. */
  function frameOn(points:readonly Point[],room=62){
    const {w,h}=paint.size,xs=points.map(p=>p.x),zs=points.map(p=>p.z)
    const [l,r,t,b]=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
    view.x=(l+r)/2
    view.z=(t+b)/2
    view.mpp=Math.max((r-l)/Math.max(60,w-2*(collar.side+room)),(b-t)/Math.max(60,h-2*(collar.top+room)),14)
    bound()
    redraw()
  }

  // Strokes over the chart, all in screen pixels.
  function stroke(points:readonly (readonly [number,number])[],colour:string,width=2,dash:number[]=[]){
    const c=paint.ctx
    c.setLineDash(dash)
    c.lineCap=c.lineJoin='round'
    c.strokeStyle=colour
    c.lineWidth=width
    c.beginPath()
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.stroke()
    c.setLineDash([])
  }
  function grip(p:Point,colour=magenta){
    const c=paint.ctx,x=X(p),y=Y(p)
    c.beginPath()
    c.arc(x,y,21,0,7)
    c.fillStyle=colour+'26'
    c.fill()
    c.strokeStyle=colour
    c.lineWidth=1.6
    c.stroke()
    stroke([[x-9,y],[x-3,y]],colour);stroke([[x+3,y],[x+9,y]],colour)
    stroke([[x,y-9],[x,y-3]],colour);stroke([[x,y+3],[x,y+9]],colour)
  }
  function dot(p:Point,colour:string,name=''){
    const c=paint.ctx,x=X(p),y=Y(p)
    c.beginPath()
    c.arc(x,y,5,0,7)
    c.fillStyle=colour
    c.fill()
    c.strokeStyle='#fff'
    c.lineWidth=2
    c.stroke()
    if(name){
      c.font=paint.font(14,700)
      c.textAlign='center'
      c.textBaseline='middle'
      paint.label(name,x,y-15,colour)
    }
  }
  /** A cross whose lines reach the four borders. */
  function cross(p:Point,colour:string){
    const x=X(p),y=Y(p),{w,h}=paint.size
    stroke([[collar.side,y],[w-collar.side,y]],colour,1.4,[6,4])
    stroke([[x,collar.top],[x,h-collar.top]],colour,1.4,[6,4])
  }
  /** Where those lines meet the scales, over the border. */
  function reads(p:Point,colour:string){
    const x=X(p),y=Y(p),{w,h}=paint.size
    for(const a of [0,w-collar.side-1])stroke([[a,y],[a+collar.side+1,y]],colour,2)
    for(const b of [0,h-collar.top-1])stroke([[x,b],[x,b+collar.top+1]],colour,2)
  }
  /** The protractor: a rose of degrees with north up. */
  function rose(p:Point,r:number){
    const c=paint.ctx,x=X(p),y=Y(p)
    c.beginPath()
    c.arc(x,y,r,0,7)
    c.arc(x,y,r-27,0,7,true)
    c.fillStyle='#fffdf5d9'
    c.fill()
    for(const e of [r,r-27]){c.beginPath();c.arc(x,y,e,0,7);c.strokeStyle='#22313c99';c.lineWidth=1;c.stroke()}
    c.textAlign='center'
    c.textBaseline='middle'
    for(let a=0;a<360;a+=5){
      const s=Math.sin(a*rad),k=-Math.cos(a*rad),long=a%30===0?9:a%10===0?7:4
      stroke([[x+s*r,y+k*r],[x+s*(r-long),y+k*(r-long)]],'#22313c',a%30===0?1.6:.9)
      if(a%30)continue
      c.font=paint.font(10.5,700)
      c.fillStyle=a?'#22313c':red
      c.fillText(a?String(a).padStart(3,'0'):'N',x+s*(r-18),y+k*(r-18))
    }
  }
  function ruler(a:Point,b:Point,colour:string,name=true){
    const xa=X(a),ya=Y(a),xb=X(b),yb=Y(b),n=Math.hypot(xb-xa,yb-ya)||1,ux=(xb-xa)/n,uy=(yb-ya)/n
    stroke([[xa,ya],[xb,yb]],colour,2.4)
    // The head shows the sense of the course.
    if(name&&n>30){
      const x=xa+ux*n*.6,y=ya+uy*n*.6
      stroke([[x-9*ux-5*uy,y-9*uy+5*ux],[x,y],[x-9*ux+5*uy,y-9*uy-5*ux]],colour,2.4)
    }
  }
  /** The three norths over the chart. Real angles would be one line. */
  function norths(heading:number){
    const c=paint.ctx,{w,h}=paint.size,x=w/2,y=h/2+8,r=Math.min(w-2*collar.side,h-2*collar.top)*.42,sheet=compassSheetOf(heading)
    c.beginPath()
    c.arc(x,y,r,0,7)
    c.fillStyle='#fffdf5ec'
    c.fill()
    c.strokeStyle='#22313c55'
    c.lineWidth=1
    c.stroke()
    const ray=(angle:number,reach:number,colour:string,name:string,width=2)=>{
      const s=Math.sin(angle*rad),k=-Math.cos(angle*rad)
      stroke([[x,y],[x+s*reach,y+k*reach]],colour,width)
      stroke([[x+s*reach-8*s-4*k,y+k*reach-8*k+4*s],[x+s*reach,y+k*reach],[x+s*reach-8*s+4*k,y+k*reach-8*k-4*s]],colour,width)
      c.font=paint.font(12.5,700)
      c.textAlign='center'
      c.textBaseline='middle'
      paint.label(name,x+s*(reach+11),y+k*(reach+11),colour)
    }
    const times=7
    ray(0,r*.84,'#22313c','Verdadero')
    ray(sheet.variation*times,r*.62,magenta,'Magnético')
    ray(sheet.total*times,r*.38,'#0b6fa4','De aguja')
    c.font=paint.font(10.5,600)
    paint.label('Ángulos exagerados',x,y+r*.35,'#22313c')
  }
  /** The two towers over the bow, the rear one off to the right. */
  function towers(){
    const c=paint.ctx,{w,h}=paint.size,half=Math.min(150,w/2-collar.side-8),x=w/2,y=h/2
    c.fillStyle='#fffdf5f5'
    c.fillRect(x-half,y-92,2*half,184)
    c.fillStyle='#a9cfe0'
    c.fillRect(x-half,y+38,2*half,54)
    c.fillStyle='#8d9a72'
    c.beginPath();c.moveTo(x-half,y+38);c.lineTo(x-half,y+22);c.quadraticCurveTo(x+10,y-8,x+half,y+10);c.lineTo(x+half,y+38);c.fill()
    const tower=(tx:number,base:number,tall:number,colour:string)=>{
      c.beginPath();c.moveTo(tx-7,base);c.lineTo(tx-5,base-tall);c.lineTo(tx+5,base-tall);c.lineTo(tx+7,base);c.closePath()
      c.fillStyle='#fff';c.fill();c.strokeStyle='#22313c';c.lineWidth=1.4;c.stroke()
      c.beginPath();c.arc(tx,base-tall-5,5,0,7);c.fillStyle=colour;c.fill();c.stroke()
    }
    tower(x+34,y+6,44,'#ffd54a')
    tower(x-16,y+32,40,'#ffd54a')
    c.font=paint.font(13,700)
    c.textAlign='center'
    c.textBaseline='middle'
    paint.label('De atrás',x+52,y-60,'#22313c')
    paint.label('De delante',x-44,y-28,'#22313c')
    paint.label('Lo que ves por la proa',x,y+72,'#22313c')
  }
  /** A cut through the water: chart, tide and what there is in all. */
  function section(chart:number,height:number){
    const c=paint.ctx,{w,h}=paint.size,half=Math.min(150,w/2-collar.side-8),x=w/2,top=h/2-96,tall=192
    const low=Math.min(0,-chart)-.5,high=Math.max(height,-chart)+.6
    const at=(m:number)=>top+(high-m)/(high-low)*tall,bed=at(-chart),sea=at(height),zero=at(0)
    c.fillStyle='#fffdf5f5'
    c.fillRect(x-half,top,2*half,tall)
    c.fillStyle='#a9d3e8'
    c.fillRect(x-half,sea,2*half,bed-sea)
    c.fillStyle='#c9b27c'
    c.fillRect(x-half,bed,2*half,top+tall-bed)
    stroke([[x-half,zero],[x+half,zero]],magenta,1.6,[6,4])
    c.textAlign='center'
    c.textBaseline='middle'
    const span=(px:number,a:number,b:number,colour:string,text:string)=>{
      const s=Math.sign(b-a)||1
      stroke([[px,a],[px,b]],colour,2.2)
      if(Math.abs(b-a)>14)for(const [e,d] of [[a,s],[b,-s]])stroke([[px-4,e+6*d],[px,e],[px+4,e+6*d]],colour,2.2)
      c.font=paint.font(12.5,700)
      paint.label(text,px,(a+b)/2,colour)
    }
    span(x-half*.62,zero,sea,'#0b6fa4','Marea '+metresText(height))
    span(x-half*(chart<0?-.02:.62),zero,bed,'#6b4b12',(chart<0?'Asoma ':'Carta ')+metresText(Math.abs(chart)))
    span(x+half*.6,sea,bed,green,'Sonda '+metresText(waterOver(chart,height)))
    c.font=paint.font(10.5,600)
    paint.label('Cero de la carta',x+half*(chart<0?-.62:0),zero+(chart<0?9:-8),magenta)
  }
  /** A day of the tide table. The tide in use is marked once answered. */
  function table(day:keyof typeof tideDays,row?:number){
    const box=make('div','','carta-tablet carta-tides'),grid=make('dl')
    box.append(make('p',tideDays[day].name+': hora y altura de cada marea'))
    tideDays[day].tides.forEach((t,i)=>{
      const cell=make('div','',i===row?'on':'')
      cell.append(make('dt',(t.high?'Pleamar ':'Bajamar ')+clock(t.at)),make('dd',metresText(t.height)))
      grid.append(cell)
    })
    box.append(grid)
    return box
  }
  const compassSheetOf=(heading:number)=>{const variation=wholeVariation();return {variation,total:variation+(deviationCard.find(([row])=>row===rowOf(heading))![1])}}
  /** The deviation card. The row in use is marked only once answered. */
  function tablet(heading?:number){
    const box=make('div','','carta-tablet')
    box.append(make('p','Tablilla de desvíos de tu barco'))
    const grid=make('dl')
    for(const [row,off] of deviationCard){
      const cell=make('div','',heading!==undefined&&rowOf(heading)===row?'on':'')
      cell.append(make('dt',courseText(row)),make('dd',signedText(off)))
      grid.append(cell)
    }
    box.append(grid)
    return box
  }
  const roseSize=()=>Math.min(104,paint.size.w*.27)

  const say=(text:string,cls='')=>make('p',text,cls)
  const options=(list:readonly string[],press:(right:boolean,text:string)=>void,row3=false)=>{
    // Bare figures fit side by side and leave more chart in sight.
    const row=make('div','','per-options'+(list.every(t=>t.length<13)&&row3?' carta-row':''))
    const mixed=list.map((text,i)=>({text,i}))
    for(let i=mixed.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[mixed[i],mixed[j]]=[mixed[j],mixed[i]]
    }
    row.append(...mixed.map(({text,i})=>{
      const b=button(text,'',()=>press(i===0,text))
      b.dataset.option=String(i)
      return b
    }))
    return row
  }
  const check=(text:string,press:()=>void)=>{
    const b=button(text,'per-go',press)
    b.id='carta-check'
    return b
  }

  function begin(id:LessonId){
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('per')
    }
    clear()
    stage.dataset.lesson=id
    stage.dataset.case=''
    if(id===aboard.id)return setSail()
    desktop()
    const l=lesson=lessons.find(l=>l.id===id)! as ChartLesson
    title.textContent=l.title
    turn=sitting(l.cases)
    advance()
    fill(make('h3','Antes de empezar'),say(l.brief),button('Empezar','per-go',ask))
    paint.resize()
    const first=l.cases[0]
    frameOn('view' in first?first.view:[place('Cabo Home'),place('Cabo Vicos'),place('Torre de Toralla')])
  }
  /** The chart in front, and the game behind it at rest. */
  let asked=false
  function desktop(){
    if(!asked){
      asked=true
      // Without the survey the chart keeps the model everywhere.
      loadSurvey().then(s=>{paint.sound(s);redraw()}).catch(()=>{asked=false;console.warn('Sin la sonda de San Simón')})
    }
    if(sea)host.glass(false)
    sea=false
    stage.classList.remove('sea')
  }
  const advance=()=>bar.style.setProperty('--done',String(turn?.progress??0))

  function ask(){
    const c=turn!.current
    if(!c)return finish()
    clear()
    stage.dataset.case=c.id
    stage.dataset.phase='ask'
    exercise(c)
  }
  /** Card first, then the framing: the card decides how much chart is left. */
  function set(points:readonly Point[],...parts:(Node|undefined)[]){
    fill(...parts)
    paint.resize()
    frameOn(points)
  }
  function exercise(c:Case){
    const question=make('p',c.ask,'per-ask')
    if(c.kind==='tap'){
      set(c.view,question,say('Si no los distingues, amplía la carta.','per-small'))
      tapped=(_,x,y)=>{
        const near=paint.shownLights(view).map(l=>({l,d:Math.hypot(l.px-x,l.py-y)})).sort((a,b)=>a.d-b.d)[0]
        if(!near||near.d>34)return
        const right=lights.find(l=>l.name===c.light)!,ok=near.l.text===right.text
        overlay=()=>{ring(right,green);if(!ok)ring(near.l,red)}
        verdict(c,ok,ok?undefined:'Has tocado '+near.l.name+', que lleva «'+near.l.text+'».')
      }
    }else if(c.kind==='choice'){
      const {tide}=c,figure=tide?.chart??c.figure
      set(c.view,question,typeof c.card==='number'?tablet():undefined,tide&&table(tide.day),options(c.options,(ok,text)=>{
        if(tide)overlay=()=>section(tide.chart,tideDays[tide.day].tides[tide.row].height)
        verdict(c,ok,ok?undefined:'Has elegido «'+text+'».')
      },true))
      overlay=()=>{
        if(c.line)ruler(...c.line,magenta,false)
        if(c.course){ruler(...c.course,magenta);dot(c.course[0],magenta,'A');dot(c.course[1],magenta,'B')}
        // The chart drops a figure that falls on the one of a contour line.
        if(c.spot&&figure!==undefined)sounding(c.spot,figure)
        if(c.spot)ring(c.spot,magenta)
        if(c.norths!==undefined)norths(c.norths)
        if(c.lights)towers()
      }
    }else if(c.kind==='place'){
      const p=along(c.target,c.id==='situa-1'?140:310,2600)
      const goal=make('p','','per-ask')
      goal.append(make('span',c.ask+' '),make('strong',coordText(c.target)))
      set([along(c.target,45,4200),along(c.target,225,4200)],goal,check('Comprobar',()=>{
        const off=distance(p,c.target),ok=off<slack.place
        handles=[]
        overlay=()=>{cross(c.target,green);if(!ok)cross(p,red);dot(p,ok?green:red)}
        after=()=>{reads(c.target,green);if(!ok)reads(p,red)}
        verdict(c,ok,ok?undefined:'La tuya estaba en '+coordText(p)+', a '+milesText(off)+'.')
      }))
      carry(p)
      overlay=()=>{cross(p,magenta);grip(p)}
      after=()=>reads(p,magenta)
    }else if(c.kind==='read'){
      set([along(c.target,45,4200),along(c.target,225,4200)],question,options(c.options,(ok,text)=>verdict(c,ok,ok?undefined:'Has leído '+text+'.')))
      overlay=()=>{cross(c.target,magenta);dot(c.target,magenta)}
      after=()=>reads(c.target,magenta)
    }else if(c.kind==='distance')dividers(c)
    else if(c.kind==='measure')measure(c)
    else if(c.kind==='trace')trace(c)
    else if(c.kind==='reckon')reckon(c)
    else plot(c.marks.map(m=>({...m,mark:place(m.name),lined:m.lined===undefined?undefined:{name:m.lined,mark:place(m.lined),between:m.between}})),c.ask,p=>{
      const off=distance(p,c.target),ok=off<slack.fix
      landed(p,c.target,ok)
      verdict(c,ok,ok?'Situación: '+coordText(c.target)+'.':'El cruce queda a '+milesText(off)+' de tu punto.')
    },[c.target],c.card!==undefined)
  }
  function sounding(p:Point,metres:number){
    const k=paint.ctx,x=X(p),y=Y(p),text=Math.abs(metres).toFixed(1).replace('.',',')
    k.beginPath()
    k.arc(x,y,18,0,7)
    k.fillStyle=metres<0?'#b2cda0':'#8ec4e2'
    k.fill()
    k.font=paint.font(13,700)
    k.textAlign='center'
    k.textBaseline='middle'
    k.fillStyle='#22313c'
    k.fillText(text,x,y)
    if(metres<0){const r=k.measureText(text).width/2;k.fillRect(x-r,y+7,2*r,1.4)}
  }
  function ring(p:Point,colour:string){
    const c=paint.ctx
    c.beginPath()
    c.arc(X(p),Y(p),19,0,7)
    c.strokeStyle=colour
    c.lineWidth=3
    c.stroke()
  }
  const inset=26
  const within=(p:Point)=>{
    const {w,h}=paint.size,a=collar.side+inset,b=collar.top+inset
    return ground(Math.min(w-a,Math.max(a,X(p))),Math.min(h-b,Math.max(b,Y(p))))
  }
  /** Lets the finger carry a point; `p` changes in place. */
  function carry(p:Point){
    // It starts within reach, whatever the size of the chart.
    Object.assign(p,within(p))
    handles.push({get:()=>p,loupe:true,move(q){p.x=q.x;p.z=q.z}})
    redraw()
  }
  function dividers(c:Case&{kind:'distance'}){
    const a=place(c.from),b=place(c.to),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2}
    const p=along(mid,250,1500),q=along(mid,70,1500),note=say('Arrastra las dos puntas.','per-small')
    const compass=(m:Point,n:Point,colour:string)=>{
      const xa=X(m),ya=Y(m),xb=X(n),yb=Y(n),d=Math.hypot(xb-xa,yb-ya)||1
      // The hinge stands off the line that joins both points, upwards.
      const sx=(yb-ya)/d*(xb>xa?1:-1),sy=-Math.abs(xb-xa)/d,rise=Math.max(34,Math.min(80,d*.55))
      const hx=(xa+xb)/2+sx*rise,hy=(ya+yb)/2+sy*rise
      stroke([[xa,ya],[hx,hy],[xb,yb]],'#ffffffcc',7)
      stroke([[xa,ya],[hx,hy],[xb,yb]],colour,3.4)
      const k=paint.ctx
      k.beginPath();k.arc(hx,hy,7,0,7);k.fillStyle=colour;k.fill();k.strokeStyle='#fff';k.lineWidth=2;k.stroke()
    }
    set([a,b],make('p',c.ask,'per-ask'),note,check('Llevar a la escala',()=>{
      const near=(u:Point,v:Point)=>distance(u,v)<slack.legs
      if(!(near(p,a)&&near(q,b)||near(p,b)&&near(q,a))){
        note.textContent='Aún no: cada punta tiene que caer en el centro de su símbolo. Amplía si lo necesitas.'
        note.className='per-ko'
        return
      }
      // Standing on the scale of latitudes, one point on a whole minute.
      handles=[]
      const d=distance(a,b),h=paint.size.h,m=view.mpp
      const lat=(z:number)=>(42.244-z/(minute.lat*60))*60,zOf=(l:number)=>(42.244-l/60)*minute.lat*60
      const foot=zOf(Math.ceil(lat(view.z+(d/2)))),edge=()=>view.x+(paint.size.w/2-collar.side)*view.mpp
      if(d/m>h-2*collar.top-20)zoom(d/m/(h-2*collar.top-20))
      const low=()=>({x:edge(),z:foot}),high=()=>({x:edge(),z:foot-d})
      overlay=()=>{
        dot(a,magenta);dot(b,magenta)
        const y0=Y(low()),y1=Y(high()),x=paint.size.w-collar.side,hx=x-Math.max(40,Math.min(90,(y0-y1)*.4)),hy=(y0+y1)/2
        for(const y of [y0,y1])stroke([[collar.side,y],[x,y]],magenta+'66',1,[4,4])
        stroke([[x,y0],[hx,hy],[x,y1]],'#ffffffcc',7)
        stroke([[x,y0],[hx,hy],[x,y1]],magenta,3.4)
        const k=paint.ctx
        k.beginPath();k.arc(hx,hy,7,0,7);k.fillStyle=magenta;k.fill()
      }
      after=()=>{
        const w=paint.size.w
        for(const p of [low(),high()])stroke([[w-collar.side,Y(p)],[w,Y(p)]],magenta,2)
      }
      fill(make('p','Una punta está en un minuto entero. ¿Cuántas millas hay hasta la otra?','per-ask'),
        options(c.options,(ok,text)=>verdict(c,ok,ok?undefined:'Has leído '+text+'.')))
      stage.dataset.phase='scale'
      redraw()
    }))
    carry(p)
    carry(q)
    overlay=()=>{compass(p,q,magenta);grip(p);grip(q)}
  }
  function measure(c:Case&{kind:'measure'}){
    const q=along(c.a,courseTo(c.a,c.b)+70,distance(c.a,c.b)*.55),note=say('Arrastra la punta de la regla desde A.','per-small')
    set([c.a,c.b],make('p',c.ask,'per-ask'),note,check('Poner el transportador',()=>{
      if(distance(q,c.b)>slack.legs){
        note.textContent='Aún no: la punta tiene que caer en B.'
        note.className='per-ko'
        return
      }
      handles=[]
      overlay=()=>{rose(c.a,roseSize());ruler(c.a,c.b,magenta);dot(c.a,magenta);dot(c.b,magenta,'B')}
      frameOn([c.a,along(c.a,0,2600),along(c.a,90,2600),along(c.a,180,2600),along(c.a,270,2600)],20)
      stage.dataset.phase='rose'
      fill(make('p','¿Qué rumbo llevas de A a B?','per-ask'),options(c.options,(ok,text)=>verdict(c,ok,ok?undefined:'Has leído '+text+'.')))
    }))
    carry(q)
    overlay=()=>{ruler(c.a,q,magenta);dot(c.a,magenta,'A');dot(c.b,magenta,'B');grip(q)}
  }
  function trace(c:Case&{kind:'trace'}){
    const ask=make('p','','per-ask')
    ask.append(make('span',c.ask+' '),make('strong',courseText(c.course)))
    let q:Point
    const right=()=>along(c.a,c.course,3600)
    set([along(c.a,45,4300),along(c.a,225,4300)],ask,say('Gira la regla hasta que cruce el transportador por ese número.','per-small'),check('Comprobar',()=>{
      const mine=courseTo(c.a,q),ok=apart(mine,c.course)<=slack.course
      handles=[]
      overlay=()=>{rose(c.a,roseSize());ruler(c.a,right(),green);if(!ok)ruler(c.a,q,red);dot(c.a,magenta)}
      verdict(c,ok,ok?undefined:'La tuya marca '+courseText(mine)+'.')
    }))
    q=along(c.a,c.course+(c.id==='traza-245'?100:-120),(roseSize()+30)*view.mpp)
    carry(q)
    overlay=()=>{rose(c.a,roseSize());ruler(c.a,q,magenta);dot(c.a,magenta);grip(q)}
  }
  /** Course and distance at once: the handle carries both. */
  function reckon(c:Case&{kind:'reckon'}){
    const reach=distance(c.a,c.target),q=along(c.a,c.course+75,reach*.6)
    const text=(p:Point)=>courseText(courseTo(c.a,p))+' · '+milesText(distance(c.a,p))
    const tag=(p:Point,colour:string)=>{
      const k=paint.ctx,y=Y(p)
      k.font=paint.font(16,700)
      k.textAlign='center'
      k.textBaseline='middle'
      const wide=k.measureText(text(p)).width/2+collar.side+4
      const tx=Math.min(paint.size.w-wide,Math.max(wide,X(p))),ty=y+(y>collar.top+50?-36:36),half=k.measureText(text(p)).width/2+5
      k.fillStyle='#fffdf5f0'
      k.fillRect(tx-half,ty-11,2*half,22)
      paint.label(text(p),tx,ty,colour)
    }
    set([c.a,c.target,...[0,90,180,270].map(b=>along(c.a,b,1500))],make('p',c.ask,'per-ask'),c.card===undefined?undefined:tablet(),
      say('Lleva la punta hasta el rumbo'+(c.card===undefined?'':' verdadero')+' y las millas que te salgan.','per-small'),check('Estaré aquí',()=>{
        const ok=apart(courseTo(c.a,q),c.course)<=slack.course&&Math.abs(distance(c.a,q)-reach)<=slack.reckon
        handles=[]
        overlay=()=>{ruler(c.a,c.target,green);if(!ok)ruler(c.a,q,red);dot(c.a,magenta,'A');dot(c.target,green,clock(c.arrive))}
        verdict(c,ok,ok?'Situación de estima: '+coordText(c.target)+'.':'Has puesto '+text(q)+'. Era '+text(c.target)+'.')
      }))
    carry(q)
    overlay=()=>{rose(c.a,Math.min(72,roseSize()));ruler(c.a,q,magenta);dot(c.a,magenta,'A');grip(q);tag(q,magenta)}
  }
  /** Draws each bearing with a ruler that turns on its mark, then the fix. */
  function plot(lines:readonly Bearing[],intro:string,done:(p:Point)=>void,extra:readonly Point[]=[],correct=false){
    const drawn:number[]=[]
    const far=(b:number,mark:Point)=>along(mark,b+180,30000)
    const lined=()=>lines.forEach((l,i)=>{
      if(drawn[i]===undefined)return
      ruler(l.mark,far(drawn[i],l.mark),'#22313c',false)
      dot(l.mark,'#22313c')
      if(l.lined)dot(l.lined.mark,'#22313c')
    })
    function line(i:number){
      const l=lines[i]
      if(!l)return point()
      const start=l.bearing+(i%2?-34:34),ask=make('p','','per-ask'),
        note=say(l.lined?intro+' Gira la regla hasta que pase por los dos.':lines[0].lined?'Gira la regla hasta que llegue al punto con esa demora.':
          i?'Lo mismo con la segunda.':intro+' Gira la regla hasta que llegue al punto con esa demora.','per-small')
      let q:Point,turned=start
      if(l.lined)ask.append(make('span',l.lined.between?'Oposición: ':'Enfilación: '),make('strong',l.lined.name+(l.lined.between?' y ':' delante de ')+l.name))
      else ask.append(make('span','Demora de '+l.name+': '),make('strong',correct?courseText(l.compass!)+' de aguja':courseText(l.bearing)))
      set([...lines.flatMap(l=>l.lined?[l.mark,l.lined.mark]:[l.mark]),...extra],ask,note,correct?tablet():undefined,check('Trazar la línea',()=>{
        if(apart(turned,l.bearing)>slack.bearing){
          note.textContent=l.lined?'Aún no: la línea tiene que pasar por '+l.lined.name+' y por '+l.name+'.':'Aún no: la regla marca '+courseText(turned)+(correct?'. En la carta va la demora verdadera: la de aguja más la corrección total.':'.')
          note.className='per-ko'
          return
        }
        drawn[i]=l.bearing
        handles=[]
        line(i+1)
      }))
      stage.dataset.phase='line-'+i
      // The handle stays on the seaward side, within the chart.
      let reach=Math.min(150,paint.size.w*.36)
      do q=along(l.mark,start+180,reach*view.mpp)
      while(distance(q,within(q))>1&&(reach-=10)>60)
      handles=[{get:()=>q,move(p){
        q=p
        turned=Math.round(courseTo(p,l.mark))%360
      }}]
      overlay=()=>{
        lined()
        ruler(far(turned,l.mark),l.mark,magenta,false)
        const c=paint.ctx,x=X(q),y=Y(q),s=Math.sin(turned*rad),k=-Math.cos(turned*rad)
        // The head points to the mark: a bearing is read from the boat.
        const tx=X(l.mark)-s*26,ty=Y(l.mark)-k*26
        stroke([[tx-10*s-6*k,ty-10*k+6*s],[tx,ty],[tx-10*s+6*k,ty-10*k-6*s]],magenta,2.6)
        ring(l.mark,magenta)
        if(l.lined)ring(l.lined.mark,magenta)
        grip(q)
        c.font=paint.font(17,700)
        c.textAlign='center'
        c.textBaseline='middle'
        paint.label(courseText(turned),x,y+(y>60?-34:36),magenta)
      }
      redraw()
    }
    function point(){
      const p={...(fix(lines[0].mark,lines[0].bearing,lines[1].mark,lines[1].bearing)!)}
      Object.assign(p,along(p,20,1800))
      fill(make('p','Lleva el punto al cruce de las dos líneas.','per-ask'),check('Estoy aquí',()=>{handles=[];done(p)}))
      stage.dataset.phase='point'
      handles=[]
      carry(p)
      overlay=()=>{lined();grip(p)}
    }
    line(0)
    // What stays under the answer.
    keep=lined
  }
  let keep:(()=>void)|undefined
  function landed(p:Point,truth:Point,ok:boolean){
    const lines=keep
    overlay=()=>{lines?.();cross(truth,green);dot(truth,green,'Barco');if(!ok)dot(p,red)}
    after=()=>reads(truth,green)
    redraw()
  }

  function verdict(c:Case,ok:boolean,detail?:string){
    handles=[]
    tapped=undefined
    marks.note(c.id,ok)
    turn!.answer(ok)
    advance()
    stage.dataset.phase='answer'
    const go=button(turn!.done?'Terminar':'Siguiente','per-go',ask)
    go.id='carta-next'
    fill(make('h3',ok?'✓ Bien':'✗ No es eso',ok?'per-ok':'per-ko'),detail?say(detail):undefined,say(c.why),
      'card' in c&&typeof c.card==='number'?tablet(c.card):undefined,
      c.kind==='choice'&&c.tide?table(c.tide.day,c.tide.row):undefined,
      ok?undefined:say('Este ejercicio vuelve a salir dentro de un momento.','per-small'),go)
    go.focus({preventScroll:true})
    redraw()
  }
  function finish(){
    const l=lesson!
    ended(l.id as LessonId,turn!.misses)
  }
  function ended(id:LessonId,misses:number,...more:Node[]){
    marks.pass(id,misses)
    clear()
    stage.dataset.phase='done'
    const following=all[all.findIndex(l=>l.id===id)+1]
    bar.style.setProperty('--done','1')
    fill(make('h3','Lección hecha','per-ok'),...more,
      say((misses?misses===1?'Con 1 fallo.':'Con '+misses+' fallos.':'Sin un solo fallo.')+' Queda guardado en este dispositivo.'),
      following?button('Siguiente: '+following.title,'per-go',()=>begin(following.id)):button('Volver al entrenamiento','per-go',()=>{end();show();host.back()}),
      button('Repetir esta lección','per-quiet',()=>begin(id)))
  }

  // On board: the boat sails on, the view turns with the finger and the
  // bearing is the one of the middle of the picture.
  type Taken=Bearing&{from:Point}
  let water:typeof waters[number]=waters[0],trip=0,taken:Taken[]=[],last=0,misses=0,tags=new Map<string,HTMLElement>(),take:HTMLButtonElement|undefined
  // With the compass: her card and the variation of the day.
  let sheet:ReturnType<typeof compassSheet>|undefined
  const speed=2.6,from=()=>water.heading+75
  const targets=aboard.marks.map(name=>({name:name as string,...place(name),y:sights.find(s=>s.name===name)?.y??184}))
  function setSail(){
    water=waters[trip++%waters.length]
    taken=[]
    misses=0
    turn=lesson=undefined
    title.textContent=aboard.title
    bar.style.setProperty('--done','0')
    stage.dataset.case=water.id
    stage.dataset.phase='brief'
    sea=true
    last=0
    stage.classList.add('sea')
    Object.assign(host.state(),{x:water.x,z:water.z})
    host.glass(true)
    lens.set(3)
    tags=new Map(targets.map(t=>[t.name,make('span',t.name,'carta-tag')]))
    watch.replaceChildren(reading,...tags.values())
    sheet=undefined
    const steer=button('Con demoras de aguja','',()=>{sheet=compassSheet(water.heading,yearOf(Date.now()));bearings()})
    steer.id='carta-aguja'
    fill(make('h3','Antes de empezar'),say(aboard.brief),button('A cubierta','per-go',bearings),steer,
      say('Con la aguja tendrás que corregir cada demora antes de llevarla a la carta.','per-small'))
  }
  function bearings(){
    stage.dataset.phase='bearings'
    if(taken.length===2){
      take=undefined
      fill(make('h3','Ya tienes dos demoras','per-ok'),notebook(),
        sheet?button('Corregir las demoras','per-go',()=>correction()):button('Ir a la carta','per-go',plotted),button('Tomarlas otra vez','per-quiet',()=>{taken=[];bearings()}))
      return
    }
    take=button('Toma la demora','per-go',()=>{
      const t=aimed()
      if(!t)return
      const s=host.state(),b=Math.round(host.sight())%360
      taken.push({name:t.name,mark:place(t.name),bearing:b,compass:sheet&&toCompass(b,sheet.total),from:{x:s.x,z:s.z}})
      bar.style.setProperty('--done',String(taken.length*.3))
      bearings()
    })
    take.id='carta-take'
    fill(make('p',taken.length?'Ahora otro punto distinto.':'Arrastra la vista y centra un punto de la costa.','per-ask'),taken.length?notebook():undefined,take)
  }
  /** Total error first and then each bearing. A slip counts and is asked again. */
  function correction(step=0,wrong=''){
    const k=sheet!,t=taken[step-1]
    stage.dataset.phase='correct-'+step
    const right=step?courseText(t.bearing):signedText(k.total)
    const list=step?[...new Set([t.bearing,t.compass!-k.total,t.compass!+k.variation].map(courseText))]:k.options
    const ask=step?t.name+', al '+courseText(t.compass!)+' de aguja, con corrección total '+signedText(k.total)+'. ¿Demora verdadera?':
      'Rumbo de aguja '+courseText(k.heading)+'. Declinación de hoy '+variationText(k.exact)+', redondeada a '+signedText(k.variation)+'. ¿Corrección total?'
    fill(make('p',ask,'per-ask'),step?undefined:tablet(),wrong?say(wrong,'per-ko'):undefined,options(list,ok=>{
      if(!ok){
        misses++
        correction(step,step?'No: de aguja a verdadero se suma la corrección total con su signo. Tiene que dar '+right+'.':
          'No: en la tablilla usa la fila más cercana a tu rumbo, la de '+courseText(k.row)+', y súmale la declinación con su signo.')
      }else if(step<taken.length)correction(step+1)
      else plotted()
    },true))
  }
  const notebook=()=>{
    const ul=make('ul','','carta-notebook')
    for(const t of taken){
      const li=make('li',t.name)
      li.append(make('strong',t.compass===undefined?courseText(t.bearing):courseText(t.compass)+' de aguja'))
      ul.append(li)
    }
    return ul
  }
  /** The mark in the middle of the view, if there is one still to take. */
  function aimed(){
    const s=host.state(),look=host.sight()
    return targets.filter(t=>!taken.some(k=>k.name===t.name))
      .map(t=>({...t,off:apart(courseTo(s,t),look)})).filter(t=>t.off<1.2).sort((a,b)=>a.off-b.off)[0]
  }
  function plotted(){
    const s=host.state(),truth={x:s.x,z:s.z},lines=taken
    // The boat keeps her place while the chart is worked.
    desktop()
    clear()
    paint.resize()
    const tryIt=()=>plot(lines,sheet?'Ya corregidas.':'Así lo has apuntado a bordo.',p=>{
      const off=distance(p,truth),ok=off<slack.aboard
      marks.note(water.id+(sheet?'-aguja':''),ok)
      landed(p,truth,ok)
      stage.dataset.phase='answer'
      if(ok){
        const keepDrawing=overlay,keepReads=after
        ended(aboard.id,misses,say('El barco estaba en '+latText(truth)+', '+lonText(truth)+(off<.05*mile?', justo en tu punto':', a '+milesText(off)+' de tu punto')+'. Las líneas se cortaban a '+Math.round(cut(lines[0].bearing,lines[1].bearing))+'°.'),
          say('Lo normal es irse un poco: se apunta a ojo y el barco avanza entre una demora y otra.','per-small'))
        overlay=keepDrawing
        after=keepReads
        redraw()
        return
      }
      misses++
      fill(make('h3','✗ Te has ido '+milesText(off),'per-ko'),say('En verde, donde estaba el barco. Comprueba que el punto caiga justo en el cruce y que cada demora se apuntó con el sitio bien centrado.'),
        button('Trazarlo otra vez','per-go',tryIt),button('Volver a cubierta','per-quiet',()=>{clear();trip--;const kept=misses;setSail();misses=kept}))
    },[truth])
    tryIt()
  }
  function sail(now:number){
    const dt=last?Math.min(.5,(now-last)/1000):0,s=host.state(),c=host.input(),wind=from()
    last=now
    s.time+=dt
    // She sails on between bearings, but never out of the checked water.
    if(stage.dataset.phase==='bearings'&&taken.length<2&&distance(s,water)<600){
      const p=along(s,water.heading,speed*dt)
      s.x=p.x
      s.z=p.z
    }
    Object.assign(s,{heading:water.heading,speed,boom:boomFor(wind,water.heading),heel:heelFor(wind,water.heading),yaw:0,leeway:0,sway:0,chopFrom:wind})
    Object.assign(c,{from:wind,wind:11,tiller:0})
    const look=host.sight(),on=aimed()
    reading.textContent=sheet?courseText(toCompass(Math.round(look),sheet.total))+' aguja':courseText(look)
    watch.classList.toggle('on',!!on)
    if(take){
      take.disabled=!on
      const text=on?'Tomar demora: '+on.name:'Centra un punto'
      if(take.textContent!==text)take.textContent=text
    }
    const low=card.getBoundingClientRect().top
    // Names over the marks in sight. The others wait at the edge they lie on.
    let left=0,right=0
    for(const t of targets){
      const el=tags.get(t.name)!,p=host.seen(t.x,t.y+20,t.z),got=taken.some(k=>k.name===t.name)
      el.classList.toggle('got',got)
      el.classList.toggle('aimed',t.name===on?.name)
      const off=signed(courseTo(s,t)-look),edge=!p||p.y>low
      el.classList.toggle('edge',edge)
      const text=!edge?t.name:off<0?'‹ '+t.name:t.name+' ›'
      if(el.textContent!==text)el.textContent=text
      el.style.transform=!edge?'translate('+p!.x.toFixed(1)+'px,'+(p!.y-8).toFixed(1)+'px) translate(-50%,-100%)':
        off<0?'translate(12px,'+(118+34*left++)+'px)':'translate(calc(100vw - 100% - 12px),'+(118+34*right++)+'px)'
    }
  }

  // Fingers on the chart: one carries a handle or the sheet, two scale it.
  const fingers=new Map<number,{x:number,y:number}>()
  let grab={x:0,y:0},press:{x:number,y:number,moved:boolean}|undefined,pinch=0
  const spot=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  const spread=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.addEventListener('pointerdown',e=>{
    const p=spot(e)
    fingers.set(e.pointerId,p)
    canvas.setPointerCapture(e.pointerId)
    if(fingers.size===2){held=undefined;press=undefined;pinch=spread();return}
    const near=handles.map(h=>({h,d:Math.hypot(X(h.get())-p.x,Y(h.get())-p.y)})).sort((a,b)=>a.d-b.d)[0]
    held=near&&near.d<46?near.h:undefined
    // The point keeps its distance to the finger, which so never hides it.
    if(held)grab={x:X(held.get())-p.x,y:Y(held.get())-p.y}
    press={...p,moved:false}
    redraw()
  })
  canvas.addEventListener('pointermove',e=>{
    const before=fingers.get(e.pointerId),p=spot(e)
    if(!before)return
    fingers.set(e.pointerId,p)
    if(fingers.size===2){
      const now=spread()
      if(pinch>20&&now>20)view.mpp*=pinch/now
      view.x-=(p.x-before.x)/2*view.mpp
      view.z-=(p.y-before.y)/2*view.mpp
      pinch=now
      moving=true
      bound()
    }else{
      if(press&&Math.hypot(p.x-press.x,p.y-press.y)>7)press.moved=true
      if(held){
        const {w,h}=paint.size
        held.move(ground(Math.min(w-collar.side,Math.max(collar.side,p.x+grab.x)),Math.min(h-collar.top,Math.max(collar.top,p.y+grab.y))))
      }else if(press?.moved){
        view.x-=(p.x-before.x)*view.mpp
        view.z-=(p.y-before.y)*view.mpp
        moving=true
        bound()
      }
    }
    redraw()
  })
  const lift=(e:PointerEvent)=>{
    if(!fingers.delete(e.pointerId))return
    if(e.type==='pointerup'&&press&&!press.moved&&!held)tapped?.(ground(press.x,press.y),press.x,press.y)
    press=held=undefined
    moving=false
    redraw()
  }
  canvas.addEventListener('pointerup',lift)
  canvas.addEventListener('pointercancel',lift)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(Math.exp(e.deltaY*.0015))
  },{passive:false})
  let nth=0
  canvas.addEventListener('keydown',e=>{
    const step=({ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]} as Record<string,[number,number]>)[e.key]
    if(e.key===' '&&handles.length>1){e.preventDefault();nth++;return}
    if(!step)return
    e.preventDefault()
    e.stopPropagation()
    const h=handles[nth%Math.max(1,handles.length)]
    if(h){
      const p=h.get()
      h.move({x:p.x+step[0]*view.mpp,z:p.z+step[1]*view.mpp})
    }else{
      view.x+=step[0]*8*view.mpp
      view.z+=step[1]*8*view.mpp
      bound()
    }
    redraw()
  })
  new ResizeObserver(()=>{
    if(!active||sea)return
    paint.resize()
    redraw()
  }).observe(canvas)

  /** Twice the size, in a corner away from the finger. */
  function loupe(p:Point){
    const c=paint.ctx,{w}=paint.size,x=X(p),y=Y(p),r=54,k=canvas.width/w
    const cx=x<w/2?w-collar.side-r-10:collar.side+r+10,cy=collar.top+r+10
    c.save()
    c.beginPath()
    c.arc(cx,cy,r,0,7)
    c.clip()
    c.fillStyle='#f8fbfa'
    c.fill()
    c.drawImage(canvas,(x-r/2)*k,(y-r/2)*k,r*k,r*k,cx-r,cy-r,2*r,2*r)
    c.restore()
    c.beginPath()
    c.arc(cx,cy,r,0,7)
    c.strokeStyle='#0d263e'
    c.lineWidth=2.5
    c.stroke()
  }
  function draw(){
    if(!canvas.clientWidth)return
    if(!paint.size.w)paint.resize()
    paint.chart(view,moving)
    overlay?.()
    paint.border(view)
    after?.()
    if(held?.loupe)loupe(held.get())
    // For the simulated student: where the handles are, in chart pixels.
    canvas.dataset.handles=JSON.stringify(handles.map(h=>[Math.round(X(h.get())),Math.round(Y(h.get()))]))
    canvas.dataset.view=[view.x,view.z,view.mpp].join(' ')
  }
  /** Once per frame of the game. */
  function frame(now:number){
    if(!active)return
    if(sea)return sail(now)
    if(!dirty)return
    dirty=false
    draw()
  }
  function end(){
    if(!active)return
    desktop()
    clear()
    active=false
    lesson=turn=take=undefined
    stage.hidden=true
    card.replaceChildren()
    document.body.classList.remove('per')
    host.leave()
  }
  show()
  return {frame,show,get active(){return active}}
}
