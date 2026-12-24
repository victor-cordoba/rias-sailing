// Diseños propios del spinnaker, dibujados en metros sobre el paño abierto:
// x desde el eje de la vela, y desde el puño de driza hacia abajo.
export const kiteFoot=6.1,kiteTall=9.2
/** Width of the open cloth, v from the foot (0) to the head (1). */
export const girth=(v:number)=>kiteFoot*((1-v**3)**.8*(1+.3*v)+.03)

export type Design='sol'|'gaspar'|'vieira'|'polbo'|'marejada'|'dazzle'
type Brush=CanvasRenderingContext2D
type Point=[number,number]
export const designs:Record<Design,{name:string,draw:(c:Brush)=>void}>={
  sol:{name:'Sol de Cíes',draw:sun},
  gaspar:{name:'Gaspar',draw:dolphin},
  vieira:{name:'Vieira',draw:scallop},
  polbo:{name:'Polbo',draw:octopus},
  marejada:{name:'Marejada',draw:breaker},
  dazzle:{name:'Contrabando',draw:dazzle}
}
export const isDesign=(value:unknown):value is Design=>typeof value==='string'&&Object.hasOwn(designs,value)
/** The sail on the locker. One boat, one spinnaker. */
export const locker:{design:Design}={design:'sol'}

