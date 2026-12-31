// The sky screen: look around with a finger, tap a star or a figure and read
// what it is good for at sea. The scene draws the real sky underneath; this
// file adds figures, names, the horizon and the card.
import './firmament.css'
import {compass,constellationOf,constellations,moonAt,planetAt,planets,star,starAt,stars,sunAt,type Planet,type Spot} from './firmament.ts'
import {figureLore,moonLore,planetLore,planetNote,starLore} from './firmament-lore.ts'
import {aimed,comesAndGoes,dayIn,eveningOf,guides,hourIn,middle,moonWords,nightOf,offLine,picked,whereabouts,within,type Dot,type Night} from './firmament-tour.ts'

type Way={x:number,y:number,z:number}
export type SkyHost={
  show:(utc:number)=>void,hide:()=>void,
  look:(azimuth?:number,altitude?:number,field?:number)=>void,
  /** Pixels of a direction of the sky, or nothing if out of view. */
  spot:(v:Way)=>{x:number,y:number}|undefined,
  under:(x:number,y:number)=>Way,
  /** Stops the game and hides the boat; `leave` gives everything back. */
  enter:()=>void,leave:()=>void
}
type Chosen={kind:'star'|'figure'|'planet'|'moon',id:string}
const minute=60000,rad=Math.PI/180
const markup=`<canvas aria-hidden="true"></canvas>
<header><p>Escuela</p><h2 id="sky-title">Firmamento</h2><button id="sky-leave" type="button" aria-label="Cerrar el firmamento">✕</button></header>
<section id="sky-card" aria-live="polite" hidden></section>
<div id="sky-bar">
<div id="sky-finds" role="group" aria-label="Buscar en el cielo"></div>
<div class="sky-hour"><span id="sky-when"></span><input id="sky-time" type="range" min="0" step="1" aria-label="Hora de la noche"><button id="sky-now" type="button">Ahora</button></div>
<div class="sky-row"><input id="sky-date" type="date" aria-label="Día" min="2000-01-01" max="2050-12-31"><button id="sky-lines" type="button" aria-pressed="true">Figuras</button><button id="sky-names" type="button" aria-pressed="true">Nombres</button></div>
</div>`

