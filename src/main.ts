import {makeScene} from './scene'
import {start,defaults,knot,apparent,step} from './sim'
const get=(id:string)=>document.getElementById(id) as HTMLInputElement
async function launch(){
  const {draw,backend}=await makeScene()
  const s=start(),c=defaults()
  let paused=false,onboard=false,elapsed=0,previous=performance.now(),lastUi=-500
  get('device').textContent=backend+' · Modelo experimental'
  function sync(){
    c.tiller=+get('tiller').value/100
    c.sheet=+get('sheet').value
    c.wind=+get('wind').value
    c.from=+get('from').value
    get('t').textContent=c.tiller===0?'Centro':Math.round(Math.abs(c.tiller)*100)+'% '+(c.tiller<0?'Bab.':'Estr.')
    get('m').textContent=c.sheet+'°'
    get('kw').textContent=c.wind+' kn'
    get('df').textContent=c.from+'°'
  }
  for(const el of document.querySelectorAll('input')) el.oninput=sync
  const steer=(n:number)=>{get('tiller').value=String(n);sync()}
  const center=()=>steer(0)
  for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])get('tiller').addEventListener(event,center)
  window.addEventListener('blur',center)
  window.addEventListener('keydown',e=>{
    if(e.target instanceof HTMLInputElement)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')steer(e.key==='ArrowLeft'?-100:100)
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){get('sheet').value=String(c.sheet+(e.key==='ArrowUp'?-2:2));sync()}
  })
  window.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))center()})
  get('view').onclick=()=>{onboard=!onboard;get('view').textContent=onboard?'Exterior':'A bordo'}
  get('pause').onclick=()=>{paused=!paused;get('pause').textContent=paused?'Seguir':'Pausa'}
  get('reset').onclick=()=>{
    Object.assign(s,start())
    for(const el of document.querySelectorAll('input'))el.value=el.defaultValue
    sync()
  }
  sync()
  function frame(now:number){
    const dt=Math.min((now-previous)/1000,.15);previous=now
    if(!paused) elapsed+=dt
    while(elapsed>=1/60){step(s,c,1/60);elapsed-=1/60}
    draw(s,c.tiller,onboard)
    if(now-lastUi>100){
      const a=apparent(s,c)
      get('hud').textContent=(s.speed/knot).toFixed(1)+' kn  ·  '+String(Math.round(s.heading)%360).padStart(3,'0')+'°  ·  Aparente '+Math.round(Math.abs(a.angle))+'° '+(a.angle>0?'Estr.':'Bab.')
      lastUi=now
    }
    requestAnimationFrame(frame)
  }
  frame(previous)
  get('status').textContent=''
}
launch().catch(e=>{console.error(e);get('status').textContent='No se pudo iniciar el 3D. Prueba con WebGPU o WebGL 2 habilitado.'})
