import {far,world} from './world.ts'
import {drawRegattaMap} from './regatta-map'
import type {Regatta} from './regatta'
import {placeNames} from './chart-labels'
import {localName,chartPlace} from './chart-places'
import {minutesTo} from './route'
import {starts} from './navigation'
import {rad,type State} from './sim'
import {region as waters} from './region'
import {away,sheets,type Sheet} from './sheets'

type Point={x:number,z:number}
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z)
const nautical=(d:number)=>(d/1852).toFixed(d<1852?3:2).replace('.',',')+' mn'

// This is the simulated vessel only. No browser location or external map service.
export function locationCard(height:(x:number,z:number)=>number,open:()=>void){
  const card=document.createElement('button')
  card.type='button'
  card.id='location'
  card.setAttribute('aria-controls','chart-panel')
  card.innerHTML=`<canvas width="400" height="296" aria-hidden="true"></canvas>
    <span class="place"></span><span class="nautical"></span><span class="region"></span>`
  card.onclick=open
  document.getElementById('game-chart')!.append(card)
  const ctx=card.querySelector('canvas')!.getContext('2d')!
  const name=card.querySelector('.place')!,remaining=card.querySelector('.nautical')!
  const region=card.querySelector('.region')!
  // Sample once. A padded north-up atlas keeps the coast fixed while we pan.
  // The sheets away from Vigo are sampled the first time they are needed.
  const scale=40,drawn=new Map<Sheet,HTMLCanvasElement>()
  function sheetMap(sheet:Sheet){
    const known=drawn.get(sheet)
    if(known)return known
    const base=document.createElement('canvas')
    base.width=Math.ceil(sheet.width/scale)+1
    base.height=Math.ceil(sheet.depth/scale)+1
    drawn.set(sheet,base)
    const brush=base.getContext('2d')!,map=brush.createImageData(base.width,base.height)
    // By squares of a kilometre: on the maps with relief of 2 m each of its
    // pieces opens once, and not once for every row.
    const part=26
    for(let b=0;b<base.height;b+=part)for(let a=0;a<base.width;a+=part)
    for(let y=b;y<Math.min(b+part,base.height);y++)for(let x=a;x<Math.min(a+part,base.width);x++){
      const level=height(sheet.x+x*scale,sheet.z+y*scale)
      if(level>0){
        const i=(y*base.width+x)*4
        const hill=Math.min(1,level/235)
        map.data[i]=239-42*hill
        map.data[i+1]=244-15*hill
        map.data[i+2]=221-33*hill
        map.data[i+3]=255
      }
    }
    brush.putImageData(map,0,0)
    return base
  }
  sheetMap(sheets[0])
  const around=(p:Point)=>sheets.filter(s=>away(p.x,p.z,s)<11000)
  // Reuse the fixed north-up atlas. A departure is distinct from the
  // live location card, which follows the boat or the next waypoint.
  const startSelect=document.querySelector<HTMLSelectElement>('#place')!
  const port=document.querySelector<HTMLCanvasElement>('#port-map')!.getContext('2d')!
  let selectedPort=''
  function departure(){
    const i=startSelect.selectedIndex
    const {x,z}=startSelect.selectedOptions[0].dataset
    const key=startSelect.value+' '+x+' '+z
    if(key===selectedPort)return
    selectedPort=key
    const p=starts[i]??{x:Number(x),z:Number(z)}
    port.fillStyle='#adddf2'
    port.fillRect(0,0,660,192)
    for(const s of around(p)){
      const base=sheetMap(s)
      port.drawImage(base,410-(p.x-s.x)/25,60-(p.z-s.z)/25,base.width*scale/25,base.height*scale/25)
    }
    port.beginPath()
    port.arc(410,60,32,0,Math.PI*2)
    port.fillStyle='#1974eb30'
    port.fill()
    port.beginPath()
    port.arc(410,60,13,0,Math.PI*2)
    port.fillStyle='#1274f4'
    port.fill()
    port.strokeStyle='#fff'
    port.lineWidth=5
    port.stroke()
  }
  let last=-1
  return (boat:State,mark:Point|undefined,track:Point[],reset:boolean,selected:string,race?:Regatta)=>{
    const now=performance.now()
    if(!reset&&now-last<240)return
    last=now
    departure()
    const night=document.body.classList.contains('dusk')
    if(race){
      card.setAttribute('aria-label',drawRegattaMap(ctx,race,boat,night,height))
      return
    }
    const closest=starts.reduce((a,b)=>distance(boat,a)<distance(boat,b)?a:b)
    const place=localName(closest.name)
    const point=mark??closest
    const delta=distance(boat,point),d=nautical(delta)
    name.textContent=mark?localName(selected)||'Mi marca':place
    remaining.textContent=d
    const minutes=mark?minutesTo(boat,mark):null
    region.textContent=!mark?waters(boat.x,boat.z):minutes===null?'Sin avance':minutes===0?'En la marca':
      minutes>599?'Más de 10 h':'≈ '+minutes+' min'
    card.setAttribute('aria-label','Abrir carta · '+(mark?'Distancia a mi marca':'Referencia '+closest.name)+' · '+d.replace(' mn',' millas náuticas'))
    const sx=200,sy=104,metres=35
    const X=(p:Point)=>sx+(p.x-boat.x)/metres
    const Y=(p:Point)=>sy+(p.z-boat.z)/metres
    ctx.fillStyle=night?'#263437':'#e0e1d9'
    ctx.fillRect(0,0,400,296)
    for(const s of around(boat)){
      ctx.globalAlpha=1
      ctx.fillStyle=night?'#163447':'#bde4f5'
      ctx.fillRect(X(s),Y(s),s.width/metres,s.depth/metres)
      if(night)ctx.globalAlpha=.21
      const base=sheetMap(s)
      ctx.drawImage(base,X(s),Y(s),base.width*scale/metres,base.height*scale/metres)
    }
    ctx.globalAlpha=1
    function pin(x:number,y:number,color:string,r=6){
      ctx.beginPath()
      ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fillStyle=color;ctx.fill()
      ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()
    }
    ctx.textBaseline='middle'
    ctx.font='500 17px system-ui'
    ctx.textAlign='center'
    const captions=[]
    const blocked=[{x:sx,y:sy,rx:19,ry:19}]
    const palette=['#f39e32','#33a983','#ef945e','#00a2b9','#ed924a','#319975','#926748','#297653','#43729c']
    for(const [i,p] of starts.entries()){
      const town=chartPlace(p,false,true)
      if(!town)continue
      const x=X(town),y=Y(town)
      if(distance(town,boat)<1250||x<30||x>370||y<10||y>177)continue
      pin(x,y,palette[i]??'#319975')
      blocked.push({x,y,rx:7,ry:7})
      const name=town.name
      captions.push({name,x,y,width:ctx.measureText(name).width+6})
    }
    ctx.fillStyle=night?'#dbedea':'#365457'
    for(const {name,cx,cy} of placeNames(400,193,captions,blocked)){
      ctx.fillText(name,cx,cy)
    }
    ctx.beginPath()
    for(const p of track)ctx.lineTo(X(p),Y(p))
    ctx.lineTo(sx,sy)
    ctx.strokeStyle='#286bc1';ctx.lineWidth=5;ctx.stroke()
    if(mark&&delta>10){
      const r=Math.min(1,162/Math.max(.1,Math.abs(X(mark)-sx)),75/Math.max(.1,Math.abs(Y(mark)-sy)))
      const x=sx+(X(mark)-sx)*r,y=sy+(Y(mark)-sy)*r
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(x,y)
      ctx.setLineDash([8,6]);ctx.strokeStyle='#bd562c';ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([])
      pin(x,y,'#ee7038',10)
    }
    ctx.save()
    ctx.translate(sx,sy);ctx.rotate(boat.heading*rad)
    ctx.fillStyle='#2376ea42'
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,54,-2,-1.14);ctx.fill()
    pin(0,0,'#287af2',12)
    ctx.restore()
  }
}