export function installFirmament(host:SkyHost){
  const root=document.createElement('div')
  root.id='sky-stage'
  root.hidden=true
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','sky-title')
  root.innerHTML=markup
  document.body.append(root)
  const get=<E extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<E>('#'+id)!
  const canvas=root.querySelector('canvas')!,pen=canvas.getContext('2d')!
  const card=get('sky-card'),finds=get('sky-finds'),time=get<HTMLInputElement>('sky-time'),date=get<HTMLInputElement>('sky-date')
  let active=false,utc=0,night:Night={from:0,to:1},chosen:Chosen|undefined,lines=true,names=true
  let azimuth=0,altitude=30,field=70,dirty=true,from:HTMLElement|undefined
  let glide:{azimuth:number,altitude:number,field:number}|undefined,last=0

  // Directions of the hour: stars of the figures and stars with a name.
  const drawn=stars.filter(s=>s.named||constellationOf(s.id)),ways=new Map<string,Spot>()
  const way=(id:string)=>ways.get(id)!
  let wanderers:{id:Planet,name:string,at:Spot&{magnitude:number}}[]=[],moon=moonAt(0)
  function setTime(next:number){
    utc=Math.min(night.to,Math.max(night.from,next))
    for(const s of drawn)ways.set(s.id,starAt(s,utc))
    wanderers=planets.map(p=>({...p,at:planetAt(p.id,utc)}))
    moon=moonAt(utc)
    host.show(utc)
    time.value=String(Math.round((utc-night.from)/minute))
    const day=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',weekday:'short',day:'numeric',month:'short'}).format(utc)
    get('sky-when').replaceChildren(hourIn(utc),Object.assign(document.createElement('small'),{textContent:day}))
    time.setAttribute('aria-valuetext',hourIn(utc)+', '+day)
    offer()
    if(chosen)describe()
    dirty=true
  }
  function setNight(day:string,at?:number){
    night=nightOf(day)
    date.value=day
    time.max=String(Math.round((night.to-night.from)/minute))
    setTime(within(night,at??night.from+90*minute))
  }
  const whole=(id:string)=>constellations.find(c=>c.id===id)!
  function place(c:Chosen):Way&{altitude:number}{
    if(c.kind==='star')return way(c.id)
    if(c.kind==='moon')return moon
    if(c.kind==='planet')return wanderers.find(p=>p.id===c.id)!.at
    const v=middle(whole(c.id).lines.flat(),way)
    return {...v,altitude:aimed(v).altitude}
  }
  const title=(c:Chosen)=>c.kind==='star'?star(c.id).name:c.kind==='moon'?'La Luna':c.kind==='planet'?planets.find(p=>p.id===c.id)!.name:whole(c.id).name

  // What is worth looking for at this hour, the useful ones first.
  const useful:Chosen[]=[{kind:'star',id:'polar'},...['uma','cas','ori'].map(id=>({kind:'figure' as const,id})),{kind:'moon',id:'luna'},
    ...planets.map(p=>({kind:'planet' as const,id:p.id})),...['sirio','vega','arturo','capella','altair','espiga','antares','aldebaran'].map(id=>({kind:'star' as const,id})),
    ...['tau','cyg','leo','sco','peg','gem'].map(id=>({kind:'figure' as const,id}))]
  let offered=''
  function offer(){
    const list=useful.filter(c=>place(c).altitude>(c.kind==='figure'?12:4)),key=list.map(c=>c.id).join()
    if(key===offered)return mark()
    offered=key
    finds.replaceChildren(...list.map(c=>{
      const b=document.createElement('button')
      b.type='button'
      b.textContent=title(c).replace('La ','')
      b.dataset.find=c.id
      b.onclick=()=>choose(c,true)
      return b
    }))
    mark()
  }
  function mark(){for(const b of finds.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.find===chosen?.id))}

  function choose(next?:Chosen,go=false){
    chosen=next
    mark()
    describe()
    dirty=true
    if(!next||!go)return
    // The target goes to the middle of the sky that the card leaves free.
    // The Pole Star comes with the two stars that point at it.
    const pole=next.id==='polar'&&way('merak').y>.05
    const to=aimed(pole?middle(['polar','merak'],way):place(next)),box=card.getBoundingClientRect(),beside=box.left>innerWidth*.4
    const foot=beside?innerHeight:box.top,free=Math.max(.2,(foot-80)/innerHeight)
    const wide=pole?85:next.kind==='figure'?Math.min(85,Math.max(field,30/free)):next.kind==='moon'?36:Math.max(50,Math.min(field,74))
    const low=Math.atan((1-(foot+80)/innerHeight)*Math.tan(wide*rad/2))/rad
    // On a phone lying down the card stands at the right instead of below.
    const side=beside?Math.atan((1-box.left/innerWidth)*innerWidth/innerHeight*Math.tan(wide*rad/2))/rad/Math.max(.3,Math.cos(to.altitude*rad)):0
    glide={azimuth:to.azimuth+side,altitude:to.altitude-low,field:wide}
  }
  function describe(){
    const c=chosen
    card.hidden=!c
    root.classList.toggle('asked',!!c)
    if(!c)return card.replaceChildren()
    const make=(tag:string,text:string,cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
    const parts:HTMLElement[]=[make('h3',title(c))],p=place(c)
    const button=(text:string,press:()=>void)=>{
      const b=make('button',text) as HTMLButtonElement
      b.type='button'
      b.onclick=press
      return b
    }
    if(c.kind==='star'){
      const s=star(c.id),home=constellationOf(c.id)
      parts.push(make('p',home?'Estrella · '+home.name:'Estrella','sky-kind'),...starLore(s).map(t=>make('p',t)),
        make('p',whereabouts(way(c.id))+' '+comesAndGoes(c.id,utc),'sky-now'))
      if(home)parts.push(button('Ver la figura entera',()=>choose({kind:'figure',id:home.id},true)))
    }else if(c.kind==='figure'){
      const f=whole(c.id),up=aimed(p)
      parts.push(make('p','Constelación','sky-kind'),make('p',figureLore(f.id,f.lines)),
        make('p',up.altitude<0?'Ahora está bajo el horizonte.':'Ahora la tienes hacia el '+compass(up.azimuth)+', a unos '+Math.round(up.altitude)+'° de altura.','sky-now'))
      if(f.id==='uma'||f.id==='cas'||f.id==='umi')parts.push(button('Ver la Polar',()=>choose({kind:'star',id:'polar'},true)))
    }else if(c.kind==='planet')
      parts.push(make('p','Planeta','sky-kind'),make('p',planetLore(c.id)+planetNote),make('p',whereabouts(wanderers.find(w=>w.id===c.id)!.at),'sky-now'))
    else parts.push(make('p',moonWords(utc),'sky-kind'),make('p',moonLore),make('p',whereabouts(moon),'sky-now'))
    const close=button('✕',()=>choose())
    close.className='sky-close'
    close.setAttribute('aria-label','Cerrar la ficha')
    card.replaceChildren(close,...parts)
  }

  // Drawing over the sky.
  const boxes:[number,number,number,number][]=[]
  function label(text:string,x:number,y:number,size:number,colour:string,always=false,centre=false){
    pen.font=(size>13?'600 ':'500 ')+size+'px Outfit,system-ui,sans-serif'
    const w=pen.measureText(text).width,l=Math.min(innerWidth-w-6,Math.max(6,centre?x-w/2:x+9)),t=y-size*.6
    // Nothing behind the heading.
    if(y<72&&(l<190||y<24))return
    if(!always&&boxes.some(b=>l<b[2]&&l+w>b[0]&&t<b[3]&&t+size*1.2>b[1]))return
    boxes.push([l-4,t-2,l+w+4,t+size*1.2+2])
    pen.lineWidth=3
    pen.strokeStyle='#070f20cc'
    pen.strokeText(text,l,y+size*.35)
    pen.fillStyle=colour
    pen.fillText(text,l,y+size*.35)
  }
  let dots:Dot[]=[],strokes:{id:string,a:{x:number,y:number},b:{x:number,y:number}}[]=[]
  /** A stroke cut at the horizon, a fixed bow of the sky and not a straight line. */
  function stroke(a:Way,b:Way){
    const p=host.spot(a),q=host.spot(b)
    if(!p&&!q)return
    if(a.y<0&&b.y<0)return
    const steps=8,run:({x:number,y:number}|undefined)[]=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps,v={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}
      run.push(v.y<0?undefined:host.spot(v))
    }
    // The stroke stops short of the stars at its ends, so they show round.
    const gap=p&&q?Math.min(5,Math.hypot(p.x-q.x,p.y-q.y)/4):0
    if(p&&q)for(const [end,at] of [[p,0],[q,steps]] as const){
      const out=at?-1:1
      let i=at
      while(run[i]&&Math.hypot(run[i]!.x-end.x,run[i]!.y-end.y)<=gap)run[i]=undefined,i+=out
      const to=run[i]
      if(!to||i===at)continue
      const l=Math.hypot(to.x-end.x,to.y-end.y)
      run[i-out]={x:end.x+(to.x-end.x)*gap/l,y:end.y+(to.y-end.y)*gap/l}
    }
    let on=false
    pen.beginPath()
    for(const r of run){
      if(!r){on=false;continue}
      if(on)pen.lineTo(r.x,r.y);else pen.moveTo(r.x,r.y)
      on=true
    }
    pen.stroke()
    return p&&q&&{a:p,b:q}
  }
  function draw(){
    const ratio=Math.min(3,devicePixelRatio)
    if(canvas.width!==Math.round(innerWidth*ratio)||canvas.height!==Math.round(innerHeight*ratio)){
      canvas.width=Math.round(innerWidth*ratio)
      canvas.height=Math.round(innerHeight*ratio)
    }
    pen.setTransform(ratio,0,0,ratio,0,0)
    pen.clearRect(0,0,innerWidth,innerHeight)
    pen.lineJoin=pen.lineCap='round'
    boxes.length=0
    strokes=[]
    const target=chosen?.kind==='figure'?chosen.id:undefined
    const spots=new Map<string,{x:number,y:number}>()
    dots=[]
    for(const s of drawn){
      const v=way(s.id),p=v.y>-.01?host.spot(v):undefined
      if(!p)continue
      spots.set(s.id,p)
      dots.push({id:s.id,...p,magnitude:s.magnitude})
    }
    for(const c of constellations){
      if(!lines&&c.id!==target)continue
      pen.strokeStyle=c.id===target?'#ffb139':'#bfe0e255'
      pen.lineWidth=c.id===target?2:1.1
      for(const line of c.lines)for(let i=1;i<line.length;i++){
        const on=stroke(way(line[i-1]),way(line[i]))
        if(on)strokes.push({id:c.id,...on})
      }
    }
    // The line that a sailor follows from one to the next.
    const guide=chosen&&guides[chosen.id]
    if(guide){
      pen.strokeStyle='#ffb139'
      pen.lineWidth=2
      pen.setLineDash([2,7])
      for(let i=1;i<guide.length;i++)stroke(way(guide[i-1]),way(guide[i]))
      pen.setLineDash([])
    }
    const centre=chosen&&chosen.kind!=='figure'?host.spot(place(chosen)):undefined
    if(centre){
      pen.strokeStyle='#ffb139'
      pen.lineWidth=2
      pen.beginPath()
      pen.arc(centre.x,centre.y,chosen!.kind==='moon'?19:13,0,Math.PI*2)
      pen.stroke()
      label(title(chosen!),centre.x+7,centre.y,15,'#ffb139',true)
    }
    if(guide)for(const id of guide){
      const p=spots.get(id)
      if(p&&id!==chosen!.id)label(star(id).name,p.x,p.y,13,'#fff6e8')
    }
    // The points of the compass, standing on the horizon.
    for(let a=0;a<360;a+=45){
      const p=host.spot({x:Math.sin(a*rad),y:.012,z:-Math.cos(a*rad)})
      if(p)label(compass(a),p.x,p.y,a%90?13:17,a?'#fff6e8':'#ffb139',true,true)
    }
    if(!names)return
    const others:[string,Way,Chosen['id']][]=[...wanderers.filter(w=>w.at.magnitude<2).map(w=>[w.name,w.at,w.id] as [string,Way,string]),['Luna',moon,'luna']]
    for(const [text,v,id] of others){
      const p=v.y>0&&id!==chosen?.id?host.spot(v):undefined
      if(p)label(text,p.x+(id==='luna'?6:0),p.y,13,'#fbe7c6')
    }
    // The closer you look, the more names there are.
    const faint=field>60?1.7:field>40?2.4:4
    for(const s of drawn){
      const p=s.named&&(s.magnitude<=faint||s.id==='polar')&&s.id!==chosen?.id?spots.get(s.id):undefined
      if(p)label(s.name,p.x,p.y,12.5,'#fff6e8')
    }
    if(lines)for(const c of constellations){
      const v=middle(c.lines.flat(),way),p=v.y>.05?host.spot(v):undefined
      const big=Math.min(...c.lines.flat().map(id=>star(id).magnitude))<2.8
      if(p&&(big||field<45))label(c.name.toUpperCase(),p.x,p.y+13,10.5,c.id===target?'#ffb139':'#bfe0e2bb',false,true)
    }
  }

  function tap(x:number,y:number){
    const bodies:Dot[]=dots.filter(d=>star(d.id).named)
    for(const w of wanderers){
      const p=w.at.y>0?host.spot(w.at):undefined
      if(p)bodies.push({id:w.id,...p,magnitude:w.at.magnitude})
    }
    const m=moon.y>0?host.spot(moon):undefined
    if(m)bodies.push({id:'luna',...m,magnitude:-4})
    const hit=picked(bodies,x,y)
    if(hit)return choose({kind:hit.id==='luna'?'moon':planets.some(p=>p.id===hit.id)?'planet':'star',id:hit.id})
    // Not on a star with a name: the figure that passes under the finger.
    let near:string|undefined,least=26
    for(const s of strokes){
      const d=offLine(x,y,s.a,s.b)
      if(d<least){least=d;near=s.id}
    }
    const other=near?undefined:picked(dots,x,y,26),home=near??(other&&constellationOf(other.id)?.id)
    choose(home?{kind:'figure',id:home}:undefined)
  }

  // One finger drags the sky, two change the width of the view.
  const fingers=new Map<number,{x:number,y:number}>()
  let moved=0,spread=0
  const gap=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
  function aim(){
    altitude=Math.min(88,Math.max(-38,altitude))
    field=Math.min(85,Math.max(24,field))
    azimuth=(azimuth+360)%360
    host.look(azimuth,altitude,field)
    dirty=true
  }
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId)
    if(!fingers.size)moved=0
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size===2){spread=gap();moved=99}
    glide=undefined
  })
  canvas.addEventListener('pointermove',e=>{
    const f=fingers.get(e.pointerId)
    if(!f)return
    const dx=e.clientX-f.x,dy=e.clientY-f.y
    f.x=e.clientX
    f.y=e.clientY
    if(fingers.size===2){
      const now=gap()
      field*=spread/Math.max(1,now)
      spread=now
      return aim()
    }
    moved+=Math.abs(dx)+Math.abs(dy)
    if(moved<7)return
    const scale=field/innerHeight
    altitude+=dy*scale
    azimuth-=dx*scale/Math.max(.2,Math.cos(altitude*rad))
    aim()
  })
  const lift=(e:PointerEvent)=>{
    if(!fingers.delete(e.pointerId))return
    if(e.type==='pointerup'&&moved<7&&!fingers.size)tap(e.clientX,e.clientY)
  }
  canvas.addEventListener('pointerup',lift)
  canvas.addEventListener('pointercancel',lift)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    glide=undefined
    field*=Math.exp(e.deltaY*.0012)
    aim()
  },{passive:false})
  // The game underneath steers with the same keys: none goes through.
  root.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.key==='Escape')return chosen?choose():close()
    if(e.target instanceof HTMLInputElement||!e.key.startsWith('Arrow'))return
    e.preventDefault()
    glide=undefined
    azimuth+=e.key==='ArrowLeft'?-6:e.key==='ArrowRight'?6:0
    altitude+=e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0
    aim()
  })
  root.addEventListener('keyup',e=>e.stopPropagation())
  window.addEventListener('resize',()=>{dirty=true})

  time.addEventListener('input',()=>setTime(night.from+ +time.value*minute))
  date.addEventListener('change',()=>{if(date.value)setNight(date.value,Date.parse(date.value+'T12:30:00Z')+(utc-Date.parse(eveningOf(utc)+'T12:30:00Z')))})
  get('sky-now').onclick=now
  function now(){const at=Date.now();setNight(eveningOf(at),at)}
  const toggle=(id:string,set:(on:boolean)=>void)=>{
    const b=get(id)
    b.onclick=()=>{
      const on=b.getAttribute('aria-pressed')!=='true'
      b.setAttribute('aria-pressed',String(on))
      set(on)
      dirty=true
    }
  }
  toggle('sky-lines',on=>{lines=on})
  toggle('sky-names',on=>{names=on})
  get('sky-leave').onclick=close

  function open(at?:number){
    if(active)return
    active=true
    from=document.activeElement instanceof HTMLElement?document.activeElement:undefined
    host.enter()
    root.hidden=false
    document.body.classList.add('sky')
    offered=''
    chosen=undefined
    describe()
    if(at===undefined)now();else setNight(eveningOf(at),at)
    // The north first: it is where everybody starts.
    azimuth=0;altitude=26;field=74
    aim()
    get('sky-leave').focus({preventScroll:true})
  }
  function close(){
    if(!active)return
    active=false
    glide=undefined
    fingers.clear()
    root.hidden=true
    document.body.classList.remove('sky')
    host.look()
    host.hide()
    host.leave()
    from?.focus({preventScroll:true})
  }
  /** Once per frame of the game, after the scene is drawn. */
  function frame(t:number){
    if(!active)return
    const dt=Math.min(.1,(t-last)/1000)
    last=t
    // Drawn before the camera moves again: names stay on their stars.
    if(dirty){dirty=!!glide;draw()}
    if(glide){
      const k=matchMedia('(prefers-reduced-motion:reduce)').matches?1:1-Math.exp(-dt*5),turn=(glide.azimuth-azimuth+540)%360-180
      azimuth+=turn*k
      altitude+=(glide.altitude-altitude)*k
      field+=(glide.field-field)*k
      if(Math.abs(turn)+Math.abs(glide.altitude-altitude)+Math.abs(glide.field-field)<.15)glide=undefined
      aim()
    }
  }
  return {open,close,frame,get active(){return active},
    /** For the recorder and the tests. */
    get now(){return {utc,chosen,azimuth,altitude,field,day:dayIn(utc),sun:sunAt(utc).altitude}}}
}
