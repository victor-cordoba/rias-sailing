import {lens,powers} from './lens'
import {fingers,fitView,pinchView,photoRect,roundLength,type Photo} from './chart-view'
import {sightFrame,visualFix,lengthNM,chartMark} from './chart-sight'
import {far,galicia,sources,world,worlds,type WorldId} from './world'
import {hereSaid} from './arrival'
import {landmarks} from './landmarks'
import {placeNames,type Box} from './chart-labels'
import {locationCard} from './location'
import {chartPlace} from './chart-places'
import {regattaFocus} from './regatta-map'
import {dark} from './faults.ts'
import './chart.css'
import './chart-layers.css'
import {chartLayers,layerTools} from './chart-layers'
import {departureProblem,footprints,occupied,travelDistance,type ChartTravel} from './chart-travel'
import {advance,clearLeg,emptyPassage,logFix,maxMarks,passageLength,passageWords,readMarks} from './route'
import {course,pins,markGate,signals,type Regatta} from './regatta'
import {milesLeft,remainingTour,type Tour} from './guide'
import {reciprocal} from './wind-dial'
import {swinging} from './anchor.ts'
import {shelter} from './lee.ts'
import {rad,wrap,knot,waterSpeed,type State,type Input} from './sim'

type Point = {x:number,z:number}
type Height = (x:number,z:number)=>number
const mile=1852
import {geographicPoint} from './terrain'
import {firstStart,starts,type Obstacle} from './navigation'
import {region} from './region'
import {chartBank,bankVisible,keelDraft,shallow} from './samil-bank'
import {nearSpan,span} from './toralla-site'
import {samilBeach,vaoBeach,coruxoBeach} from './beach-profile'
import {depthAt} from './shoals'
import {sanAnton,sanSimon} from './simon-site'
import {swimBuoys} from './rodas'
const north=(z:number)=>geographicPoint(0,z).lat
const east=(x:number)=>geographicPoint(x,0).lon
const bearing=(a:number)=>String(wrap(Math.round(a))).padStart(3,'0')+'°'

// Cache only the static terrain. Unknown cells are hatched, never navigable water.
function terrain(height:Height,mode:string,origin:Point,w:number,h:number,scale:number,photos:readonly Photo[],level:number,draft:number){
  const bitmap=document.createElement('canvas')
  const factor=Math.min(1,720/Math.max(w,h))
  bitmap.width=Math.max(1,Math.floor(w*factor))
  bitmap.height=Math.max(1,Math.floor(h*factor))
  const ctx=bitmap.getContext('2d')!
  const photo=mode==='aerial'
  if(photo){
    ctx.save()
    ctx.scale(bitmap.width/w,bitmap.height/h)
    // Draw the overview first. Detailed photos are already held by Three.
    // Panning in the chart must never load another texture from the server.
    for(const p of photos){
      const r=photoRect(p,origin,w,h,scale)
      if(r)ctx.drawImage(p.image,r.x,r.y,r.width,r.height)
    }
    ctx.restore()
  }
  const image=photo?ctx.getImageData(0,0,bitmap.width,bitmap.height):ctx.createImageData(bitmap.width,bitmap.height)
  const dx=w*scale/bitmap.width,dz=h*scale/bitmap.height
  const previous=new Float32Array(bitmap.width)
  const rows=chartBank(samilBeach,origin.z,dz,bitmap.height,draft,level)
  const cols=chartBank(vaoBeach,origin.x,dx,bitmap.width,draft,level)
  const cove=chartBank(coruxoBeach,origin.x,dx,bitmap.width,draft,level)
  // The rest of the shore, once the scale can show so thin a strip.
  const close=draft>level&&dx<=20
  const thin=(x:number,z:number)=>close&&depthAt(x,z)<=draft-level
  const water=mode==='simple'?[22,65,85]:mode==='relief'?[33,102,122]:[185,223,228]
  for(let y=0;y<bitmap.height;y++){
    let left=0
    const z=origin.z+(y+.5)*dz,limit=rows[2*y],edge=rows[2*y+1]
    for(let x=0;x<bitmap.width;x++){
      const east=origin.x+(x+.5)*dx
      const a=height(east,z)
      const i=4*(x+y*bitmap.width)
      const above=previous[x]
      const data=image.data
      if(!Number.isFinite(a)){
        const k=(x+y)%12<3?24:0
        data[i]=82+k;data[i+1]=95+k;data[i+2]=106+k
      }else if(a===0&&((east>=limit&&east<=edge)||(z>=cols[2*x]&&z<=cols[2*x+1])||
        (z>=cove[2*x]&&z<=cove[2*x+1])||thin(east,z))){
        // This sand is shallow for the selected boat and board setting.
        const rim=east>=limit&&east<=edge?east-limit<dx*1.3:Math.abs(z-Math.min(cols[2*x],cove[2*x]))<dz*1.3
        const mark=(x-y+720)%6<2
        data[i]=rim?118:mark?220:255
        data[i+1]=rim?69:mark?149:219
        data[i+2]=rim?37:mark?68:132
      }else if(a===0){
        data[i]=water[0];data[i+1]=water[1];data[i+2]=water[2]
      }else if(a<=level){
        // Inundated shore remains a collision boundary, including in the
        // aerial view. Never present an unmeasured draft as a clearance.
        const hatch=(x+y)%6<2
        data[i]=hatch?110:212;data[i+1]=hatch?82:161;data[i+2]=hatch?44:90
      }else if(photo){
        data[i+3]=255
      }else if(mode==='relief'){
        // Local slope and altitude affect land shading only.
        const slope=(a-left)/dx+(a-above)/dz
        const shade=Math.min(46,Math.max(-46,50*(slope||0)))
        const high=Math.min(1,a/480)
        data[i]=118+104*high+shade
        data[i+1]=155+51*high+shade
        data[i+2]=99+61*high+shade
      }else{
        const coast=(x>0 && left===0)||(y>0 && above===0)
        data[i]=coast?84:236;data[i+1]=coast?111:225;data[i+2]=coast?102:185
      }
      data[i+3]=255
      previous[x]=a
      left=a
    }
  }
  ctx.putImageData(image,0,0)
  return bitmap
}

