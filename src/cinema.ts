import './cinema.css'
import {atHelm,belowBow,chase,fieldOf,focalOf,limit,maxMarks,positionAt,readTake,truck,turn,type Format,type Pose,type Rig} from './cinema-camera.ts'
import type {MovieSet} from './cinema-entry.ts'
import {CinemaLens} from './cinema-lens.ts'
import {cinemaPanel,icon} from './cinema-panel.ts'

export function openCinema(set:MovieSet,done:()=>void){
  const lens=new CinemaLens(),ui=cinemaPanel()
  const get=(id:string)=>ui.querySelector<HTMLElement>('#cine-'+id)!
  const button=(id:string)=>get(id) as HTMLButtonElement
  const input=(id:string)=>get(id) as HTMLInputElement
  const select=(id:string)=>get(id) as HTMLSelectElement
  const wasPaused=set.paused(),oldSky=set.sky.value,stage=get('frame')
  const keys=new Set<string>(),fingers=new Map<number,{x:number,y:number}>()
  const events=new AbortController()
  const base='ria-cine-1-'+set.map+'-'+set.boat.boat+'-'
  let marks:Pose[]=[],running=false,at=0,busy=false,closed=false,timer=0,stored=true
  const proof=get('proof') as HTMLImageElement,saveLink=get('save') as HTMLAnchorElement
  let download='',photo:File|undefined,resume=false
  let previousTime='',moving='',held=0
  const notify=(text:string)=>{
    clearTimeout(timer)
    const e=get('note')
    e.textContent=text
    e.hidden=false
    timer=window.setTimeout(()=>{e.hidden=true},3000)
  }
  function clock(){
    const time=Math.floor(set.boat.time)
    const label=[Math.floor(time/60),time%60].map(v=>String(v).padStart(2,'0')).join(':')
    if(previousTime!==label)get('time').textContent=previousTime=label
    get('time').classList.toggle('rolling',!set.paused())
  }
  function playState(){
    const waiting=set.paused()
    button('play').innerHTML=icon(waiting?'play':'stop')
    button('play').title=waiting?'Navegar':'Congelar la simulación'
    button('play').setAttribute('aria-label',button('play').title)
    clock()
  }
  function printSize(){
    const {width,height}=lens.pixels
    get('resolution').textContent=width+' × '+height+' px'
    button('photo').title='Foto PNG · '+get('resolution').textContent
  }
  function sync(){
    const p=lens.pose
    for(const [id,v,unit] of [['mm',p.mm,' mm'],['fov',fieldOf(p.mm),'°'],['ev',p.ev,' EV']] as const){
      input(id).value=String(v)
      get(id+'-value').textContent=(id==='ev'?v.toFixed(1).replace('.',','):Math.round(v))+unit
    }
    const height=p.y<0?'Bajo la marea':'Sobre la marea'
    get('height').textContent=lens.detached?height+' · '+Math.abs(p.y).toFixed(1).replace('.',',')+' m':'Arrastra para mirar. Elige un plano para moverte.'
    select('rig').value=lens.rig
    select('format').value=lens.format
    for(const key of ['left','up','down','right','rise','dip'])button(key).disabled=!lens.detached
    set.invalidate()
  }
  function status(){
    const n=marks.length
    for(const k of ['marks','delete'])button(k).disabled=!n
    for(const k of ['go','scrub'])button(k).disabled=n<2
    button('add').disabled=n>=maxMarks
    button('go').innerHTML=icon(running?'stop':'play')
    button('go').setAttribute('aria-label',running?'Pausar el recorrido':'Reproducir recorrido de cámara')
    get('path-help').textContent=!stored?'Sin almacenamiento. Marcas disponibles durante esta toma.':
      !n?'Guarda el inicio y el final del movimiento.':n===1?'Mueve la cámara y guarda la segunda marca.':
      'Recorrido guardado en este dispositivo · '+n+' posiciones'
  }
  function play(value:boolean){
    running=value
    status()
  }
  function markList(index=marks.length-1){
    const list=select('marks')
    list.replaceChildren()
    if(!marks.length)list.add(new Option('Sin marcas',''))
    else marks.forEach((p,i)=>list.add(new Option(String(i+1).padStart(2,'0')+' · '+Math.round(p.mm)+' mm',String(i))))
    list.selectedIndex=Math.max(0,index)
    status()
  }
  const takeKey=()=>base+lens.rig
  function save(){
    try{
      if(marks.length)localStorage.setItem(takeKey(),JSON.stringify({rig:lens.rig,format:lens.format,seconds:+select('seconds').value,marks}))
      else localStorage.removeItem(takeKey())
    }catch{stored=false}
    status()
  }
  function load(){
    marks=[]
    select('seconds').value='8'
    let take:ReturnType<typeof readTake>
    try{take=readTake(localStorage.getItem(takeKey())??'')}catch{stored=false}
    if(take&&take.rig===lens.rig){
      marks=take.marks
      const seconds=String(take.seconds)
      if([...select('seconds').options].some(o=>o.value===seconds))select('seconds').value=seconds
      if(lens.format!==take.format){
        lens.format=take.format
        set.viewfinder(lens)
        printSize()
      }
    }
    markList(0)
    input('scrub').value='0'
    at=0
    play(false)
  }
  function seek(part:number){
    if(!marks.length)return
    at=limit(part,0,1)
    lens.pose=positionAt(marks,at)
    select('marks').selectedIndex=Math.round(at*(marks.length-1))
    input('scrub').value=String(at)
    sync()
  }
  function manual(){if(running)play(false)}
  function rig(next:Rig){
    if(next!==lens.rig){
      lens.switchRig(next,set.boat)
      load()
    }
    sync()
  }
  function focal(mm:number){
    manual()
    lens.pose.mm=limit(mm,8,180)
    sync()
  }
  function clean(show:boolean){
    ui.classList.toggle('clean',show)
    stage.focus({preventScroll:true})
  }
  const hidden=()=>ui.classList.contains('clean')
  function close(forced=false){
    if(closed)return
    closed=true
    events.abort()
    clearTimeout(timer)
    if(download)URL.revokeObjectURL(download)
    ui.close()
    ui.remove()
    document.body.classList.remove('filming')
    document.body.style.removeProperty('--cine-width')
    document.body.style.removeProperty('--cine-height')
    set.viewfinder()
    if(set.sky.value!==oldSky&&!set.liveSky()){
      set.sky.value=oldSky
      set.sky.dispatchEvent(new Event('change'))
    }
    // Never resume a casualty or a lesson that took control in the meantime.
    if(!forced)set.pause(wasPaused)
    set.invalidate()
    done()
    if(!forced)document.getElementById('view')?.focus({preventScroll:true})
  }
  function exit(){
    if(!get('review').hidden){review(false);return}
    if(hidden())clean(false)
    else close()
  }
  get('close').onclick=()=>close()
  ui.oncancel=e=>{e.preventDefault();exit()}
  get('clean').onclick=()=>clean(true)
  get('play').onclick=()=>{
    set.pause(!set.paused())
    playState()
  }
  select('rig').onchange=()=>rig(select('rig').value as Rig)
  select('format').onchange=()=>{
    lens.format=select('format').value as Format
    set.viewfinder(lens)
    printSize()
    if(marks.length)save()
  }
  input('mm').oninput=()=>focal(+input('mm').value)
  input('fov').oninput=()=>focal(focalOf(+input('fov').value))
  input('ev').oninput=()=>{manual();lens.pose.ev=+input('ev').value;sync()}
  get('grid').onclick=()=>{
    const grid=get('guides')
    grid.hidden=!grid.hidden
    get('grid').setAttribute('aria-pressed',String(!grid.hidden))
  }
  get('reset').onclick=()=>{
    manual()
    lens.pose=lens.detached?chase():{...atHelm(),mm:lens.native}
    if(lens.rig==='libre'){
      lens.rig='seguir'
      lens.switchRig('libre',set.boat)
    }
    sync()
  }
  for(const [key,mark] of [['port',chase(-20,2,4)],['bow',chase(6,-14,3.2)],['aerial',chase(22,30,44)],['dive',belowBow()]] as const){
    get(key).onclick=()=>{
      manual()
      rig('seguir')
      lens.pose={...mark,ev:lens.pose.ev}
      sync()
    }
  }
  const weather=select('weather')
  for(const o of set.sky.options)weather.add(new Option(o.text,o.value))
  weather.value=oldSky
  weather.disabled=set.liveSky()
  get('weather-help').textContent=weather.disabled?'El parte real controla el cielo.':'Al salir se recupera el cielo anterior.'
  weather.onchange=()=>{
    if(set.liveSky())return
    set.sky.value=weather.value
    set.sky.dispatchEvent(new Event('change'))
  }
  get('add').onclick=()=>{
    manual()
    marks.push({...lens.pose})
    markList()
    seek(marks.length>1?1:0)
    save()
  }
  get('delete').onclick=()=>{
    manual()
    const i=select('marks').selectedIndex
    if(i<0||!marks.length)return
    marks.splice(i,1)
    markList(Math.min(i,marks.length-1))
    seek(marks.length>1?Math.min(i,marks.length-1)/(marks.length-1):0)
    if(!marks.length){at=0;input('scrub').value='0'}
    save()
  }
  select('marks').onchange=()=>{
    manual()
    seek(marks.length>1?select('marks').selectedIndex/(marks.length-1):0)
  }
  select('seconds').onchange=()=>{if(marks.length)save()}
  get('go').onclick=()=>{
    if(marks.length<2)return
    if(at>=1)seek(0)
    play(!running)
  }
  input('scrub').oninput=()=>{manual();seek(+input('scrub').value)}
  const tools=[['lens','optics'],['move','motion'],['sky','light'],['route','path']]
  for(const [name,panel] of tools){
    const tab=get(name)
    tab.setAttribute('aria-controls',get(panel).id)
    tab.setAttribute('aria-expanded','false')
    tab.onclick=()=>{
      const visible=get(panel).hidden
      for(const [k,id] of tools){
        get(id).hidden=!visible||k!==name
        get(k).setAttribute('aria-expanded',String(!get(id).hidden))
      }
    }
  }
  const separation=()=>{
    const [a,b]=fingers.values()
    return a&&b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1
  }
  let travelled=0
  stage.onpointerdown=e=>{
    if(e.button!==0)return
    if(!fingers.size)travelled=0
    stage.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  stage.onpointermove=e=>{
    const p=fingers.get(e.pointerId)
    if(!p)return
    const before=separation(),dx=e.clientX-p.x,dy=e.clientY-p.y
    travelled+=Math.hypot(dx,dy)
    p.x=e.clientX;p.y=e.clientY
    if(fingers.size===2){focal(lens.pose.mm*separation()/before);return}
    if(travelled<3)return
    manual()
    const scale=fieldOf(lens.pose.mm)/Math.max(stage.clientWidth,stage.clientHeight)
    lens.pose.yaw=turn(lens.pose.yaw-dx*scale)
    lens.pose.tilt=limit(lens.pose.tilt+dy*scale,-89,89)
    sync()
  }
  stage.onpointerup=e=>{
    fingers.delete(e.pointerId)
    if(hidden()&&!fingers.size&&travelled<5)clean(false)
  }
  stage.onlostpointercapture=e=>{fingers.delete(e.pointerId)}
  stage.onwheel=e=>{e.preventDefault();focal(lens.pose.mm*Math.exp(-e.deltaY*.0015))}
  for(const id of ['up','down','left','right','rise','dip']){
    const b=get(id)
    b.onpointerdown=e=>{
      if(e.button!==0)return
      b.setPointerCapture(e.pointerId)
      moving=id;held=0
    }
    b.onlostpointercapture=()=>{if(moving===id)moving=''}
    b.onclick=e=>{if(!e.detail||held===0){moving=id;travel(.08);moving=''}}
  }
  function release(){
    fingers.clear()
    keys.clear()
    moving=''
  }
  window.addEventListener('blur',release,{signal:events.signal})
  ui.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape'){e.preventDefault();exit();return}
    if(busy||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement||e.altKey||e.metaKey||e.ctrlKey)return
    if(e.code==='KeyH'&&!e.repeat)clean(!hidden())
    if(e.code==='Space'&&e.target===stage){e.preventDefault();if(!e.repeat)button('play').click()}
    keys.add(e.code)
  }
  ui.onkeyup=e=>{e.stopPropagation();keys.delete(e.code)}
  function travel(dt:number){
    if(!lens.detached)return
    const key=(t:string,k:string)=>Number(moving===t||keys.has(k))
    const ahead=key('up','KeyW')-key('down','KeyS'),side=key('right','KeyD')-key('left','KeyA'),rise=key('rise','KeyE')-key('dip','KeyQ')
    if(!ahead&&!side&&!rise)return
    manual()
    held+=dt
    const scale=dt*(keys.has('ShiftLeft')?24:moving?Math.min(14,3+held*5):6)/Math.hypot(ahead,side,rise)
    lens.pose=truck(lens.pose,ahead*scale,side*scale,rise*scale)
    sync()
  }
  // A rendered still can finish long after the initiating tap, especially
  // on a tablet. Save or share from a new, explicit gesture on the proof.
  function review(open:boolean){
    for(const el of ui.children)if(el instanceof HTMLElement&&el!==get('review')&&el!==get('note'))el.inert=open
    get('review').hidden=!open
    get('note').hidden=true
    if(open)saveLink.focus({preventScroll:true})
    else{
      if(download)URL.revokeObjectURL(download)
      download=''
      proof.removeAttribute('src')
      saveLink.removeAttribute('href')
      photo=undefined
      button('photo').disabled=busy=false
      if(resume)set.pause(false)
      button('photo').focus({preventScroll:true})
    }
  }
  get('back').onclick=()=>review(false)
  get('share').onclick=async()=>{
    if(!photo||!navigator.canShare?.({files:[photo]}))return
    try{await navigator.share({files:[photo]})}
    catch(e){if(!closed&&!(e instanceof DOMException&&e.name==='AbortError'))notify('Puedes guardar la foto en Archivos.')}
  }
  button('photo').onclick=()=>{
    if(busy)return
    busy=true
    resume=!set.paused()
    set.pause(true)
    release()
    notify('Preparando foto · '+get('resolution').textContent)
    button('photo').disabled=true
    lens.printing=true
    set.viewfinder(lens)
    set.invalidate()
  }
  function frame(){
    if(!lens.printing)return
    lens.printing=false
    // Copy in this render tick, before the WebGPU swap or WebGL discard.
    const filename='Rias-'+set.boat.boat+'-'+set.map+'-'+set.canvas.width+'x'+set.canvas.height+'-'+Math.round(set.boat.time*1000)+'.png'
    const present=(blob:Blob|null)=>{
      if(closed)return
      if(!blob){review(false);notify('No se pudo guardar la foto.');return}
      photo=new File([blob],filename,{type:'image/png'})
      download=URL.createObjectURL(photo)
      saveLink.download=filename
      saveLink.href=proof.src=download
      button('share').hidden=!navigator.canShare?.({files:[photo]})
      review(true)
    }
    try{set.canvas.toBlob(present,'image/png')}catch{present(null)}
    requestAnimationFrame(()=>{if(!closed){set.viewfinder(lens);set.invalidate()}})
  }
  document.body.append(ui)
  document.body.classList.add('filming')
  set.pause(true)
  set.viewfinder(lens)
  ui.showModal()
  stage.focus({preventScroll:true})
  load()
  sync()
  playState()
  printSize()
  return {close,frame,advance(dt:number){
    if(busy)return 0
    travel(dt)
    if(running){
      seek(at+dt/+select('seconds').value)
      if(at>=1)play(false)
    }
    clock()
    return +select('speed').value
  }}
}
