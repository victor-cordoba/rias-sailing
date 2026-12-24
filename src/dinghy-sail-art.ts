import horizon from './samil-horizon.json' with {type:'json'}
import {lionRampant} from './heraldic-lion.ts'
import {letters} from './sail-art.ts'

// Velas de color del ILCA, dibujos propios en metros sobre el paño plano:
// x hacia popa desde el gratil, y desde el puño de driza hacia abajo.
export const sailTall=5.1,sailFoot=2.68
/** Cuerda del paño plano, de la driza (0) a la botavara (1). */
export const chord=(t:number)=>sailFoot*t*(1+.215*(1-t))

export type Livery='leon'|'percebe'|'solpor'|'regata'|'galicia'|'clasica'
type Brush=CanvasRenderingContext2D
/** El paño de otro barco, llevado a la altura del ILCA: su cuerda y si es foque. */
export type Cloth={chord:(t:number)=>number,jib:boolean}
const dinghy:Cloth={chord,jib:false}
/** Paño de un corte de `cuts`, en las unidades de dibujo de estas velas. */
export const clothOf=(cut:readonly number[],jib:boolean):Cloth=>{
  const k=sailTall/cut[2],roach=cut[6]??(jib?-.055:.215)
  return {chord:t=>k*cut[3]*t*(1+roach*(1-t)),jib}
}
type Point=[number,number]
export const liveries:Record<Livery,{name:string,draw:(c:Brush,cloth?:Cloth)=>void}>={
  leon:{name:'León',draw:lionSail},
  percebe:{name:'Percebe',draw:barnacleSail},
  solpor:{name:'Solpor',draw:sunsetSail},
  regata:{name:'Regata',draw:racingSail},
  galicia:{name:'Galicia',draw:galicianSail},
  // La blanca de siempre, con ESP y Gaspar, la pinta sail-art.ts.
  clasica:{name:'Clásica',draw:plainSail}
}
export const isLivery=(value:unknown):value is Livery=>typeof value==='string'&&Object.hasOwn(liveries,value)
/** La vela envergada en cada barco y las que tiene en su pañol. Solo la
 *  de regata se adapta a otros paños; las demás son del ILCA. */
export const lockers={
  ilca:{livery:'leon' as Livery,choice:Object.keys(liveries) as Livery[]},
  j80:{livery:'clasica' as Livery,choice:['clasica','regata'] as Livery[]},
  oceanis:{livery:'clasica' as Livery,choice:['clasica','regata'] as Livery[]}
}
export type Rigged=keyof typeof lockers
export const isRigged=(boat:string):boat is Rigged=>Object.hasOwn(lockers,boat)
export const sailLocker=lockers.ilca

