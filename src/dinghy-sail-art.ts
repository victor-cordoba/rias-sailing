import horizon from './samil-horizon.json' with {type:'json'}

// Velas de color del ILCA, dibujos propios en metros sobre el paño plano:
// x hacia popa desde el gratil, y desde el puño de driza hacia abajo.
export const sailTall=5.1,sailFoot=2.68
/** Cuerda del paño plano, de la driza (0) a la botavara (1). */
export const chord=(t:number)=>sailFoot*t*(1+.215*(1-t))

export type Livery='leon'|'percebe'|'solpor'|'clasica'
type Brush=CanvasRenderingContext2D
type Point=[number,number]
export const liveries:Record<Livery,{name:string,draw:(c:Brush)=>void}>={
  leon:{name:'León',draw:lionSail},
  percebe:{name:'Percebe',draw:barnacleSail},
  solpor:{name:'Solpor',draw:sunsetSail},
  // La blanca de siempre, con ESP y Gaspar, la pinta sail-art.ts.
  clasica:{name:'Clásica',draw:plainSail}
}
export const isLivery=(value:unknown):value is Livery=>typeof value==='string'&&Object.hasOwn(liveries,value)
/** La vela envergada. Un barco, una vela. */
export const sailLocker:{livery:Livery}={livery:'leon'}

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

// León rampante y coronado, de púrpura, sobre el paño crudo. Arriba, el
// carmesí con el aspa de Borgoña; el oro cose los dos paños.
function lionSail(c:Brush){
  const bone='#efe5cf',crimson='#a81f2a',gold='#dba02a',ink='#251530'
  flood(c,crimson)
  below(c,2.02,2.52,.34,gold)
  below(c,2.13,2.63,.34,bone)
  below(c,4.7,4.82,.1,gold)
  below(c,4.79,4.91,.1,crimson)
  // Aspa de troncos con sus nudos, cada uno cortado al sesgo.
  c.save()
  c.translate(.5,1.5)
  for(const turn of [.6,-.6]){
    c.save();c.rotate(turn)
    shape(c,[[-.036,-.43],[.036,-.39],[.036,.43],[-.036,.39]],bone)
    for(const y of [-.27,.11])for(const s of [-1,1])
      shape(c,[[s*.03,y*s],[s*.082,y*s-.05],[s*.082,y*s-.008],[s*.03,y*s+.05]],bone)
    c.restore()
  }
  c.restore()
  c.save()
  c.translate(1.02,3.68);c.scale(.007,.007)
  lion(c,ink,gold,crimson,bone)
  c.restore()
  sleeve(c,ink)
}

/** Mira a proa. Unas 200 unidades de ancho y 250 de alto. */
function lion(c:Brush,ink:string,gold:string,red:string,ground:string){
  const paw=(x:number,y:number,turn:number)=>{
    c.save();c.translate(x,y);c.rotate(turn)
    for(const a of [-.62,0,.62]){
      const tx=-11*Math.cos(a),ty=11*Math.sin(a)
      shape(c,[[tx-2,ty-3.4],[tx-12,ty+2.5*Math.sign(a)+1],[tx-2,ty+3.4]],red)
      disc(c,tx+2,ty,5.4,ink)
    }
    disc(c,0,0,9.5,ink)
    c.restore()
  }
  // Cola en ese, con su borla.
  limb(c,[[44,26],[72,36],[90,14],[82,-20],[66,-46],[70,-74]],[9,8,7,6,5.2,4.6],ink)
  outline(c,[[68,-68],[54,-82],[60,-108],[74,-94],[87,-113],[93,-88],[83,-70]],ink)
  // Patas: una plantada y otra que avanza.
  limb(c,[[36,44],[58,76],[41,98],[30,114]],[22,14,9.5,8.5],ink)
  paw(22,118,.12)
  limb(c,[[14,48],[-24,54],[-24,86],[-42,104]],[21,14,9.5,8.5],ink)
  paw(-50,109,.3)
  // Pecho ancho y talle fino.
  outline(c,[[-42,-36],[-18,-66],[22,-44],[50,-2],[58,36],[40,66],[12,58],[-2,22],[-14,2],[-38,-6]],ink)
  // Garras al frente.
  limb(c,[[-24,-46],[-58,-40],[-88,-58]],[15,10.5,8.5],ink)
  paw(-96,-63,.5)
  limb(c,[[-22,-12],[-58,-4],[-88,-16]],[14,10.5,8.5],ink)
  paw(-97,-19,.3)
  // Melena en mechones que caen hacia el lomo.
  for(const [x,y,turn,long] of [[-10,-104,-1.25,30],[4,-92,-.85,36],[12,-74,-.45,38],[12,-54,-.1,36],[4,-36,.3,32],[-12,-24,.7,28],[-30,-20,1.1,22]]){
    c.save();c.translate(x,y);c.rotate(turn)
    outline(c,[[-16,-13],[6,-15],[long,2],[10,7],[-16,13]],ink)
    c.restore()
  }
  disc(c,-24,-66,33,ink)
  // Cabeza de perfil, con la boca abierta.
  shape(c,[[-50,-104],[-66,-98],[-82,-88],[-93,-80],[-90,-71],[-64,-69],[-83,-55],[-73,-47],[-50,-50],[-30,-58],[-20,-92],[-33,-116],[-44,-103]],ink)
  outline(c,[[-64,-68],[-78,-66],[-92,-58],[-97,-63],[-88,-69],[-76,-72]],red)
  shape(c,[[-73,-92],[-61,-91],[-66,-85]],ground)
  for(const [x,y,turn] of [[-30,-84,-.5],[-22,-62,-.05],[-30,-40,.5]]){
    c.save();c.translate(x,y);c.rotate(turn)
    outline(c,[[-9,-2],[0,-3.4],[13,0],[0,2.2]],ground)
    c.restore()
  }
  // Corona de tres puntas.
  c.save()
  c.translate(-36,-107);c.rotate(-.34);c.scale(.9,.9)
  shape(c,[[-17,0],[-20,-19],[-9,-9],[0,-24],[9,-9],[20,-19],[17,0]],gold)
  for(const x of [-20,0,20])disc(c,x,x?-20:-25,3.3,gold)
  c.fillStyle=red;c.fillRect(-17,-3.2,34,3.2)
  c.restore()
}

