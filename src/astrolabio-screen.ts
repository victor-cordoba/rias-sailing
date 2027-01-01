// The astrolabe lesson on screen: hang it, turn the alidade, aim, read the
// degrees and work out the latitude. Lessons, swing and marks are in
// astrolabio.ts; the instrument, in astrolabio-view.ts.
import './astrolabio.css'
import type * as T from 'three/webgpu'
import type {Input,State} from './sim.ts'
import {around,type Body} from './astrolabio-cielo.ts'
import {angle,facts,latitude,lessons,limit,pendulum,printed,progress,sitting,slip,type Facts,type Lesson,type LessonId,type Sight} from './astrolabio.ts'
import type {Astrolabe} from './astrolabio-view.ts'

export type AstrolabeHost={
  state:()=>State,input:()=>Input,scene:T.Scene,
  /** Places the camera after the game has placed its own. */
  film:(shoot?:(camera:T.PerspectiveCamera,s:State,level:number)=>void)=>void,
  /** Sky of the hour behind the instrument, or the one the player had. */
  sky:(sight?:Sight)=>void,
  enter:()=>void,leave:()=>void,back:()=>void
}
// Open Atlantic west of the Cíes islands, bow to the west: the south is on
// the left, the north on the right and there is no land ahead.
const water={x:-19000,z:3000}
const rad=Math.PI/180,field=7
type Phase='brief'|'aim'|'read'|'work'|'end'