const flood=(c:Brush,colour:string)=>{c.fillStyle=colour;c.fillRect(-5,-1,10,12)}
const disc=(c:Brush,x:number,y:number,r:number,colour:string)=>{c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
/** Below a line of swell. */
function swell(c:Brush,y:number,colour:string,high=.12,phase=0,long=1){
  c.fillStyle=colour
  c.beginPath();c.moveTo(-5,11)
  for(let x=-5;x<=5.01;x+=.1)c.lineTo(x,y+high*Math.sin(x*3.2/long+phase)+high*.45*Math.sin(x*7.1/long+1+phase))
  c.lineTo(5,11);c.fill()
}
/** A closed smooth outline through its points. */
function outline(c:Brush,points:Point[],colour:string){
  const n=points.length,mid=(i:number):Point=>{const a=points[i%n],b=points[(i+1)%n];return [(a[0]+b[0])/2,(a[1]+b[1])/2]}
  c.fillStyle=colour
  c.beginPath();c.moveTo(...mid(0))
  for(let i=1;i<=n;i++)c.quadraticCurveTo(...points[i%n],...mid(i))
  c.fill()
}

function sun(c:Brush){
  flood(c,'#f5e7ca')
  // The petrol head and its ochre edge follow the curve of the cloth.
  for(const [y,colour] of [[3.35,'#e9a23b'],[2.75,'#0f5a6b']] as const){
    c.fillStyle=colour
    c.beginPath();c.moveTo(-5,-1);c.lineTo(5,-1);c.lineTo(5,y-.35);c.quadraticCurveTo(0,y+.55,-5,y-.35);c.fill()
  }
  disc(c,0,6.35,1.62,'#e2552d')
  // Monteagudo, O Faro and San Martiño against the sun.
  c.fillStyle='#0c4554'
  c.beginPath();c.moveTo(-3.6,7.4)
  for(const [x,y] of [[-3.1,7.05],[-2.5,6.8],[-2,6.62],[-1.55,6.85],[-1.1,7.0],[-.7,6.78],[-.25,6.45],[.1,6.6],[.45,6.95],[.85,7.12],[1.2,7.0],[1.75,6.66],[2.2,6.85],[2.8,7.2],[3.6,7.4]])c.lineTo(x,y)
  c.fill()
  swell(c,7.3,'#0f5a6b',.09)
  swell(c,7.95,'#e9a23b',.06,1)
  swell(c,8.12,'#0f5a6b',.06,1)
}

function dolphin(c:Brush){
  flood(c,'#0a2a57')
  // Evening sky in broad steps, darker towards the head.
  ;['#0d3a72','#125a93','#1b84ac','#37b3bd','#8ad9c8'].forEach((colour,i)=>{
    c.fillStyle=colour
    const y=1.9+i*.92
    c.beginPath();c.moveTo(-5,y+.4);c.quadraticCurveTo(0,y-.45,5,y+.4);c.lineTo(5,11);c.lineTo(-5,11);c.fill()
  })
  disc(c,.35,4.55,1.95,'#ffb52e')
  disc(c,.35,4.55,1.62,'#ff6b3d')
  c.save()
  c.translate(.02,4.55);c.scale(1.18,1.18);c.rotate(-.12)
  const back='#0b1f42'
  outline(c,[[-1.55,2.35],[-2.35,2.75],[-2.5,2.45],[-1.8,2.02],[-1.95,1.3],[-1.62,1.2],[-1.3,1.72]],back)
  // Tail stock, back, melon and beak.
  outline(c,[[-1.72,2.1],[-1.72,1.35],[-1.35,.25],[-.6,-.85],[.35,-1.4],[1.2,-1.32],[1.62,-.98],[1.78,-.68],[2.3,-.42],[2.34,-.24],[1.85,-.22],[1.35,-.08],[.75,.0],[.05,.3],[-.65,.95],[-1.2,1.75],[-1.45,2.2]],back)
  outline(c,[[-.75,-.72],[-.95,-1.5],[-1.3,-1.98],[-.72,-1.95],[-.12,-1.5],[.22,-1.2]],back)
  outline(c,[[1.95,-.3],[1.35,-.32],[.85,-.42],[.35,-.28],[-.35,.22],[-.95,1.05],[-1.3,1.72],[-1.12,1.6],[-.62,.92],[.05,.28],[.75,-.02],[1.35,-.1]],'#f4fbf6')
  outline(c,[[.5,-.45],[.8,-.3],[.72,.32],[.42,.98],[.2,.92],[.28,.2]],back)
  disc(c,1.35,-.72,.085,'#f4fbf6');disc(c,1.365,-.72,.045,'#0b1f42')
  c.restore()
  swell(c,7.35,'#f4fbf6',.17,.4,1.5)
  swell(c,7.55,'#1b84ac',.17,.4,1.5)
  swell(c,8.1,'#0d3a72',.13,2,1.4)
  for(const [x,y,r] of [[-2.7,6.75,.13],[-2.35,6.25,.09],[-1.1,6.75,.11],[-.75,6.4,.07],[-2.95,6.2,.06],[-1.4,6.2,.05]])disc(c,x,y,r,'#f4fbf6')
}

function scallop(c:Brush){
  flood(c,'#5b1033')
  // Rays of the evening behind the shell.
  c.fillStyle='#7a1440'
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/16
    c.beginPath();c.moveTo(0,5.4);c.lineTo(9*Math.cos(a),5.4+9*Math.sin(a));c.lineTo(9*Math.cos(b),5.4+9*Math.sin(b));c.fill()
  }
  const x=0,y=8.0,ribs=13,spread=1.96
  const rim=(a:number,r:number)=>r*(1-.17*Math.abs(a/.98)**2.4)
  const fan=(radius:number,colours:string[],lobe:number)=>{
    for(let i=0;i<ribs;i++){
      const a=spread*(i/ribs-.5),b=spread*((i+1)/ribs-.5),m=(a+b)/2,R=rim(m,radius)
      const at=(t:number,r:number):Point=>[x+Math.sin(t)*r,y-Math.cos(t)*r]
      c.fillStyle=colours[i%colours.length]
      c.beginPath();c.moveTo(x,y);c.lineTo(...at(a,rim(a,radius)))
      c.quadraticCurveTo(...at(m,R*(1+lobe)),...at(b,rim(b,radius)))
      c.fill()
    }
  }
  fan(5.15,['#ffb23f','#ff8a3d'],.075)
  fan(4.72,['#ff5a3c','#f7efe0'],.075)
  // Growth rings, each a shade deeper towards the hinge.
  for(const [r,alpha] of [[3.95,.1],[3.05,.14],[2.15,.2],[1.3,.28]]){
    c.globalAlpha=alpha;fan(r,['#5b1033'],.09);c.globalAlpha=1
  }
  outline(c,[[-1.6,7.45],[-1.5,8.4],[0,8.55],[1.5,8.4],[1.6,7.45],[.7,7.75],[0,7.25],[-.7,7.75]],'#ffb23f')
}

