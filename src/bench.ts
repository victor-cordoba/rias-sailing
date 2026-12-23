import {quantile} from './pace.ts'

// Medidor de fluidez, solo con ?medir. Recorre tres sitios en tres calidades y
// deja una tabla que se puede compartir desde el propio móvil.
export type Leg={site:string,quality:string,open:()=>void}
export type Row={site:string,quality:string,fps:number,p95:number,cpu:number,detail:string}
const warm=4000

export function summary(gaps:number[],work:number[]){
  const sorted=[...gaps].sort((a,b)=>a-b),total=gaps.reduce((a,b)=>a+b,0)
  return {fps:total?1000*gaps.length/total:0,p95:quantile(sorted,.95),
    cpu:quantile([...work].sort((a,b)=>a-b),.5)}
}
export function report(rows:readonly Row[],device:string){
  const n=(v:number,d=0)=>v.toFixed(d).replace('.',',')
  return ['Fluidez · O Capitán do Carallo',device,
    ...rows.map(r=>`${r.site} · ${r.quality}: ${n(r.fps)} FPS, peor 5 % ${n(r.p95)} ms, cálculo ${n(r.cpu,1)} ms, ${r.detail}`)].join('\n')
}

export function bench(legs:Leg[],device:()=>string,detail:()=>string,done:()=>void,span=11000){
  const rows:Row[]=[],panel=document.createElement('section')
  panel.id='bench'
  panel.setAttribute('aria-label','Medidor de fluidez')
  const title=document.createElement('h2'),note=document.createElement('p'),table=document.createElement('table')
  title.textContent='Midiendo la fluidez'
  table.innerHTML='<thead><tr><th>Sitio</th><th>Calidad</th><th>FPS</th><th>Peor 5 %</th><th>Cálculo</th></tr></thead><tbody></tbody>'
  const send=document.createElement('button'),close=document.createElement('button')
  send.textContent='Compartir';close.textContent='Jugar'
  send.hidden=close.hidden=true
  const actions=document.createElement('div')
  actions.append(send,close)
  panel.append(title,note,table,actions)
  document.body.append(panel)
  let at=-1,since=0,last=-1,gaps:number[]=[],work:number[]=[]
  function next(now:number){
    at++
    since=now
    last=-1
    gaps=[];work=[]
    if(at<legs.length){legs[at].open();return}
    title.textContent='Resultado'
    note.textContent='Compártelo o haz una captura de esta pantalla.'
    send.hidden=close.hidden=false
    done()
  }
  send.onclick=async()=>{
    const text=report(rows,device())
    try{
      if(navigator.share)await navigator.share({text})
      else{await navigator.clipboard.writeText(text);send.textContent='Copiado'}
    }catch{}
  }
  close.onclick=()=>{panel.remove()}
  let restart=false
  document.addEventListener('visibilitychange',()=>{restart=true})
  return (now:number,cpu:number)=>{
    if(at>=legs.length)return false
    if(at<0)next(now)
    // La página oculta no dibuja: esa pausa repite la medida, no la estropea.
    if(restart){restart=false;since=now;gaps=[];work=[]}
    else if(last>=0&&now-since>warm){gaps.push(now-last);work.push(cpu)}
    last=now
    const leg=legs[at],left=Math.ceil((legs.length*(warm+span)-at*(warm+span)-(now-since))/1000)
    note.textContent=`${leg.site} · ${leg.quality}. Quedan ${Math.max(0,left)} s. No toques la pantalla.`
    if(now-since<warm+span)return true
    const result=summary(gaps,work),row={site:leg.site,quality:leg.quality,...result,detail:detail()}
    rows.push(row)
    const line=table.tBodies[0].insertRow()
    for(const text of [row.site,row.quality,String(Math.round(row.fps)),Math.round(row.p95)+' ms',row.cpu.toFixed(1).replace('.',',')+' ms'])
      line.insertCell().textContent=text
    next(now)
    return at<legs.length
  }
}