// Percebes en su piedra, bajo un mar de fondo que rompe.
function barnacleSail(c:Brush){
  const bone='#ece4d0',deep='#0d4553',teal='#1f7f8c',ink='#1b1a1b',red='#d2432b'
  flood(c,deep)
  const wave=(y:number,colour:string)=>{
    c.fillStyle=colour
    c.beginPath();c.moveTo(-1,y)
    for(let x=-1;x<=4.01;x+=.05)c.lineTo(x,y+.13*Math.sin(x*3.4+.6)+.05*Math.sin(x*8.3+2)-.09*x)
    c.lineTo(4,8);c.lineTo(-1,8);c.fill()
  }
  wave(2.3,bone);wave(2.47,teal);wave(2.6,bone)
  for(const [x,y,r] of [[.3,2.02,.05],[.52,1.84,.035],[1.0,1.98,.045],[1.22,1.76,.03],[.75,1.62,.025]])disc(c,x,y,r,bone)
  // La piedra, con la mar lamiéndola.
  shape(c,[[.2,5.2],[.34,4.86],[.56,4.74],[.78,4.6],[.98,4.48],[1.3,4.44],[1.5,4.56],[1.72,4.66],[1.92,4.82],[2.12,5.2]],ink)
  const barnacle=(x:number,y:number,turn:number,long:number,size:number)=>{
    c.save();c.translate(x,y);c.rotate(turn);c.scale(size,size)
    // Pedúnculo de cuero, con sus arrugas.
    limb(c,[[0,.05],[.02,-long*.4],[-.015,-long*.75],[0,-long]],[.1,.088,.08,.085],ink)
    c.strokeStyle='#494039';c.lineWidth=.011;c.lineCap='round'
    for(let d=.06;d<long-.04;d+=.052){
      const bend=.02*Math.sin(d/long*4.2)
      c.beginPath();c.moveTo(-.058+bend,-d);c.quadraticCurveTo(bend,-d-.026,.058+bend,-d);c.stroke()
    }
    // La uña: placas de cal y el labio rojo entre ellas.
    c.translate(0,-long+.02)
    outline(c,[[-.115,.03],[-.14,-.13],[-.06,-.3],[-.005,-.39],[.07,-.27],[.13,-.12],[.105,.03],[0,.06]],ink)
    shape(c,[[-.012,-.02],[-.02,-.31],[.004,-.31],[.016,-.02]],red)
    outline(c,[[-.1,-.03],[-.118,-.13],[-.062,-.26],[-.036,-.3],[-.03,-.16],[-.03,-.04]],bone)
    outline(c,[[.035,-.04],[.03,-.16],[.022,-.29],[.06,-.24],[.108,-.12],[.092,-.03]],bone)
    outline(c,[[-.098,.022],[-.07,-.012],[-.034,.03],[-.066,.045]],bone)
    outline(c,[[.03,.03],[.062,-.012],[.09,.022],[.06,.045]],bone)
    c.restore()
  }
  barnacle(.7,4.78,-.6,.72,1.02)
  barnacle(1.6,4.78,.55,.68,1.0)
  barnacle(.9,4.62,-.3,.98,1.18)
  barnacle(1.4,4.62,.28,.94,1.14)
  barnacle(1.16,4.56,-.02,1.1,1.36)
  wave(4.9,teal);wave(5.0,deep)
  sleeve(c,'#0a2f3a')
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
export function sailOutline(c:Brush){
  c.beginPath();c.moveTo(0,0)
  for(let i=0;i<=40;i++)c.lineTo(chord(i/40),sailTall*i/40)
  c.lineTo(0,sailTall);c.closePath()
}

/** Tiñe el paño en el rectángulo de la textura, donde cada fila ocupa
 *  todo el ancho: deshace el estrechamiento de la vela hacia la driza. */
export function dyeSail(c:Brush,livery:Livery){
  const {width:W,height:H}=c.canvas,scale=H/sailTall
  const flat=document.createElement('canvas')
  flat.width=Math.ceil(2.9*scale);flat.height=H
  const f=flat.getContext('2d')!
  f.scale(scale,scale)
  liveries[livery].draw(f)
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.globalCompositeOperation='multiply'
  for(let row=0;row<H;row++)c.drawImage(flat,0,row,Math.max(1,chord((row+.5)/H)*scale),1,0,row,W,1)
  c.restore()
}