function octopus(c:Brush){
  flood(c,'#1b1140')
  for(let i=0;i<5;i++)disc(c,0,3.3,4.6-i*.62,['#211650','#2a1b63','#352178','#43288c','#5531a0'][i])
  const skin='#ff4f6d',dark='#c81f55',pale='#ffd9b8'
  // Each arm leaves the head, sweeps out and ends in a curl.
  const arm=(from:Point,heading:number,length:number,turns:number,wide:number,colour:string,cups:number)=>{
    let [x,y]=from,a=heading
    const steps=90,path:[number,number,number,number][]=[]
    for(let i=0;i<=steps;i++){
      const t=i/steps
      path.push([x,y,wide*(1-t)**.75+.025,a])
      a+=turns*(.15+3.2*t**3)/steps
      x+=Math.cos(a)*length/steps*(1-.35*t);y+=Math.sin(a)*length/steps*(1-.35*t)
    }
    c.fillStyle=colour
    for(const [x,y,r] of path){c.beginPath();c.arc(x,y,r,0,7);c.fill()}
    if(cups)for(let i=6;i<steps-6;i+=4){
      const [x,y,r,a]=path[i],s=Math.sign(cups)
      disc(c,x-Math.sin(a)*s*r*.52,y+Math.cos(a)*s*r*.52,r*.34,pale)
      disc(c,x-Math.sin(a)*s*r*.52,y+Math.cos(a)*s*r*.52,r*.16,dark)
    }
  }
  arm([-.6,4.3],2.6,4.6,5.4,.42,dark,0);arm([.6,4.3],.54,4.6,-5.4,.42,dark,0)
  arm([-.25,4.7],1.72,5.4,4.9,.44,dark,0);arm([.25,4.7],1.42,5.4,-4.9,.44,dark,0)
  arm([-.85,4.2],2.95,5.1,-5.9,.5,skin,-1);arm([.85,4.2],.19,5.1,5.9,.5,skin,1)
  arm([-.6,4.6],2.2,6.4,5.2,.52,skin,1);arm([.6,4.6],.94,6.4,-5.2,.52,skin,-1)
  outline(c,[[0,.75],[1.05,.95],[1.75,1.9],[1.6,3.05],[1.15,3.75],[1.25,4.7],[.5,5.2],[-.5,5.2],[-1.25,4.7],[-1.15,3.75],[-1.6,3.05],[-1.75,1.9],[-1.05,.95]],skin)
  for(const [x,y,r] of [[-.75,1.6,.17],[-.35,1.3,.1],[.55,1.45,.13],[.95,2,.18],[-1.05,2.25,.12],[.35,2.05,.09]])disc(c,x,y,r,dark)
  for(const s of [-1,1]){
    disc(c,.62*s,3.62,.47,pale);disc(c,.62*s,3.62,.36,'#ffd23f')
    c.fillStyle='#1b1140';c.beginPath();c.ellipse(.62*s,3.64,.27,.105,0,0,7);c.fill()
    // Heavy lids: in no hurry at all.
    c.fillStyle=dark;c.beginPath();c.arc(.62*s,3.62,.5,Math.PI*(1.04+.05*s),Math.PI*(1.96+.05*s));c.fill()
  }
}