export function installAstrolabe(host:AstrolabeHost){
  const get=(id:string)=>document.getElementById(id)!
  const screen=get('per-screen') as HTMLDialogElement,list=get('astro-list')
  const stage=get('astro-stage'),card=get('astro-card'),bar=get('astro-bar'),pad=get('astro-pad')
  const glass=get('astro-glass') as HTMLCanvasElement,label=get('astro-label')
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
  /** A button that goes on while it is held. */
  const held=(text:string,name:string,press:()=>void)=>{
    const b=make('button',text)
    b.type='button'
    b.setAttribute('aria-label',name)
    let wait=0
    const stop=()=>{clearTimeout(wait);wait=0}
    const again=(ms:number)=>{wait=window.setTimeout(()=>{if(!b.isConnected)return stop();press();again(70)},ms)}
    b.onpointerdown=e=>{if(e.button)return;press();again(380)}
    b.onpointerup=b.onpointercancel=b.onpointerleave=stop
    b.onclick=e=>{if(!e.detail)press()}
    b.oncontextmenu=e=>e.preventDefault()
    return b
  }

  function show(){
    const next=lessons.find(l=>!marks.passed(l.id))
    get('astro-progress').textContent=lessons.filter(l=>marks.passed(l.id)).length+' de '+lessons.length+' pruebas superadas'
    list.replaceChildren(...lessons.map((l,i)=>{
      const item=make('li'),best=marks.best(l.id),done=best!==undefined
      const b=button('',(done?'done ':'')+(l===next?'next':''),()=>{
        screen.close()
        void begin(l)
      })
      b.dataset.astrolabe=l.id
      b.append(make('b',done?'✓':String(i+1)),make('strong',l.title),
        make('em',done?best+' puntos':l===next?'Empieza aquí':l.sights.length+' medidas'),make('span',l.about))
      item.append(b)
      return item
    }))
  }

  let active=false,phase:Phase='brief',lesson:Lesson|undefined,turn:ReturnType<typeof sitting>|undefined
  let sight:Sight|undefined,truth:Facts|undefined,swing=pendulum(0),aim=20,noted=0,last=0,hung=false
  let model:Astrolabe|undefined,tools:typeof import('./astrolabio-view.ts')|undefined
  let near:ReturnType<typeof around>=[],plate:HTMLCanvasElement|undefined
  const side=()=>sight?.body==='polar'?1:-1
  const name=(b:Body)=>b==='sol'?'Sol':'Polar'

  async function begin(next:Lesson){
    if(!active){
      host.enter()
      active=true
      stage.hidden=false
      document.body.classList.add('per')
    }
    lesson=next
    get('astro-title').textContent=next.title
    turn=sitting(next)
    card.replaceChildren()
    set()
    // The instrument is only built for those who open the lesson.
    tools??=await import('./astrolabio-view.ts')
    if(!active||lesson!==next)return
    if(!model){
      model=tools.astrolabe()
      plate=document.createElement('canvas')
      plate.width=plate.height=512
      tools.bronze(plate.getContext('2d')!,512)
      host.scene.add(model.root)
    }
    host.film(shoot)
    fill(make('h3','Antes de empezar'),make('p',next.brief),
      next.id==='sol-calma'?make('p','El astrolabio cuelga a plomo, así que no necesita ver el horizonte. Mídelo sin mirar nunca al Sol: se trabaja con el punto de luz.','per-small'):
      next.id==='polar-calma'?make('p','El aire dobla la luz y sube un poco lo que ves: 1 o 2 minutos, que se descuentan. La estrella se mira a través de los dos agujeros de la alidada, la regla que gira.','per-small'):
      next.blind?make('p','Aquí no hay flechas de ayuda. Una milla náutica es un minuto de latitud.','per-small'):undefined,
      button('Colgar el astrolabio','per-go',ask))
  }
  /** Prepares the sight in turn: sky, sea and a crooked instrument. */
  function set(){
    sight=turn!.current!
    truth=facts(sight)
    near=sight.body==='polar'?around(sight.utc,sight.at,field+3):[]
    swing=pendulum(lesson!.roll)
    hung=false
    aim=sight.body==='sol'?12:15
    last=0
    phase='brief'
    host.sky(sight)
    stage.dataset.body=sight.body
    stage.dataset.sight=sight.id
    paint()
    place()
  }
  function ask(){
    if(!turn?.current)return finish()
    if(phase!=='brief')set()
    const s=sight!
    phase=stage.dataset.phase='aim' as const
    hung=true
    swing.release()
    const row=make('div','','astro-fine')
    row.append(held('▼','Bajar un poco la alidada',()=>move(-.1)),make('span','Gira la alidada con el dedo. Con las flechas, poco a poco.'),held('▲','Subir un poco la alidada',()=>move(.1)))
    const go=button('Leer los grados','per-go',read)
    go.id='astro-read'
    fill(make('p',(turn.number)+' de '+lesson!.sights.length+' · '+when(s),'per-small'),
      make('p',s.body==='sol'?'Pon el punto de luz en el agujero de la lupa.':'Pon la Polar en el centro del agujero de la lupa.','per-ask'),row,go)
  }
  const months=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
  function when(s:Sight){
    const d=new Date(s.utc),clock=String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0')
    return d.getUTCDate()+' de '+months[d.getUTCMonth()]+', '+clock+' UTC'+(s.body==='sol'?', mediodía solar':'')
  }
  function move(by:number){
    if(phase!=='aim')return
    aim=Math.min(89,Math.max(0,aim+by))
  }
  function read(){
    if(phase!=='aim')return
    if(Math.abs(aim-truth!.height)>field-1){
      card.querySelector('.per-ask')!.textContent=sight!.body==='sol'?'Aún no entra la luz. Sigue girando la alidada.':'La Polar aún no se ve por el agujero. Sigue girando.'
      return
    }
    phase=stage.dataset.phase='read' as const
    // Starts on the ten below, the last figure that can be seen on the limb.
    noted=Math.floor(aim/10)*10
    const value=make('output',angle(noted),'astro-value')
    value.id='astro-value'
    const change=(by:number)=>()=>{
      noted=Math.min(90,Math.max(0,Math.round((noted+by)*6)/6))
      value.textContent=angle(noted)
    }
    const row=make('div','','astro-steps')
    row.append(held('−1°','Un grado menos',change(-1)),held('−10′','Diez minutos menos',change(-1/6)),value,held('+10′','Diez minutos más',change(1/6)),held('+1°','Un grado más',change(1)))
    const go=button('Anotar la altura','per-go',work)
    go.id='astro-note'
    fill(make('p','¿Qué altura marca la punta?','per-ask'),
      make('p','Cada raya es un grado y la larga con número, diez. Calcula a ojo la parte que pasa de la raya: medio grado son 30′.','per-small'),row,go,
      button('Volver a apuntar','per-quiet',()=>{phase='brief';hung=true;const kept=aim;ask();aim=kept}))
  }
  function sums(rows:[string,string,string?][]){
    const t=make('dl','','astro-sums')
    for(const [a,b,cls] of rows){
      const dt=make('dt',a),dd=make('dd',b)
      if(cls)dt.className=dd.className=cls
      t.append(dt,dd)
    }
    return t
  }
  function work(){
    if(phase!=='read')return
    phase=stage.dataset.phase='work' as const
    const s=sight!,shift=printed(truth!.shift),air=printed(truth!.air),size=angle(Math.abs(shift)),plus=shift>=0,row=make('div','','per-options')
    const add=button('Sumar '+size,'',()=>solve(true)),take=button('Restar '+size,'',()=>solve(false))
    add.dataset.sum='mas'
    take.dataset.sum='menos'
    row.append(add,take)
    if(s.body==='sol'){
      fill(make('p','¿Qué haces con la declinación?','per-ask'),
        sums([['Altura medida',angle(noted)],['Se descuenta la refracción del aire','−'+angle(air)],['Del Sol a tu cabeza: 90° − altura',angle(90-noted+air)],['Declinación de ese día',size+(plus?' norte':' sur')]]),
        make('p','La declinación dice cuánto está el Sol al norte o al sur del ecuador. Cambia cada día y viene en el almanaque.','per-small'),
        lesson!.help?make('p','Estás al norte del ecuador: si el Sol está al norte, se suma; si está al sur, se resta.','per-small'):undefined,row)
    }else{
      fill(make('p','¿Qué haces con la corrección?','per-ask'),wheel(plus),
        sums([['Altura medida',angle(noted)],['Se descuenta la refracción del aire','−'+angle(air)],['La Polar está '+(plus?'por debajo':'por encima')+' del polo',size]]),
        lesson!.help?make('p','Tu latitud es la altura del polo, no la de la estrella. Si la estrella está por encima, resta; si está por debajo, suma.','per-small'):undefined,row)
    }
  }
  /** Where the Pole Star stands in her small daily turn round the pole. */
  function wheel(below:boolean){
    const p=make('div','','astro-turn')
    p.innerHTML='<svg viewBox="0 0 220 74" role="img" aria-label="'+(below?'La Polar, debajo del polo':'La Polar, encima del polo')+'"><circle cx="60" cy="37" r="25"/><path d="M55 37h10M60 32v10"/><text x="72" y="41">Polo</text>'+
      '<g transform="translate(60 '+(below?62:12)+')"><path class="star" d="M0-7 1.7-1.7 7 0 1.7 1.7 0 7-1.7 1.7-7 0-1.7-1.7Z"/><text x="12" y="4">Polar</text></g>'+
      '<text class="far" x="128" y="'+(below?66:16)+'">Casiopea, '+(below?'abajo':'arriba')+'</text></svg>'
    return p
  }
  function solve(added:boolean){
    if(phase!=='work'||!turn)return
    phase=stage.dataset.phase='end' as const
    const s=sight!,t=truth!,shift=printed(t.shift),air=printed(t.air),right=added===shift>=0
    if(!right)turn.wrong()
    const found=latitude(s.body,noted,shift,air),{off,ok,got}=turn.close(found)
    paint()
    const aimed=Math.round(Math.abs(aim-t.height)*60),seen=Math.round(Math.abs(noted-aim)*60)
    const plus=(shift>=0?' + ':' − ')+angle(Math.abs(shift))
    const go=button(turn.done?'Terminar':ok?'Siguiente medida':'Repetir la medida','per-go',ask)
    go.id='astro-next'
    const head=off?(ok?'✓':'✗')+' Error de '+off+(off===1?' milla':' millas'):'✓ Latitud exacta'
    fill(make('h3',head,ok?'per-ok':'per-ko'),
      right?undefined:make('p',(shift>=0?'Había que sumar':'Había que restar')+(s.body==='sol'?': el Sol estaba al '+(shift>=0?'norte':'sur')+' del ecuador.':': la Polar estaba '+(shift>=0?'por debajo':'por encima')+' del polo.')+' Lo corregimos y sigues con '+slip+' puntos menos.'),
      sums([[s.body==='sol'?angle(90-noted+air)+plus:angle(noted-air)+plus,angle(found)+' N'],[ 'Latitud verdadera',angle(s.at.lat)+' N'],
        ['Al apuntar',aimed+'′ de error'],['Al leer la escala',seen+'′ de error'],...(ok?[['Puntos',String(got),'astro-got'] as [string,string,string]]:[])]),
      s.where&&ok?make('p','Navegas a la altura de '+s.where+'.','per-ok'):undefined,
      ok?make('p','Un minuto de latitud es una milla náutica.','per-small'):make('p','Para dar por buena la medida hay que quedar a '+limit+' millas o menos. '+(aimed>seen?'Fíjate en el centro del vaivén antes de leer.':'Repasa la escala: cuenta desde el número de abajo.')),go)
  }
  function finish(){
    const l=lesson!,score=turn!.score
    marks.pass(l.id as LessonId,score)
    const following=lessons[lessons.findIndex(x=>x.id===l.id)+1] as Lesson|undefined
    fill(make('h3','Prueba superada: '+score+' puntos','per-ok'),
      make('p',l.sights[0].body==='sol'&&!l.blind?'Latitud = 90° − altura del Sol a mediodía ± declinación.':l.blind?'Así cruzaban el océano: buscaban la latitud del destino y la seguían hasta ver tierra. La longitud no la sabían.':'Latitud = altura de la Polar ± lo que se aparta del polo, hoy menos de 40′. Hacia 1500 se apartaba unos 3 grados y medio.'),
      make('p','Queda guardado en este dispositivo.','per-small'),
      following?button('Siguiente: '+following.title,'per-go',()=>void begin(following)):button('Volver al entrenamiento','per-go',()=>{end();reopen()}),
      button('Repetir esta prueba','per-quiet',()=>void begin(l)))
  }
  function paint(){bar.style.setProperty('--done',String(turn?.progress??0))}
  function end(){
    if(!active)return
    active=false
    lesson=turn=sight=undefined
    card.replaceChildren()
    stage.hidden=true
    document.body.classList.remove('per')
    if(model)model.root.visible=false
    host.film()
    host.sky()
    host.leave()
  }
  function reopen(){
    show()
    host.back()
  }

  // ---------- The instrument before the camera ----------
  let middle={x:0,y:0}
  function place(){
    const s=host.state(),c=host.input(),day=sight!.body==='sol',from=day?200:340
    Object.assign(s,{...water,heading:270,speed:.4,boom:day?50:-50,heel:swing.lean,yaw:0,leeway:0,sway:0,chopFrom:from,chop:.25+lesson!.roll*.12})
    Object.assign(c,{from,wind:5+lesson!.roll,tiller:0})
  }
  function shoot(camera:T.PerspectiveCamera){
    if(!model||!active)return
    const H=innerHeight,W=innerWidth,wide=W>H
    camera.fov=wide?46:62
    camera.updateProjectionMatrix()
    // Bow to the west and a little up, leaning with the boat.
    camera.up.set(0,1,0)
    camera.lookAt(camera.position.x-10,camera.position.y+.9,camera.position.z)
    camera.rotateZ(-swing.lean*.7*rad)
    // The free part of the screen, between the title and the card.
    const box=card.getBoundingClientRect(),head=stage.querySelector('header')!.getBoundingClientRect().bottom-14
    const right=wide&&box.left>W*.4&&box.height?box.left:W,bottom=wide&&right<W?H-14:box.height?box.top-12:H*.72
    const room=bottom-head,radius=Math.max(70,Math.min(right*.4,room*.36,250))
    // Lying down, the glass takes the left edge.
    middle={x:right*(wide&&right<W?.58:.5),y:bottom-radius-4}
    const tall=Math.tan(camera.fov*rad/2),depth=model.radius*H/(2*tall*radius)
    const root=model.root
    root.visible=hung
    root.position.set((middle.x/W*2-1)*tall*camera.aspect*depth,(1-middle.y/H*2)*tall*depth,-depth).applyQuaternion(camera.quaternion).add(camera.position)
    root.position.y+=model.drop
    // Its face looks east, to the eye, and it swings in the plane north-south.
    const tilt=phase==='aim'||phase==='brief'?swing.swing:0
    root.rotation.set(0,Math.PI/2,0)
    root.rotateZ(tilt*side()*rad)
    model.turn(aim,side())
    model.lantern(side()>0)
  }

  // ---------- The glass ----------
  function look(){
    const ctx=glass.getContext('2d')!,n=glass.width,r=n/2,s=sight!,off=truth!.height-(aim+swing.swing)
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,n,n)
    ctx.save()
    ctx.beginPath()
    ctx.arc(r,r,r,0,7)
    ctx.clip()
    if(phase==='read'||phase==='work')limb(ctx,n)
    else if(s.body==='sol')spot(ctx,n,off)
    else through(ctx,n,off)
    // Thick edge of the lens.
    const edge=ctx.createRadialGradient(r,r,r*.8,r,r,r)
    edge.addColorStop(0,'#0000');edge.addColorStop(1,'#0009')
    ctx.fillStyle=edge
    ctx.fillRect(0,0,n,n)
    ctx.restore()
    label.textContent=phase==='read'||phase==='work'?'Escala':s.body==='sol'?'Pínula de abajo':'Por la pínula'
    const hint=lesson!.help&&phase==='aim'&&hung
    glass.dataset.turn=hint&&Math.abs(off)>.9?off>0?'sube':'baja':''
    get('astro-hint').textContent=glass.dataset.turn==='sube'?'▲ Sube la alidada':glass.dataset.turn==='baja'?'▼ Baja la alidada':''
  }
  /** The lower vane with its hole and the spot of sunlight that falls on it.
      With the alidade too low the light falls under the hole. */
  function spot(ctx:CanvasRenderingContext2D,n:number,off:number){
    const r=n/2,k=r/field
    if(plate)ctx.drawImage(plate,40,60,230,230,0,0,n,n)
    // This face of the vane is in the shade of the upper one.
    ctx.fillStyle='#1c120599'
    ctx.fillRect(0,0,n,n)
    // Engraved cross, and the hole with its worn edge.
    ctx.strokeStyle='#1a0f04aa'
    ctx.lineWidth=n*.008
    ctx.beginPath()
    ctx.moveTo(r,n*.06);ctx.lineTo(r,n*.94)
    ctx.moveTo(n*.06,r);ctx.lineTo(n*.94,r)
    ctx.stroke()
    const hole=k*.62
    const lip=ctx.createRadialGradient(r,r,hole*.9,r,r,hole*1.5)
    lip.addColorStop(0,'#e8c47c');lip.addColorStop(1,'#e8c47c00')
    ctx.fillStyle=lip
    ctx.beginPath();ctx.arc(r,r,hole*1.5,0,7);ctx.fill()
    ctx.fillStyle='#0b0703'
    ctx.beginPath();ctx.arc(r,r,hole,0,7);ctx.fill()
    if(Math.abs(off)>field+1)return
    const y=r+off*k,size=k*.62
    ctx.globalCompositeOperation='lighter'
    const light=ctx.createRadialGradient(r,y,0,r,y,size*2.1)
    light.addColorStop(0,'#fff6d8');light.addColorStop(.4,'#ffe6a4');light.addColorStop(.52,'#ffcf6a66');light.addColorStop(1,'#ffb84000')
    ctx.fillStyle=light
    ctx.beginPath();ctx.arc(r,y,size*2.1,0,7);ctx.fill()
    ctx.globalCompositeOperation='source-over'
  }
  /** The eye behind the lower vane: the hole of the upper one and the stars. */
  function through(ctx:CanvasRenderingContext2D,n:number,off:number){
    const r=n/2,k=r/field
    const sky=ctx.createLinearGradient(0,0,0,n)
    sky.addColorStop(0,'#0a1730');sky.addColorStop(1,'#13243f')
    ctx.fillStyle=sky
    ctx.fillRect(0,0,n,n)
    // A point with a soft glow that dies away little by little, as in the sky.
    const at=(x:number,y:number,magnitude:number,bright:boolean)=>{
      const px=r+x*k,py=r-(y+off)*k,core=k*(bright?.17:Math.max(.075,.15-.016*magnitude)),out=core*(bright?8:6)
      const g=ctx.createRadialGradient(px,py,0,px,py,out),tint=bright?'255,241,214':'205,220,255',power=bright?1:Math.max(.6,1.25-.1*magnitude)
      for(let i=0;i<=12;i++){
        const d=i/12,q=(d*out/core)**2
        g.addColorStop(d,`rgba(${tint},${(power*Math.min(1,1.25*Math.exp(-q/2)+.2*(1+q/5)**-1.5)*(1-d*d)).toFixed(3)})`)
      }
      ctx.fillStyle=g
      ctx.beginPath();ctx.arc(px,py,out,0,7);ctx.fill()
    }
    // The vane, out of focus so close to the eye, lit by the lantern. The
    // other eye sees past it, so the stars are there too, to find the way.
    const hole=k*1.5
    ctx.save()
    ctx.beginPath();ctx.rect(0,0,n,n);ctx.arc(r,r,hole,0,Math.PI*2,true)
    ctx.clip()
    ctx.fillStyle='#24160ad0'
    ctx.fillRect(0,0,n,n)
    ctx.globalAlpha=.42
    if(plate)ctx.drawImage(plate,40,60,230,230,0,0,n,n)
    ctx.globalAlpha=1
    const dark=ctx.createRadialGradient(r*.8,r*.7,hole*.6,r,r,r)
    dark.addColorStop(0,'#1c120500');dark.addColorStop(1,'#0a0a10cc')
    ctx.fillStyle=dark
    ctx.fillRect(0,0,n,n)
    ctx.restore()
    // The edge of the hole catches the lantern and melts into the sky.
    const lip=ctx.createRadialGradient(r,r,hole*.86,r,r,hole*1.3)
    lip.addColorStop(0,'#e0ac5a00');lip.addColorStop(.3,'#e0ac5ab0');lip.addColorStop(.48,'#f0c67c90');lip.addColorStop(1,'#a8793500')
    ctx.fillStyle=lip
    ctx.beginPath();ctx.arc(r,r,hole*1.3,0,7);ctx.fill()
    for(const q of near)at(q.x,q.y,q.magnitude,q.id==='polar')
    if(lesson!.help){
      ctx.font='600 '+n*.062+'px system-ui,sans-serif'
      ctx.fillStyle='#fff'
      ctx.fillText('Polar',r+k*.5,r-off*k-k*.45)
    }
  }
  /** The limb under the tip of the alidade, four times larger. */
  function limb(ctx:CanvasRenderingContext2D,n:number){
    if(!tools||!plate)return
    const {dial,engrave}=tools,k=n/33,q=side(),a=aim*rad,x=q*Math.cos(a),y=-Math.sin(a),centre=dial.tip-7
    ctx.save()
    ctx.translate(n/2,n/2)
    ctx.scale(k,k)
    ctx.translate(-x*centre,-y*centre)
    ctx.drawImage(plate,-dial.rim,-dial.rim,dial.rim*2,dial.rim*2)
    engrave(ctx,'#241604')
    // Outside the rim, the dark.
    ctx.beginPath()
    ctx.arc(0,0,dial.rim,0,7)
    ctx.rect(200,-200,-400,400)
    ctx.fillStyle='#0d1a28'
    ctx.fill('evenodd')
    // The end of the alidade: its point marks the degree.
    ctx.rotate(Math.atan2(y,x))
    ctx.shadowColor='#000a'
    ctx.shadowBlur=n*.02
    const g=ctx.createLinearGradient(0,-5,0,5)
    g.addColorStop(0,'#8f6b32');g.addColorStop(.5,'#eccb87');g.addColorStop(1,'#a67d3e')
    ctx.fillStyle=g
    ctx.beginPath()
    ctx.moveTo(dial.vane,-5);ctx.lineTo(dial.vane+10,-5);ctx.lineTo(dial.tip,0);ctx.lineTo(dial.vane+10,5);ctx.lineTo(dial.vane,5)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // ---------- The finger ----------
  let grip:number|undefined
  const bearing=(e:PointerEvent)=>Math.atan2(middle.y-e.clientY,(e.clientX-middle.x)*side())/rad
  pad.onpointerdown=e=>{
    if(phase!=='aim')return
    pad.setPointerCapture(e.pointerId)
    grip=bearing(e)
  }
  pad.onpointermove=e=>{
    if(grip===undefined)return
    if(Math.hypot(e.clientX-middle.x,e.clientY-middle.y)<24)return
    const now=bearing(e),by=((now-grip)%360+540)%360-180
    grip=now
    move(by)
  }
  pad.onpointerup=pad.onpointercancel=()=>{grip=undefined}
  addEventListener('keydown',e=>{
    if(!active||phase!=='aim'||e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
    e.preventDefault()
    e.stopImmediatePropagation()
    move(e.key==='ArrowUp'?.1:-.1)
  },true)

  /** Once per frame of the game. */
  function frame(now:number){
    if(!active||!sight)return
    const dt=last?Math.min(.5,(now-last)/1000):0
    last=now
    host.state().time+=dt
    swing.step(dt)
    place()
    look()
    // For the simulated student and the recorder.
    stage.dataset.aim=aim.toFixed(3)
    stage.dataset.middle=middle.x.toFixed()+' '+middle.y.toFixed()
  }
  get('astro-leave').onclick=()=>{end();reopen()}
  show()
  return {frame,show,get active(){return active}}
}