export function installChart(height:Height,obstacles:readonly Obstacle[],photos:readonly Photo[],travel?:ChartTravel){
  let photoCount=0,level=0,look=0
  const root=document.createElement('div')
  root.id='game-chart'
  root.innerHTML=`
    <div id="chart-tools">
      <button type="button" id="scenic" hidden aria-label="Ver paisaje sin mandos" title="Ver paisaje sin mandos">
        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true">
          <path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M3 15l5-5 5 5 3-3 5 4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="14.5" cy="8" r="1.5"/>
        </svg><span>Paisaje</span>
      </button>
    </div>
    <div id="optics">
      <span id="behind-land" role="status" hidden>Tras el relieve</span>
      <div id="lens">
        <button type="button" id="zoom-out" aria-label="Reducir" title="Reducir">−</button>
        <div id="bearing" hidden></div>
        <button type="button" id="zoom-in" aria-label="Ampliar" title="Ampliar">+</button>
      </div>
      <select id="landmark" aria-label="Centrar los prismáticos en una referencia del paisaje">
        <option value="">Mirada libre</option>
      </select>
    </div>
    <dialog id="chart-panel" aria-label="Carta de juego" hidden>
      <div class="chart-row chart-head">
        <h2 id="chart-title">${world.sea}</h2>
        <button type="button" id="chart-zones" aria-haspopup="dialog" hidden>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg>
          <span>Cambiar de zona</span><small>Estás en ${hereSaid}</small>
        </button>
        ${layerTools}
        <button id="chart-center" title="Centrar en el barco" aria-label="Centrar en el barco">
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2" fill="currentColor"/>
            <path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>
          </svg>
        </button>
        <div class="chart-zoom">
        <button id="chart-minus" aria-label="Alejar">−</button>
        <button id="chart-plus" aria-label="Acercar">+</button></div>
        <button id="chart-close" aria-label="Cerrar carta">×</button>
      </div>
      <div class="chart-row chart-data">
        <span id="chart-position"></span>
        <div class="chart-course"><b id="chart-bow"></b><span id="chart-view"></span><span id="chart-wind"></span></div>
      </div>
      <canvas id="chart-map" tabindex="0" aria-label="Norte arriba. Toca para marcar o arrastra para desplazar. Flechas para mover y Entrar para marcar el centro."></canvas>
      <div id="chart-navigate" class="chart-row">
        <select id="chart-route" aria-label="Destino de la carta"><option value="">Destino</option></select>
        <span id="chart-target"></span><button type="button" id="chart-add" aria-pressed="false" title="Añadir más puntos a la ruta" hidden>+ Punto</button><button id="chart-clear">Borrar</button>
      </div>
      <div id="chart-jump" hidden>
        <span id="chart-jump-note" role="status"></span>
        <button type="button" id="chart-go" aria-describedby="chart-jump-note">Teletransportarme</button>
      </div>
      <div id="chart-travel-bar" hidden>
        <div>
          <b id="chart-travel-status" role="status" aria-live="polite" aria-atomic="true"></b>
          <span id="chart-travel-note">Al confirmar, pasarás a navegación libre.</span>
        </div>
        <button type="button" id="chart-cancel">Cancelar</button>
        <button type="button" id="chart-confirm" aria-describedby="chart-travel-status chart-travel-note" disabled>Teletransportarme</button>
      </div>
      <div class="chart-note"><span id="chart-tide"></span>Sin sondas ni validez náutica · PNOA, ${sources}, CC BY 4.0${far?', y © OpenStreetMap':''}</div>
    </dialog>`
  document.body.append(root)
  const get=(id:string)=>root.querySelector<HTMLElement>('#chart-'+id)!
  const panel=get('panel') as HTMLDialogElement,target=get('target')
  const optics=root.querySelector<HTMLSelectElement>('#landmark')!
  const observed=()=>optics.value===''?undefined:landmarks[+optics.value]
  // Two small keys beside the bearing. A pinch on the view does the same.
  const closer=root.querySelector<HTMLButtonElement>('#zoom-in')!,wider=root.querySelector<HTMLButtonElement>('#zoom-out')!
  closer.onclick=()=>lens.step(1)
  wider.onclick=()=>lens.step(-1)
  const ring=(power:number)=>{closer.disabled=power>=powers.max;wider.disabled=power<=powers.min}
  lens.watch(ring)
  ring(lens.power)
  window.addEventListener('keydown',e=>{
    if(!document.body.classList.contains('glass')||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return
    if(e.key==='+'||e.key==='=')lens.step(1)
    if(e.key==='-')lens.step(-1)
  })
  let previousZoom:number|undefined
  // The race view follows the skipper until a hand moves or scales the chart.
  let framed:number|undefined
  const closest=()=>race?7:5
  const route=get('route') as HTMLSelectElement
  for(const [i,p] of starts.entries())route.add(new Option(p.name,String(i)))
  if(travel?.zones){
    get('zones').hidden=false
    get('zones').onclick=()=>travel.zones!()
    const others=document.createElement('optgroup')
    others.label='Otras zonas'
    for(const w of worlds)if(w!==world)others.append(new Option(w.name,'zona:'+w.id))
    route.append(others)
  }
  const locate=locationCard(height,openChart)
  const toggle=root.querySelector<HTMLButtonElement>('#location')!
  toggle.setAttribute('aria-expanded','false')
  const mode=chartLayers(get,
    id=>terrain(height,id,far?starts[0]:{x:-7350,z:-3810},216,124,47,photos,0,0),
    ()=>photos.length,()=>{cache=undefined;draw()})
  const pick=get('travel'),status=get('travel-status'),barTravel=get('travel-bar')
  const confirm=get('confirm') as HTMLButtonElement
  pick.hidden=!travel
  let pin:Point|undefined
  // Departure under the pin, if one of them was tapped, and those on view.
  let landing:number|undefined,sites:{i:number,x:number,y:number}[]=[]
  const jump=get('jump'),jumpNote=get('jump-note'),go=get('go') as HTMLButtonElement
  const canvas=get('map') as HTMLCanvasElement
  const chartLabel=canvas.getAttribute('aria-label')
  const pinLabel='Toca un sitio o el agua para aparecer allí. Flechas para mover, Mayús para afinar y Entrar para elegir el centro.'
  const ctx=canvas.getContext('2d')!
  const footer=document.querySelector('footer')
  const markers=galicia?swimBuoys(height):[]
  const track:Point[]=[]
  let leg:number|undefined
  let passage:Tour['legs']=[]
  let race:Regatta|undefined
  let boat:State,wind:Input,lastTime=-1
  let zoom=0,scale=1,w=0,h=0
  let center:Point={x:0,z:0},origin:Point={x:0,z:0}
  let follow=true,message=''
  // One mark is a bearing. Several are a route, kept in order.
  let plan=emptyPassage(),adding=false,legs:{key:string,open:boolean[]}={key:'',open:[]}
  const water=(p:Point)=>height(p.x,p.z)===0&&!shallow(p,keelDraft(boat.boat,boat.board),level)&&!nearSpan(p,6)&&!occupied(p,obstacles)
  function openLegs(){
    const key=JSON.stringify([plan.marks,level,boat.boat,boat.board])
    if(legs.key!==key)legs={key,open:plan.marks.slice(1).map((b,i)=>clearLeg(plan.marks[i],b,water))}
    return legs.open
  }
  function clearPlan(){plan=emptyPassage();adding=false;route.value='';message='';jump.hidden=true}
  let cache:HTMLCanvasElement|undefined
  let draft=0
  let drag:{id:number,x:number,y:number,center:Point,moved:boolean}|undefined
  const touches=new Map<number,{x:number,y:number}>()
  let pinch:{start:ReturnType<typeof fingers>,origin:Point,mpp:number,zoom:number}|undefined
  const fingerPair=()=>{
    const [a,b]=touches.values()
    return fingers(a,b)
  }
  function contact(e:PointerEvent){
    const r=canvas.getBoundingClientRect()
    return {x:e.clientX-r.left,y:e.clientY-r.top}
  }
  const X=(x:number)=>w/2+(x-center.x)/scale
  const Y=(z:number)=>h/2+(z-center.z)/scale

  function resize(){
    const top=footer?.getBoundingClientRect().top??innerHeight
    root.style.setProperty('--chart-bottom',Math.max(16,innerHeight-top+8)+'px')
    cache=undefined
    draw()
  }
  function label(t:string,x:number,y:number){
    ctx.fillStyle='white'
    ctx.fillText(t,x,y)
  }
  function line(x:number,y:number,u:number,v:number){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  }
  function disc(x:number,y:number,r:number,color:string){
    ctx.fillStyle=color
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  function needle(x:number,y:number,angle:number,color:string,size:number){
    ctx.save()
    ctx.translate(x,y);ctx.rotate(angle*rad)
    ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.6,size*.75)
    ctx.lineTo(0,size*.44);ctx.lineTo(-size*.6,size*.75);ctx.closePath()
    ctx.fillStyle=color;ctx.fill()
    ctx.strokeStyle='#0d263e';ctx.lineWidth=1.5;ctx.stroke()
    ctx.restore()
  }
  // Water in the lee of the land for the wind of the moment, coarse and soft.
  let breeze:number|undefined,shade:{key:string,canvas:HTMLCanvasElement}|undefined
  function leeward(){
    if(breeze===undefined)return
    const cell=9,cols=Math.ceil(w/cell),rows=Math.ceil(h/cell)
    const from=Math.round(breeze/3)*3,key=[center.x,center.z,scale,cols,rows,from].join()
    if(shade?.key!==key&&!drag&&!pinch){
      const canvas=shade?.canvas??document.createElement('canvas')
      canvas.width=cols;canvas.height=rows
      const c=canvas.getContext('2d')!,image=c.createImageData(cols,rows)
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const x=origin.x+(i+.5)*cell*scale,z=origin.z+(j+.5)*cell*scale,k=4*(j*cols+i)
        if(height(x,z)!==0)continue
        image.data[k]=16;image.data[k+1]=38;image.data[k+2]=78
        image.data[k+3]=Math.round(150*Math.min(1,Math.max(0,shelter(height,x,z,from)-.05)/.5))
      }
      c.putImageData(image,0,0)
      shade={key,canvas}
    }
    if(shade?.key===key)ctx.drawImage(shade.canvas,0,0,cols*cell,rows*cell)
  }
  function draw(){
    if(panel.hidden||!boat)return
    const width=canvas.clientWidth,ht=canvas.clientHeight
    if(width<1||ht<1)return
    const ratio=Math.min(devicePixelRatio,2)
    if(width!==w||ht!==h||canvas.width!==Math.round(width*ratio)){
      w=width;h=ht
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      cache=undefined
    }
    ctx.setTransform(ratio,0,0,ratio,0,0)
    if(race&&framed!==undefined&&!drag&&!pinch&&(framed!==race.player.leg||outOfFrame()))frameRace()
    scale=10*mile/(Math.min(w,h)*2**zoom)
    const description=(barTravel.hidden?chartLabel:pinLabel)+' Escala de '+scale.toFixed(2).replace('.',',')+' metros por píxel.'
    if(canvas.getAttribute('aria-label')!==description)canvas.setAttribute('aria-label',description)
    if(follow && !drag && !dark(boat) && Math.max(Math.abs(X(boat.x)-w/2)/w,Math.abs(Y(boat.z)-h/2)/h)>.18){
      center={x:boat.x,z:boat.z}
      cache=undefined
    }
    origin={x:center.x-w*scale/2,z:center.z-h*scale/2}
    // Drag the existing raster and resample only at the end of a gesture.
    ctx.fillStyle='#52606b';ctx.fillRect(0,0,w,h)
    if(!drag&&mode.value==='aerial'&&photos.length!==photoCount)cache=undefined
    const nextDraft=keelDraft(boat.boat,boat.board)
    if(nextDraft!==draft){draft=nextDraft;cache=undefined}
    const nearSand=level<draft&&(zoom>=2.5&&bankVisible(origin.x,origin.z,origin.x+w*scale,origin.z+h*scale)||scale<=8)
    const notice=(level?'Marea simulada +'+level.toFixed(1).replace('.',',')+' m · Ocre = paso cerrado · ':'')+
      (nearSand?'Rayas claras = poco fondo para tu barco, estimado · ':'')
    if(get('tide').textContent!==notice)get('tide').textContent=notice
    if(!cache){
      cache=terrain(height,mode.value,origin,w,h,scale,photos,level,draft)
      photoCount=photos.length
    }
    const offset=drag?.moved?drag.center:center
    ctx.drawImage(cache,(offset.x-center.x)/scale,(offset.z-center.z)/scale,w,h)

    leeward()
    const step=zoom>3?roundLength(mile*2**(-zoom)):mile*2**(-zoom)
    if(mode.value==='chart'){
      ctx.lineWidth=1;ctx.strokeStyle='#11445833'
      for(let x=Math.ceil(origin.x/step)*step;x<origin.x+w*scale;x+=step)line(X(x),0,X(x),h)
      for(let z=Math.ceil(origin.z/step)*step;z<origin.z+h*scale;z+=step)line(0,Y(z),w,Y(z))
    }
    const bx=X(boat.x),by=Y(boat.z),bar=step/scale
    const blocked:Box[]=[
      {x:bx,y:by,rx:16,ry:16},
      {x:bx+Math.sin(boat.heading*rad)*25,y:by-Math.cos(boat.heading*rad)*25,rx:9,ry:9},
      {x:42,y:42,rx:36,ry:36},{x:w-30,y:30,rx:22,ry:22},
      {x:48+bar/2,y:h-22,rx:bar/2+40,ry:14}
    ]
    if(pin)blocked.push({x:X(pin.x),y:Y(pin.z)-17,rx:17,ry:23})
    // Keep text off the planned route and the active bearing line.
    function reserve(x:number,y:number,a:number,b:number){
      const steps=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/12))
      for(let i=1;i<=steps;i++){
        const u=x+(a-x)*i/steps,v=y+(b-y)*i/steps
        if(u>=-8&&u<=w+8&&v>=-8&&v<=h+8)blocked.push({x:u,y:v,rx:8,ry:8})
      }
    }
    const ref=observed()
    if(ref){
      reserve(bx,by,X(ref.x),Y(ref.z))
      blocked.push({x:X(ref.x),y:Y(ref.z),rx:9,ry:9})
    }
    if(plan.marks.length){
      let x=bx,y=by
      for(const p of plan.marks){
        reserve(x,y,X(p.x),Y(p.z))
        x=X(p.x);y=Y(p.z)
      }
    }
    if(leg!==undefined){
      let x=bx,y=by
      for(const p of passage.slice(leg)){
        reserve(x,y,X(p.x),Y(p.z))
        x=X(p.x);y=Y(p.z)
      }
    }
    if(zoom>=2)for(const marker of markers){
      const x=X(marker.x),y=Y(marker.z)
      if(x<0||y<0||x>w||y>h)continue
      disc(x,y,zoom>3?4:2.5,'#ffca2b')
      ctx.strokeStyle='#433818';ctx.lineWidth=1;ctx.stroke()
      blocked.push({x,y,rx:5,ry:5})
    }
    for(const o of footprints(obstacles)){
      const x=X(o.x),y=Y(o.z),r=o.radius/scale
      const size=Math.max(zoom>2?3:1.6,r)
      if(x<-size||x>w+size||y<-size||y>h+size)continue
      if(zoom>=0)blocked.push({x,y,rx:size,ry:size})
      if(r<3){disc(x,y,size,'#ab3946');continue}
      if(o.polygon){
        ctx.beginPath()
        const v=o.polygon
        for(let i=0;i<v.length;i+=2)ctx.lineTo(X(v[i]),Y(v[i+1]))
        ctx.closePath();ctx.fillStyle='#ad364a72';ctx.fill()
      }else disc(x,y,r,'#ad364a72')
      ctx.strokeStyle='#95213b';ctx.lineWidth=1.5;ctx.stroke()
    }

    drawSites(blocked,bx,by)
    ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
    if(zoom>=0||ref){
      // The new departure is in the water, 320 m west of the islands.
      // Anchor names to the actual land on the detailed chart instead.
      const caption=(p:Point,name:string)=>({x:X(p.x),y:Y(p.z),name,width:ctx.measureText(name).width+12})
      const towns=starts.flatMap((p,i)=>{
        if(zoom<0||far&&zoom<1&&i%2||!far&&zoom<2&&i>=5&&i<=firstStart&&p.name!=='Monteferro'&&p.name!=='Baiona · Monterreal')return []
        const place=chartPlace(p,zoom>=2)
        return place?[caption(place,place.name)]:[]
      })
      if(far)for(const p of far.names??[])if(zoom>=0)towns.push(caption(p,p.name))
      if(galicia&&zoom>=3.5)towns.unshift(caption(span,'Puente · Paso cerrado'))
      if(galicia&&zoom>=2)towns.unshift(caption(sanSimon,'San Simón'),caption(sanAnton,'San Antón'))
      if(ref)towns.unshift({name:ref.name,x:X(ref.x),y:Y(ref.z),width:ctx.measureText(ref.name).width+14})
      for(const {cx,cy,width,name} of placeNames(w,h,towns,blocked)){
        ctx.fillStyle=name===ref?.name?'#714215f5':'#0c3849e6';ctx.fillRect(cx-width/2,cy-9,width,18)
        label(name,cx,cy)
      }
    }
    if(leg!==undefined){
      ctx.beginPath()
      ctx.moveTo(bx,by)
      for(const p of passage.slice(leg))ctx.lineTo(X(p.x),Y(p.z))
      ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.strokeStyle='#1b466c';ctx.stroke();ctx.setLineDash([])
      for(const p of passage.slice(leg)){
        disc(X(p.x),Y(p.z),5,'#fff9df')
        disc(X(p.x),Y(p.z),3.4,'#1b466c')
      }
    }
    ctx.beginPath()
    for(const p of track)ctx.lineTo(X(p.x),Y(p.z))
    ctx.lineTo(bx,by)
    ctx.lineWidth=3;ctx.strokeStyle='#fff9df';ctx.stroke()
    ctx.lineWidth=1.6;ctx.strokeStyle='#00716e';ctx.stroke()
    let info='Toca un sitio o el agua para ir allí'
    if(race){
      const active=race.player.leg
      ctx.save()
      ctx.setLineDash([5,4])
      ctx.lineWidth=2
      ctx.strokeStyle='#124967'
      ctx.beginPath()
      for(const m of course)ctx.lineTo(X(m.x),Y(m.z))
      ctx.stroke()
      ctx.setLineDash([])
      for(let i=0;i<3;i++){
        const a=i===0?pins[0]:markGate(i,4),b=i===0?pins[1]:markGate(i,45)
        ctx.lineWidth=4
        ctx.strokeStyle='#fff9e9'
        line(X(a.x),Y(a.z),X(b.x),Y(b.z))
        ctx.lineWidth=2
        ctx.strokeStyle=(active===i||active===3&&i===0)?'#006e5f':'#9c4c22'
        line(X(a.x),Y(a.z),X(b.x),Y(b.z))
      }
      ctx.font='bold 12px system-ui'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      pins.forEach((p,i)=>{
        const x=X(p.x),y=Y(p.z)
        disc(x,y,i<2?6:10,'#0d263e')
        disc(x,y,i<2?4:8,i<2?'#ff6331':'#ffce55')
        if(i>=2){ctx.fillStyle='#0d263e';ctx.fillText(i===2?'A':'B',x,y)}
      })
      for(const rival of race.rivals){
        const x=X(rival.s.x),y=Y(rival.s.z)
        disc(x,y,12,'#102738');disc(x,y,11,'#ffffffed')
        needle(x,y,rival.s.heading,'#'+rival.color.toString(16).padStart(6,'0'),8.5)
      }
      ctx.restore()
      const flag=signals(race,boat)
      info=flag.title+' · '+flag.hint
    }
    if(ref){
      const x=X(ref.x),y=Y(ref.z),{range,bearing:azimuth}=visualFix(boat,ref)
      ctx.save()
      ctx.lineWidth=3.5;ctx.strokeStyle='#553411'
      ctx.setLineDash([3,5]);line(bx,by,x,y)
      ctx.lineWidth=2;ctx.strokeStyle='#ffcf69';line(bx,by,x,y)
      ctx.setLineDash([]);ctx.translate(x,y);ctx.rotate(Math.PI/4)
      ctx.fillStyle='#fff';ctx.fillRect(-8,-8,16,16)
      ctx.fillStyle='#ffbd35';ctx.fillRect(-6,-6,12,12)
      ctx.lineWidth=2;ctx.strokeStyle='#553411';ctx.strokeRect(-6,-6,12,12)
      ctx.restore()
      info='Vista · '+ref.name+' · '+bearing(azimuth)+' · '+lengthNM(range)
    }
    // One circle for each anchor: with two, the boat keeps to where they overlap.
    for(const anchor of [boat.anchor,boat.anchor?.second]){
      const ring=swinging(boat,anchor)
      if(!ring||!anchor)continue
      const {x,z,drag}=anchor
      ctx.beginPath();ctx.arc(X(x),Y(z),Math.max(5,ring/scale),0,2*Math.PI)
      ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.strokeStyle=drag?'#ff3b2f':'#0d263e';ctx.stroke();ctx.setLineDash([])
      disc(X(x),Y(z),4,drag?'#ff3b2f':'#0d263e')
    }
    if(plan.marks.length){
      const [first]=plan.marks,open=openLegs(),several=plan.marks.length+plan.done>1
      ctx.setLineDash([6,5]);ctx.lineWidth=2;ctx.strokeStyle='#953042'
      line(bx,by,X(first.x),Y(first.z))
      plan.marks.slice(1).forEach((b,i)=>{
        const a=plan.marks[i]
        ctx.lineWidth=open[i]?2:4;ctx.strokeStyle=open[i]?'#953042':'#ff3b2f'
        line(X(a.x),Y(a.z),X(b.x),Y(b.z))
      })
      ctx.setLineDash([])
      ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
      for(const [i,p] of plan.marks.entries()){
        const x=X(p.x),y=Y(p.z),r=several?10:8
        disc(x,y,r,'#fff7da');disc(x,y,r-2,'#ad3443')
        if(several)label(String(i+1+plan.done),x,y+.5)
        else disc(x,y,2,'#fff7da')
      }
      info=several?'Ruta · '+plan.marks.length+(plan.marks.length>1?' puntos · ':' punto · ')+lengthNM(passageLength(boat,plan.marks)):chartMark(first.x-boat.x,first.z-boat.z)
      if(open.includes(false))info='Un tramo cruza tierra o bajos · Añade puntos'
    }
    if(!plan.marks.length&&leg!==undefined)info='Paseo · '+passage[leg].name+' · '+milesLeft(remainingTour(boat,passage,leg))+' hasta '+passage[passage.length-1].card
    target.textContent=message||info
    get('clear').hidden=!plan.marks.length&&!message
    get('clear').textContent=adding&&plan.marks.length>1?'Quitar':'Borrar'
    const add=get('add')
    add.hidden=!plan.marks.length||leg!==undefined||!!race
    add.setAttribute('aria-pressed',String(adding))
    // Camera, bow and north are independent. Keep the chart north up.
    // With the electrics down there is no fix: the chart stops showing the boat.
    if(!dark(boat)){
    ctx.save()
    ctx.translate(bx,by)
    ctx.rotate(look*rad)
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,55,-Math.PI/2-.35,-Math.PI/2+.35);ctx.closePath()
    ctx.fillStyle='#007b7966';ctx.fill()
    ctx.strokeStyle='#00716e';ctx.lineWidth=1.5;ctx.stroke()
    ctx.restore()
    ctx.strokeStyle='#0d263e';ctx.lineWidth=2.5
    line(bx,by,bx+Math.sin(boat.heading*rad)*38,by-Math.cos(boat.heading*rad)*38)
    disc(bx,by,16,'#ffffffed');disc(bx,by,14,'#0d263e')
    needle(bx,by,boat.heading,'white',12)
    }

    ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
    disc(42,42,36,'#0d263ef2')
    ctx.strokeStyle='#cee9fa';ctx.lineWidth=1
    for(let i=0;i<360;i+=15){
      const x=Math.sin(i*rad),y=-Math.cos(i*rad),r=i%45===0?29:32
      line(42+x*r,42+y*r,42+x*34,42+y*34)
    }
    needle(42,42,0,'#ff9475',12)
    label('N',42,20);label('S',42,64);label('O',20,42);label('E',64,42)
    if(wind.wind>0){
      disc(w-30,30,22,'#0d263ee6')
      needle(w-30,30,reciprocal(wind.from),'#ffb139',15)
      disc(w-30+Math.sin(wind.from*rad)*14,30-Math.cos(wind.from*rad)*14,3.5,'#fff6e8')
    }
    ctx.fillStyle='#0d263ee6';ctx.fillRect(8,h-36,bar+80,28)
    ctx.strokeStyle='white';line(16,h-22,16+bar,h-22)
    for(const x of [16,16+bar])line(x,h-26,x,h-18)
    label(zoom>3?Math.round(step)+' m':(step/mile).toString().replace('.',',')+' M',48+bar,h-22)
    if(!barTravel.hidden){
      if(canvas.matches(':focus-visible')){
        // Position selected with the keyboard, distinct from the candidate.
        ctx.save();ctx.translate(w/2,h/2)
        for(const color of ['white','#1a3550']){
          ctx.strokeStyle=color;ctx.lineWidth=color==='white'?4:2
          line(-12,0,-4,0);line(4,0,12,0);line(0,-12,0,-4);line(0,4,0,12)
        }
        ctx.restore()
      }
      if(pin)drawPin(X(pin.x),Y(pin.z),confirm.disabled)
    }
    get('title').textContent=region(boat.x,boat.z)
    get('position').textContent=dark(boat)?'Sin GPS · Sitúate por la costa':north(boat.z).toFixed(4)+'° N · '+Math.abs(east(boat.x)).toFixed(4)+(east(boat.x)<0?'° O':'° E')
    get('bow').textContent='Proa '+bearing(boat.heading)+(dark(boat)?'':' · '+(waterSpeed(boat)/knot).toFixed(1)+' kn'+(boat.speed<-.04?' atrás':''))
    get('view').textContent='Vista '+bearing(look)
    get('wind').textContent=wind.wind>0?'Viento del '+bearing(wind.from)+' · '+wind.wind.toFixed(1)+' kn':'Calma'
  }
  // The listed departures, thinned out so that a finger can tell them apart.
  function drawSites(blocked:Box[],bx:number,by:number){
    sites=[]
    if(race||adding||leg!==undefined)return
    const travelling=!barTravel.hidden,r=travelling?10:7
    for(const [i,p] of starts.entries()){
      const x=X(p.x),y=Y(p.z)
      if(x<r||y<r||x>w-r||y>h-r||Math.hypot(x-bx,y-by)<26||sites.some(o=>Math.hypot(o.x-x,o.y-y)<30))continue
      sites.push({i,x,y})
      disc(x,y,r,'#fff');disc(x,y,r-2,travelling?'#d74b26':'#094657')
      disc(x,y,travelling?3:2,'#fff')
      blocked.push({x,y,rx:r,ry:r})
    }
  }
  function drawPin(x:number,y:number,invalid:boolean){
    const color=invalid?'#a02b3e':'#00695b'
    ctx.save()
    ctx.translate(x,y)
    // Near the top edge turn the pin over so the head stays on the map.
    if(y<42)ctx.scale(1,-1)
    disc(0,0,11,invalid?'#ba374536':'#007e7044')
    disc(0,0,5,'#fff');disc(0,0,3,color)
    ctx.beginPath();ctx.moveTo(0,-2)
    ctx.bezierCurveTo(-3,-8,-14,-15,-14,-24)
    ctx.arc(0,-24,14,Math.PI,Math.PI*2)
    ctx.bezierCurveTo(14,-15,3,-8,0,-2)
    ctx.fillStyle=color;ctx.fill()
    ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke()
    if(invalid){ctx.lineCap='round';ctx.lineWidth=3;line(-5,-24,5,-24)}
    else disc(0,-24,5,'white')
    ctx.restore()
  }
  function recenter(){
    framed=undefined
    follow=true
    if(boat)center={x:boat.x,z:boat.z}
    cache=undefined
    draw()
  }
  // A tap near one of the departures means that one.
  function siteAt(p:Point){
    const x=X(p.x),y=Y(p.z)
    let best:number|undefined,near=22
    for(const o of sites){
      const d=Math.hypot(o.x-x,o.y-y)
      if(d<near){near=d;best=o.i}
    }
    return best
  }
  /** Offers to appear at the only mark, next to following it as a course. */
  function offerJump(){
    const [p]=plan.marks
    const lone=!!travel&&!!boat&&barTravel.hidden&&!race&&!adding&&leg===undefined&&plan.marks.length===1&&!plan.done&&!message
    jump.hidden=!lone
    if(!lone)return
    const site=route.value===''?undefined:starts[+route.value]
    const reason=site?'':departureProblem(p,boat.boat,height,level,obstacles,[],boat.board)||travel!.check?.(p)
    go.disabled=!!reason
    jumpNote.textContent=reason?'Aquí no puedes aparecer · '+reason:(site?.name??'Este punto')+' · a '+travelDistance(boat,p)
  }
  function mark(p:Point,selection=""){
    const near=selection===''&&!adding?siteAt(p):undefined
    if(!barTravel.hidden){
      if(travel&&boat){
        landing=near
        pin=near===undefined?p:{x:starts[near].x,z:starts[near].z}
        follow=false
        validatePin()
        draw()
      }
      return
    }
    if(near!==undefined){p=starts[near];selection=String(near)}
    if(!adding)route.value=""
    const a=height(p.x,p.z)
    if(!Number.isFinite(a))message='Zona sin datos · Elige otro punto'
    else if(a>0&&a<=level)message='Orilla inundada · Paso cerrado'
    else if(a!==0)message='Hay tierra · Marca en el agua'
    else if(shallow(p,keelDraft(boat.boat,boat.board),level))message='Poco fondo · Sin calado para este barco'
    else if(nearSpan(p,6))message='Puente de Toralla · Paso cerrado en el juego'
    else if(occupied(p,obstacles))message='Obstáculo · Elige otro punto'
    else if(adding&&plan.marks.length){
      message=plan.marks.length<maxMarks?'':'La ruta admite '+maxMarks+' puntos'
      if(!message)plan.marks.push(p)
      route.value=''
    }else{message='';plan={marks:[{x:p.x,z:p.z}],done:0};route.value=selection}
    offerJump()
    draw()
  }
  function outOfFrame(){
    const x=Math.abs(X(boat.x)-w/2),y=Math.abs(Y(boat.z)-h/2)
    return x>w/2-24||y>h/2-24
  }
  function frameRace(){
    if(!race)return
    const view=fitView(regattaFocus(race,boat),canvas.clientWidth,canvas.clientHeight,closest())
    framed=race.player.leg
    follow=false
    zoom=view.zoom
    center=view.center
    cache=undefined
  }
  function changeZoom(delta:number){
    framed=undefined
    zoom=Math.min(closest(),Math.max(-3,zoom+delta))
    cache=undefined
    draw()
  }
  function validatePin(){
    if(!travel||!pin||!boat)return false
    if(landing!==undefined){
      confirm.disabled=false
      status.textContent=starts[landing].name+' · a '+travelDistance(boat,pin)
      status.classList.remove('unsafe')
      return true
    }
    const reason=departureProblem(pin,boat.boat,height,level,obstacles,race?.contacts,boat.board)||travel.check?.(pin)
    confirm.disabled=!!reason
    status.textContent=reason||travelDistance(boat,pin)+' · '+north(pin.z).toFixed(5)+'° N · '+(-east(pin.x)).toFixed(5)+'° O'
    status.classList.toggle('unsafe',!!reason)
    return !reason
  }
  function choose(active:boolean){
    pin=undefined
    landing=undefined
    confirm.disabled=true
    status.classList.remove('unsafe')
    status.textContent=active?'Toca un sitio, o cualquier punto del agua':''
    barTravel.hidden=!active
    get('navigate').hidden=active
    pick.setAttribute('aria-pressed',String(active))
    mode.dismiss(false)
    offerJump()
  }
  function openTravel(notice?:string){
    if(!travel)return
    if(panel.hidden)openChart()
    choose(true)
    if(notice)status.textContent=notice
    canvas.focus({preventScroll:true})
    draw()
  }
  function cancelTravel(){
    choose(false)
    pick.focus({preventScroll:true})
    draw()
  }
  function back(){
    if(mode.dismiss())return
    if(!barTravel.hidden)cancelTravel()
    else close()
  }
  function close(){
    choose(false)
    panel.close()
    panel.hidden=true
    framed=undefined
    if(previousZoom!==undefined){zoom=previousZoom;previousZoom=undefined}
    get('tools').hidden=false
    root.classList.remove('expanded')
    toggle.setAttribute('aria-expanded','false')
    drag=pinch=undefined
    touches.clear()
    cache=undefined
    toggle.focus({preventScroll:true})
  }
  function openChart(){
    offerJump()
    panel.hidden=false
    panel.showModal()
    get('tools').hidden=true
    root.classList.add('expanded')
    toggle.setAttribute('aria-expanded','true')
    const ref=observed()
    if(ref&&boat&&canvas.clientWidth&&canvas.clientHeight){
      const frame=sightFrame(boat,ref,canvas.clientWidth,canvas.clientHeight)
      previousZoom=zoom
      zoom=frame.zoom
      center=frame.center
      follow=false
      cache=undefined
      draw()
    }else if(race&&boat&&canvas.clientWidth&&canvas.clientHeight){
      previousZoom=zoom
      frameRace()
      draw()
    }else recenter()
    get('close').focus({preventScroll:true})
  }
  route.onchange=()=>{
    if(route.value.startsWith('zona:')){
      const id=route.value.slice(5) as WorldId
      // The course being followed stays on the list.
      const [p]=plan.marks,i=p?starts.findIndex(o=>o.x===p.x&&o.z===p.z):-1
      route.value=i<0?'':String(i)
      travel!.zones!(id)
      return
    }
    if(route.value!=='')mark(starts[+route.value],route.value)
    else{clearPlan();draw()}
  }
  panel.oncancel=e=>{e.preventDefault();back()}
  pick.onclick=()=>barTravel.hidden?openTravel():cancelTravel()
  get('cancel').onclick=cancelTravel
  confirm.onclick=()=>{
    if(!travel||!pin||barTravel.hidden)return
    // Validate against the live fleet, even if the chart opened in pause.
    if(!validatePin()){draw();return}
    const destination=pin,site=landing
    close()
    if(site===undefined)travel.move(destination)
    else travel.start(site)
  }
  go.onclick=()=>{
    const [destination]=plan.marks,site=route.value
    // Traffic moves on while the chart is open.
    offerJump()
    if(!travel||jump.hidden||go.disabled)return
    close()
    if(site==='')travel.move(destination)
    else travel.start(+site)
  }
  get('close').onclick=close
  get('center').onclick=recenter
  get('minus').onclick=()=>changeZoom(-1)
  get('plus').onclick=()=>changeZoom(1)
  get('clear').onclick=()=>{
    if(adding&&plan.marks.length>1){plan.marks.pop();message=''}
    else clearPlan()
    offerJump()
    draw()
  }
  get('add').onclick=()=>{
    adding=!adding
    message=adding?'Toca el agua para añadir puntos en orden':''
    offerJump()
    draw()
  }
  panel.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='Escape'){
      e.preventDefault()
      if(!e.repeat)back()
      return
    }
    if(e.target!==canvas)return
    if(e.key==='Enter'||e.key===' '){e.preventDefault();mark(center)}
    if(e.key==='+'||e.key==='-'){e.preventDefault();changeZoom(e.key==='+'?1:-1)}
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
      const dz=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
      framed=undefined
      follow=false
      center={x:center.x+dx*(e.shiftKey?1:w*scale*.1),z:center.z+dz*(e.shiftKey?1:h*scale*.1)}
      cache=undefined
      draw()
    }
  }
  canvas.onfocus=canvas.onblur=()=>draw()
  canvas.onpointerdown=e=>{
    if(mode.dismiss(false)){e.preventDefault();return}
    if(e.button!==0||touches.size>=2||touches.has(e.pointerId))return
    touches.set(e.pointerId,contact(e))
    canvas.setPointerCapture(e.pointerId)
    if(touches.size===2){
      pinch={start:fingerPair(),origin,mpp:scale,zoom}
      drag=undefined
      framed=undefined
      follow=false
      cache=undefined
      return
    }
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,center,moved:false}
  }
  canvas.onpointermove=e=>{
    if(!touches.has(e.pointerId))return
    touches.set(e.pointerId,contact(e))
    if(pinch){
      const next=pinchView(pinch.start,fingerPair(),pinch.origin,pinch.mpp,pinch.zoom,w,h,closest())
      // Draw at discrete levels, then refine the final midpoint on release.
      if(next.zoom!==zoom){
        zoom=next.zoom;center=next.center
        cache=undefined
        draw()
      }
      return
    }
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dz=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dz)<6)return
    drag.moved=true
    framed=undefined
    follow=false
    center={x:drag.center.x-dx*scale,z:drag.center.z-dz*scale}
    draw()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(!touches.has(e.pointerId))return
    if(pinch){
      if(e.type==='pointerup'){
        touches.set(e.pointerId,contact(e))
        const next=pinchView(pinch.start,fingerPair(),pinch.origin,pinch.mpp,pinch.zoom,w,h,closest())
        zoom=next.zoom;center=next.center
      }
      // Neither pointer may place a mark when the pinch ends.
      touches.clear()
      pinch=undefined
      cache=undefined
      draw()
      return
    }
    touches.delete(e.pointerId)
    if(drag?.id!==e.pointerId)return
    const moved=drag.moved
    drag=undefined
    if(moved){cache=undefined;draw()}
    else if(e.type==='pointerup'){
      const r=canvas.getBoundingClientRect()
      if(e.clientX>=r.left&&e.clientY>=r.top&&e.clientX<r.right&&e.clientY<r.bottom){
        mark({x:origin.x+(e.clientX-r.left)*scale,z:origin.z+(e.clientY-r.top)*scale})
      }
    }
  }
  window.addEventListener('resize',resize)
  if(footer)new ResizeObserver(resize).observe(footer)
  resize()
  let arrived=-Infinity
  const update=(s:State,c:Input,reset=false,pilot?:{leg:number,tour:Tour},metres=0,sight=s.heading,competition?:Regatta)=>{
    race=competition
    look=sight
    if(level!==metres){
      level=metres
      cache=undefined
    }
    leg=pilot?.leg
    passage=pilot?.tour.legs??[]
    boat=s;wind=c
    if(reset||s.time<lastTime){
      track.length=0
      clearPlan()
      follow=true;center={x:s.x,z:s.z};cache=undefined
    }
    lastTime=s.time
    logFix(track,s)
    const goal=leg===undefined?undefined:passage[leg]
    if(advance(plan,s)){
      route.value=''
      if(!plan.marks.length){clearPlan();arrived=s.time}
    }
    const point=plan.marks[0]
    const title=point?(route.value===''?'':route.selectedOptions[0].text):
      goal?.card??''
    locate(boat,point??goal,track,reset,title,race)
    draw()
  }
  return Object.assign(update,{openTravel,
    /** Direction of the wind that the land shelters from, if it does. */
    blow(from?:number){breeze=from},
    /** Heading and distance of the route being followed, for the helm. */
    passage:(s:State)=>plan.marks.length+plan.done>1?passageWords(plan,s):
      s.time>=arrived&&s.time-arrived<8?{title:'Ruta completada',hint:'Has llegado al último punto'}:undefined,
    marks:()=>plan.marks.length+plan.done>1?plan.marks:undefined,
    follow(value:unknown){plan={marks:readMarks(value),done:0};draw()}
  })
}