function breaker(c:Brush){
  flood(c,'#fff1d6')
  // One long curl of stripes. Each runs in along the trough, climbs the
  // back of the wave and rolls over the crest.
  const stripes=['#12355b','#1f7a8c','#2ec4b6','#ffd166','#ff8c42','#ef3e4a'],x=.35,y=3.75,turn=2.1
  c.fillStyle=stripes[0]
  c.beginPath();c.moveTo(x-3.05,y);c.arc(x+turn,y,turn+3.05,Math.PI,Math.PI*.5,true);c.lineTo(5,11);c.lineTo(-5,11);c.lineTo(-5,y+3.4);c.quadraticCurveTo(x-3.05,y+1.8,x-3.05,y);c.fill()
  c.fillRect(-5,8.7,10,3)
  c.lineCap='round';c.lineWidth=.47
  stripes.forEach((colour,i)=>{
    const r=2.85-i*.45
    c.strokeStyle=colour
    c.beginPath();c.moveTo(6,y+turn+r);c.lineTo(x+turn,y+turn+r)
    c.arc(x+turn,y,turn+r,Math.PI*.5,Math.PI);c.arc(x,y,r,Math.PI,Math.PI*(2.05+.06*i));c.stroke()
  })
  for(const [px,py,r] of [[2.95,4.55,.15],[2.55,5,.1],[2.35,4.45,.08],[3,5.2,.08],[1.95,5.05,.12]])disc(c,px,py,r,'#12355b')
}

function dazzle(c:Brush){
  const ink='#11151c',bone='#f4f2ea',lime='#d7ff2f',coral='#ff4a3d'
  flood(c,bone)
  // Blocks of stripes that cut against each other, as on the old convoys.
  const block=(shape:Point[],angle:number,pitch:number,colour:string,ground:string)=>{
    c.save()
    c.beginPath();shape.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.clip()
    flood(c,ground)
    c.translate(0,4.6);c.rotate(angle);c.fillStyle=colour
    for(let y=-9;y<9;y+=pitch)c.fillRect(-9,y,18,pitch*.52)
    c.restore()
  }
  block([[-5,-1],[1.1,-1],[.2,2.9],[-5,4.1]],.62,.62,ink,bone)
  block([[1.1,-1],[5,-1],[5,3.2],[.2,2.9]],-.95,.5,ink,bone)
  block([[-5,4.1],[.2,2.9],[1.2,5.6],[-5,7.3]],-.42,.78,ink,bone)
  block([[.2,2.9],[5,3.2],[5,6.9],[1.2,5.6]],.95,.56,ink,lime)
  block([[-5,7.3],[1.2,5.6],[.4,11],[-5,11]],1.05,.6,ink,coral)
  block([[1.2,5.6],[5,6.9],[5,11],[.4,11]],-.3,.7,ink,bone)
  for(const [shape,colour] of [[[[.2,2.9],[1.2,5.6],[-2.5,6.55]],lime],[[[1.1,-1],[.2,2.9],[2.1,1.6]],coral]] as [Point[],string][]){
    c.fillStyle=colour
    c.beginPath();shape.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.fill()
  }
}

/** Seams of a tri-radial cut: gores from the three corners, staggered
 *  joints across them and level panels in the belly. */
export function seams(c:Brush){
  const corners:[number,number,number,number,number][]=[[0,-.25,Math.PI*.5,.46,3.9],[-3.05,kiteTall,-.78,.72,3.5],[3.05,kiteTall,-Math.PI+.78,.72,3.5]]
  c.beginPath()
  for(const [x,y,middle,half,long] of corners){
    const gores=8
    for(let i=0;i<=gores;i++){
      const a=middle+half*(2*i/gores-1)
      c.moveTo(x+Math.cos(a)*.4,y+Math.sin(a)*.4);c.lineTo(x+Math.cos(a)*long,y+Math.sin(a)*long)
      if(i===gores)continue
      const b=middle+half*(2*(i+1)/gores-1)
      for(let r=1.15+(i%2)*.55;r<long;r+=1.1){c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(b)*r,y+Math.sin(b)*r)}
    }
    c.moveTo(x+Math.cos(middle-half)*long,y+Math.sin(middle-half)*long)
    c.arc(x,y,long,middle-half,middle+half)
  }
  for(let y=4.3;y<7.3;y+=.72){c.moveTo(-3.7,y-.12);c.quadraticCurveTo(0,y+.2,3.7,y-.12)}
  c.stroke()
}
/** Layers of cloth sewn over each corner. */
export function patches(c:Brush){
  for(const [x,y] of [[0,-.1],[-3.05,kiteTall],[3.05,kiteTall]])for(const r of [.8,.55,.32]){
    c.beginPath();c.arc(x,y,r,0,7);c.fill()
  }
}