const flood=(c:Brush,colour:string)=>{c.fillStyle=colour;c.fillRect(-1,-1,5,8)}
const disc=(c:Brush,x:number,y:number,r:number,colour:string)=>{c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
const shape=(c:Brush,points:Point[],colour:string)=>{
  c.fillStyle=colour
  c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.fill()
}
/** Contorno cerrado y suave que pasa junto a sus puntos. */
function outline(c:Brush,points:Point[],colour:string){
  const n=points.length,mid=(i:number):Point=>{const a=points[i%n],b=points[(i+1)%n];return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
  c.fillStyle=colour
  c.beginPath();c.moveTo(...mid(0))
  for(let i=1;i<=n;i++)c.quadraticCurveTo(...points[i%n],...mid(i))
  c.fill()
}
/** Miembro que se afina: discos a lo largo de una curva por sus puntos. */
function limb(c:Brush,points:Point[],radii:number[],colour:string){
  c.fillStyle=colour
  const n=points.length-1
  for(let s=0;s<n;s++){
    const a=points[Math.max(0,s-1)],b=points[s],d=points[s+1],e=points[Math.min(n,s+2)]
    for(let i=0;i<=30;i++){
      const t=i/30,u=t*t,v=u*t
      const at=(k:0|1)=>.5*(2*b[k]+(d[k]-a[k])*t+(2*a[k]-5*b[k]+4*d[k]-e[k])*u+(3*b[k]-a[k]-3*d[k]+e[k])*v)
      c.beginPath();c.arc(at(0),at(1),radii[s]+(radii[s+1]-radii[s])*t,0,7);c.fill()
    }
  }
}
/** Franja bajo una curva tendida de gratil a baluma. */
function below(c:Brush,luff:number,leech:number,sag:number,colour:string){
  c.fillStyle=colour
  c.beginPath();c.moveTo(-1,luff);c.quadraticCurveTo(1.3,(luff+leech)/2+sag,4,leech);c.lineTo(4,8);c.lineTo(-1,8);c.fill()
}
/** La funda del palo, de otro paño. */
const sleeve=(c:Brush,colour:string)=>{c.fillStyle=colour;c.fillRect(-1,-1,1.105,8)}

function plainSail(c:Brush){
  flood(c,'#f3f2ec')
  disc(c,.78,3.3,.3,'#cd5639')
  outline(c,[[.35,3.42],[.8,3.12],[1.45,3.2],[1.9,3.52],[1.4,3.42],[.8,3.5]],'#15384d')
}

// La bandera de los tercios arriba, con el aspa roja de Borgoña, y debajo
// el paño rojo con el león blanco, rampante y coronado de oro.
function lionSail(c:Brush){
  const bone='#f1e9d6',red='#b3151d',gold='#e0a526'
  // Arriba, la bandera: el aspa roja sobre blanco. Debajo, todo el paño rojo.
  flood(c,bone)
  below(c,2.8,2.92,.1,gold)
  below(c,2.87,2.99,.1,red)
  // Dos troncos cruzados; los nudos miran hacia cada punta.
  c.save()
  c.translate(.62,2.2)
  for(const turn of [Math.PI/4,-Math.PI/4]){
    c.save();c.rotate(turn)
    c.fillStyle=red;c.fillRect(-.62,-.05,1.24,.1)
    for(const [x,side] of [[.1,1],[.3,-1],[-.1,-1],[-.3,1],[.44,1],[-.44,-1]])for(const d of [Math.sign(x)])
      shape(c,[[x,side*.045],[x+d*.085,side*.125],[x+d*.16,side*.1],[x+d*.12,side*.045]],red)
    c.restore()
  }
  c.restore()
  // El león, blanco y coronado de oro.
  c.save()
  c.translate(.27,3.22);c.scale(.0079,.0079)
  c.fillStyle=bone;c.fill(new Path2D(lionRampant),'evenodd')
  c.translate(112,6);c.rotate(-.2)
  shape(c,[[-15,0],[-18,-17],[-8,-8],[0,-21],[8,-8],[18,-17],[15,0]],gold)
  for(const x of [-18,0,18])disc(c,x,x?-18:-22,2.8,gold)
  c.restore()
  below(c,4.9,4.96,.06,gold)
  sleeve(c,red)
}

// Un percebe solo, gordo, agarrado a su piedra bajo la rompiente.
function barnacleSail(c:Brush){
  const bone='#ece4d0',deep='#0d4553',teal='#1f7f8c',ink='#1d1a19',red='#d2432b',chalk='#f3eee0',shade='#b7ad98'
  flood(c,deep)
  const wave=(y:number,colour:string)=>{
    c.fillStyle=colour
    c.beginPath();c.moveTo(-1,y)
    for(let x=-1;x<=4.01;x+=.05)c.lineTo(x,y+.13*Math.sin(x*3.4+.6)+.05*Math.sin(x*8.3+2)-.09*x)
    c.lineTo(4,8);c.lineTo(-1,8);c.fill()
  }
  wave(1.75,bone);wave(1.92,teal);wave(2.05,bone)
  for(const [x,y,r] of [[.3,1.5,.045],[.5,1.34,.03],[.72,1.5,.035]])disc(c,x,y,r,bone)
  shape(c,[[.2,5.2],[.34,4.8],[.54,4.7],[.66,4.5],[1.46,4.46],[1.66,4.62],[1.92,4.74],[2.14,5.2]],ink)
  c.save()
  c.translate(1.02,4.5);c.rotate(.16)
  // Pedúnculo de cuero, ancho, cubierto de escamas menudas.
  limb(c,[[.02,.1],[.04,-.25],[-.02,-.5],[0,-.74]],[.4,.33,.29,.31],ink)
  c.fillStyle='#57493f'
  for(let row=0;row<15;row++){
    const d=row*.052-.04,t=Math.max(0,d)/.74,mid=.04*Math.sin(t*3)-.02*t,wide=.34-.07*Math.sin(t*2.6)
    for(let i=-5;i<=5;i++){
      const x=mid+(i+(row%2)*.5)*wide/5.4
      if(Math.abs(x-mid)>wide-.035)continue
      const lift=.02*((x-mid)/wide)**2*4
      c.beginPath();c.ellipse(x,-d+lift,.019,.0095,0,0,7);c.fill()
    }
  }
  // La uña: cinco placas de cal, la quilla detrás y el labio rojo.
  c.translate(0,-.7);c.scale(1.36,1.36)
  outline(c,[[-.36,.1],[-.5,-.16],[-.44,-.5],[-.2,-.84],[.06,-1.06],[.24,-.84],[.42,-.46],[.46,-.14],[.34,.1],[0,.15]],ink)
  shape(c,[[-.03,-.06],[-.02,-.66],[.065,-.68],[.075,-.06]],red)
  outline(c,[[-.36,-.06],[-.45,-.25],[-.37,-.52],[-.12,-.66],[-.045,-.34],[-.05,-.07]],chalk)
  outline(c,[[-.33,-.58],[-.14,-.84],[.05,-.99],[.1,-.76],[-.02,-.7]],chalk)
  outline(c,[[.1,-.07],[.095,-.36],[.125,-.64],[.2,-.76],[.38,-.44],[.41,-.15],[.33,-.06]],chalk)
  for(const [x,w] of [[-.31,.07],[-.17,.075],[-.03,.07],[.1,.07],[.23,.075]])shape(c,[[x-w,.075],[x,-.04],[x+w,.075],[x,.11]],chalk)
  // Líneas de crecimiento en cada placa.
  c.strokeStyle=shade;c.lineWidth=.012;c.lineCap='round'
  for(const [a,b,e,f,g,h] of [[-.36,-.2,-.2,-.31,-.07,-.22],[-.34,-.36,-.2,-.47,-.07,-.39],[-.24,-.66,-.1,-.75,.02,-.76],[.13,-.24,.25,-.31,.37,-.24],[.13,-.42,.23,-.51,.33,-.44]]){
    c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(e,f,g,h);c.stroke()
  }
  c.restore()
  wave(4.92,teal);wave(5.02,deep)
  sleeve(c,'#0a2f3a')
}

// Vela de regata al estilo de los equipos españoles: membrana negra de
// carbono, rojo y gualda en barrido y las letras del país en las dos caras.
function racingSail(c:Brush,cloth=dinghy){
  const carbon='#191b1f',red='#b3151d',gold='#f2b705',white='#f4f2ea'
  flood(c,carbon)
  // Hilos de carga de la membrana, de los puños hacia el paño.
  c.strokeStyle='#33373d';c.lineWidth=.008
  for(const [x,y] of [[cloth.chord(1),sailTall],[0,sailTall],[0,0]])for(let i=0;i<26;i++){
    const a=Math.PI*(1+i/50)+(x?0:y?Math.PI/2:-Math.PI/2+.2)
    c.beginPath();c.moveTo(x,y);c.lineTo(x+7*Math.cos(a),y+7*Math.sin(a));c.stroke()
  }
  const sweep=(luff:number,leech:number,colour:string)=>{
    c.fillStyle=colour
    c.beginPath();c.moveTo(-1,luff+.5);c.bezierCurveTo(.6,luff+.1,1.6,leech+.9,4,leech-.9);c.lineTo(4,8);c.lineTo(-1,8);c.fill()
  }
  sweep(3.86,3.5,white);sweep(3.93,3.57,red);sweep(4.2,3.84,gold);sweep(4.46,4.1,red)
  c.fillStyle=red;c.fillRect(-1,-1,5,1.75)
  c.fillStyle=gold;c.fillRect(-1,.75,5,.06)
  // ESP a estribor, más alto, y a babor.
  if(!cloth.jib)for(const [y,mirror] of [[1.72,true],[2.2,false]] as const){
    const x=.105+(cloth.chord(y/sailTall)-.105)/2,unit=Math.min(.0028,cloth.chord(1.72/sailTall)/330)
    letters((colour,...segments)=>{
      c.beginPath()
      let start=true
      for(const p of segments){
        const q=p.map((v,i)=>i%2?y+v*unit:x+(mirror?-v:v)*unit)
        if(!p.length){c.closePath();start=true}
        else if(start){c.moveTo(q[0],q[1]);start=false}
        else if(p.length===2)c.lineTo(q[0],q[1])
        else c.bezierCurveTo(q[0],q[1],q[2],q[3],q[4],q[5])
      }
      c.closePath();c.fillStyle=colour&&white;c.fill('evenodd')
    })
  }
  if(cloth===dinghy)sleeve(c,red)
}

// La bandera de Galicia: paño blanco y la banda azul que baja del gratil
// a la baluma. En el blanco, una cruz de Santiago pequeña.
function galicianSail(c:Brush){
  const white='#f4f2ea',blue='#1a8fd0',red='#b3151d'
  flood(c,white)
  shape(c,[[-1,.42],[4,5.92],[4,6.72],[-1,1.22]],blue)
  c.save()
  c.translate(.6,3.52);c.scale(.0078,.0078)
  c.fillStyle=red
  for(const side of [1,-1]){
    c.save();c.scale(side,1)
    c.beginPath();c.moveTo(0,0)
    // Pomo en corazón, brazo en flor de lis y hoja de espada.
    c.bezierCurveTo(3,6,12.5,6,12.5,12.5);c.bezierCurveTo(12.5,18,7,19.5,5,16.5)
    c.lineTo(5,29.5);c.lineTo(24,29.5)
    c.bezierCurveTo(24,25,27,20,31,20);c.bezierCurveTo(34.5,20,35.5,23.5,33,25);c.bezierCurveTo(31,26,30,27.5,30,29.5)
    c.lineTo(32,29.5);c.bezierCurveTo(35,30,38,32,39.5,34);c.bezierCurveTo(38,36,35,38,32,38.5);c.lineTo(30,38.5)
    c.bezierCurveTo(30,40.5,31,42,33,43);c.bezierCurveTo(35.5,44.5,34.5,48,31,48);c.bezierCurveTo(27,48,24,43,24,38.5)
    c.lineTo(5.5,38.5);c.bezierCurveTo(7,58,7,78,0,100);c.lineTo(-.5,100);c.lineTo(-.5,0)
    c.fill()
    c.restore()
  }
  c.restore()
  sleeve(c,blue)
}

// El sol se pone tras las Cíes vistas desde Samil, por el Freu da Porta.
function sunsetSail(c:Brush){
  const night='#12384a',petrol='#0f5a6b',teal='#2b8f95',cream='#f1dcae',ochre='#e9a23b',coral='#df5230',navy='#0b3040'
  flood(c,night)
  for(const [y,colour] of [[1.05,petrol],[1.8,teal],[2.42,cream],[2.9,ochre]] as const)below(c,y-.1,y+.28,-.3,colour)
  const sea=3.62,x0=.11,unit=.0058,sun=x0+115*unit
  disc(c,sun,sea,.47,coral)
  flood2(c,sea,petrol)
  c.fillStyle=navy
  for(const bank of horizon){
    c.beginPath();c.moveTo(x0+bank[0][0]*unit,sea+.02)
    for(const [x,y] of bank)c.lineTo(x0+x*unit,sea-y*unit*1.9)
    c.lineTo(x0+bank[bank.length-1][0]*unit,sea+.02);c.fill()
  }
  // El reflejo, partido en ondas tranquilas.
  const ripple=(x:number,y:number,half:number,thick:number,colour:string)=>{
    c.fillStyle=colour
    c.beginPath();c.moveTo(x-half,y);c.quadraticCurveTo(x,y-thick,x+half,y);c.quadraticCurveTo(x,y+thick,x-half,y);c.fill()
  }
  below(c,4.5,4.62,.12,night)
  for(const [x,y,half,thick,colour] of [
    [sun,3.72,.4,.05,coral],[sun+.02,3.87,.33,.05,ochre],[sun-.03,4.03,.27,.05,coral],[sun+.03,4.19,.21,.045,ochre],
    [sun,4.35,.16,.04,coral],[sun+.02,4.56,.12,.035,ochre],
    [1.72,3.75,.34,.035,teal],[.2,3.83,.22,.03,teal],[1.6,3.98,.4,.04,teal],[.32,4.13,.2,.03,teal],
    [1.9,4.22,.36,.04,teal],[1.45,4.4,.3,.035,teal],[.42,4.42,.24,.03,teal],[2.0,4.72,.4,.04,petrol],[.9,4.82,.42,.04,petrol]
  ] as const)ripple(x,y,half,thick,colour)
  sleeve(c,navy)
}
const flood2=(c:Brush,y:number,colour:string)=>{c.fillStyle=colour;c.fillRect(-1,y,5,8)}

/** Contorno del paño plano, para recortar las fichas del pañol. */
export function sailOutline(c:Brush,cloth=dinghy){
  c.beginPath();c.moveTo(0,0)
  for(let i=0;i<=40;i++)c.lineTo(cloth.chord(i/40),sailTall*i/40)
  c.lineTo(0,sailTall);c.closePath()
}

/** Tiñe el paño en el rectángulo de la textura, donde cada fila ocupa
 *  todo el ancho: deshace el estrechamiento de la vela hacia la driza. */
export function dyeSail(c:Brush,livery:Livery,cloth=dinghy){
  const {width:W,height:H}=c.canvas,scale=H/sailTall
  let wide=0
  for(let t=.05;t<=1;t+=.05)wide=Math.max(wide,cloth.chord(t))
  const flat=document.createElement('canvas')
  flat.width=Math.ceil((wide+.1)*scale);flat.height=H
  const f=flat.getContext('2d')!
  f.scale(scale,scale)
  liveries[livery].draw(f,cloth)
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.globalCompositeOperation='multiply'
  for(let row=0;row<H;row++)c.drawImage(flat,0,row,Math.max(1,cloth.chord((row+.5)/H)*scale),1,0,row,W,1)
  c.restore()
}
