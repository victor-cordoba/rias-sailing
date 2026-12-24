import {disc,flood,outline,polygon,spiral,type Brush,type Point} from './kite-brush.ts'

const both=(c:Brush,draw:(c:Brush)=>void)=>{
  for(const s of [-1,1]){c.save();c.scale(s,1);draw(c);c.restore()}
}

// Berobreo had his sanctuary on Monte Facho, above Donón, at the mouth of
// this very ría. Only his name is left on the stones: this face is invented.
export function horned(c:Brush){
  const night='#0b2622',moss='#14463c',gold='#f0b03f',bronze='#b8651f',bone='#f6e7c1',ember='#ff5a2e'
  flood(c,night)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=a+Math.PI/24
    polygon(c,[[0,4.4],[9*Math.cos(a),4.4+9*Math.sin(a)],[9*Math.cos(b),4.4+9*Math.sin(b)]],moss)
  }
  disc(c,0,4.35,2.62,ember);disc(c,0,4.35,2.4,night);disc(c,0,4.35,2.28,'#1d6a57')
  // Antlers: a long beam and five tines, thick at the root.
  const beam=(p:Point,q:Point,r:Point,wide:number,colour:string,grow:number)=>{
    c.fillStyle=colour
    for(let i=0;i<=130;i++){
      const t=i/130,x=(1-t)**2*p[0]+2*t*(1-t)*q[0]+t*t*r[0],y=(1-t)**2*p[1]+2*t*(1-t)*q[1]+t*t*r[1]
      c.beginPath();c.arc(x,y,wide*(1-t*.86)+grow,0,7);c.fill()
    }
  }
  both(c,c=>{
    for(const [colour,grow] of [[night,.09],[gold,0]] as const){
      beam([.5,3.5],[2.5,3.1],[1.2,.95],.25,colour,grow)
      beam([1.2,3.12],[2.25,3.45],[2.62,2.62],.17,colour,grow)
      beam([1.62,2.72],[2.35,2.6],[2.25,1.75],.15,colour,grow)
      beam([1.63,2.2],[1.05,2.1],[.72,1.45],.14,colour,grow)
      beam([1.2,3.15],[.85,2.75],[.42,2.35],.13,colour,grow)
    }
  })
  // The head, long as the carved ones, with a mane that ends in spirals.
  both(c,c=>{
    outline(c,[[.2,3.3],[1.25,3.35],[1.75,4.4],[1.9,5.6],[1.75,6.9],[1.0,7.7],[.0,8.1],[-.2,6]],night)
    outline(c,[[.1,3.45],[1.12,3.45],[1.55,4.4],[1.66,5.5],[1.5,6.6],[.8,7.4],[0,7.8],[-.2,6]],bronze)
    for(const [x,y,r,a] of [[1.13,5.75,.4,2.6],[.98,6.55,.38,2.9],[.42,7.12,.36,3.4]])spiral(c,x,y,r,1.6,a,gold,.12)
  })
  outline(c,[[0,3.3],[.95,3.5],[1.12,4.5],[.88,5.6],[.45,6.35],[0,6.55],[-.45,6.35],[-.88,5.6],[-1.12,4.5],[-.95,3.5]],bone)
  both(c,c=>{
    // Brow and nose in one stroke, almond eyes, a moustache that curls.
    c.strokeStyle=night;c.lineWidth=.15;c.lineCap='round'
    c.beginPath();c.moveTo(.98,4.42);c.quadraticCurveTo(.5,4.02,.17,4.5);c.lineTo(.2,5.2);c.quadraticCurveTo(.25,5.42,0,5.42);c.stroke()
    outline(c,[[.24,4.75],[.52,4.5],[.88,4.68],[.6,4.96]],night)
    disc(c,.55,4.72,.12,ember)
    outline(c,[[0,5.52],[.5,5.5],[.92,5.85],[1.12,5.62],[1.05,6.05],[.65,6.12],[0,5.8]],bronze)
  })
  c.strokeStyle=night;c.lineWidth=.08;c.beginPath();c.moveTo(-.25,6);c.quadraticCurveTo(0,6.1,.25,6);c.stroke()
  for(let i=0;i<3;i++){
    const a=-Math.PI/2+i*2*Math.PI/3
    spiral(c,Math.cos(a)*.2,3.82+Math.sin(a)*.2,.21,1.35,a+2.4,ember,.075)
  }
  // An open torque with round terminals closes the foot.
  c.lineCap='butt'
  for(const [colour,wide] of [[night,.66],[gold,.46]] as const){
    c.strokeStyle=colour;c.lineWidth=wide
    c.beginPath();c.arc(0,6.15,2.42,.1*Math.PI,.42*Math.PI);c.stroke()
    c.beginPath();c.arc(0,6.15,2.42,.58*Math.PI,.9*Math.PI);c.stroke()
  }
  c.strokeStyle=bronze;c.lineWidth=.06
  for(let i=1;i<26;i++){
    const t=.1+.8*i/26
    if(t>.41&&t<.59)continue
    const a=t*Math.PI
    c.beginPath();c.moveTo(Math.cos(a-.04)*2.2,6.15+Math.sin(a-.04)*2.2);c.lineTo(Math.cos(a+.04)*2.64,6.15+Math.sin(a+.04)*2.64);c.stroke()
  }
  both(c,c=>{disc(c,.6,8.5,.44,night);disc(c,.6,8.5,.34,gold);disc(c,.6,8.5,.15,ember)})
}

/** Old flax: narrow cloths side by side, each with its own tan. */
function flax(c:Brush,tones:string[]){
  for(let i=0;i<14;i++){c.fillStyle=tones[(i*5+2)%tones.length];c.fillRect(-4.2+i*.6,-1,.61,12)}
  c.fillStyle='#7b522218'
  for(let i=0;i<14;i++)c.fillRect(-4.22+i*.6,-1,.05,12)
}

// The red sword of Santiago: a leaf for a pommel, lilies on the arms.
export function santiago(c:Brush){
  flax(c,['#f3e4c3','#efdeb9','#f6e9cd','#ecd9b0'])
  const cross=(colour:string,grow:number)=>{
    c.fillStyle=c.strokeStyle=colour;c.lineWidth=grow*2;c.lineJoin='round'
    const ink=()=>{c.fill();if(grow)c.stroke()}
    // Blade.
    c.beginPath();c.moveTo(-.36,3.4);c.lineTo(.36,3.4)
    c.bezierCurveTo(.4,5,.78,5.7,.62,6.6);c.bezierCurveTo(.5,7.5,.2,8.1,0,8.75)
    c.bezierCurveTo(-.2,8.1,-.5,7.5,-.62,6.6);c.bezierCurveTo(-.78,5.7,-.4,5,-.36,3.4);c.closePath();ink()
    // Guard.
    c.beginPath();c.moveTo(-1.45,3.56);c.quadraticCurveTo(0,3.3,1.45,3.56);c.lineTo(1.45,4.14);c.quadraticCurveTo(0,4.4,-1.45,4.14);c.closePath();ink()
    // Grip and the leaf above it.
    c.beginPath();c.moveTo(-.3,3.6);c.quadraticCurveTo(-.2,3,-.3,2.2);c.lineTo(.3,2.2);c.quadraticCurveTo(.2,3,.3,3.6);c.closePath();ink()
    c.beginPath();c.moveTo(0,.8);c.bezierCurveTo(.25,1.35,1.15,1.6,1.05,2.25);c.bezierCurveTo(.98,2.75,.35,2.85,0,2.4)
    c.bezierCurveTo(-.35,2.85,-.98,2.75,-1.05,2.25);c.bezierCurveTo(-1.15,1.6,-.25,1.35,0,.8);c.closePath();ink()
    for(const s of [-1,1]){
      c.save();c.translate(1.36*s,3.85);c.scale(s*.96,.96)
      c.beginPath();c.moveTo(-.1,-.3);c.bezierCurveTo(.3,-.26,.62,-.55,1.52,0);c.bezierCurveTo(.62,.55,.3,.26,-.1,.3);c.closePath();ink()
      for(const t of [-1,1]){
        c.save();c.scale(1,t)
        c.beginPath();c.moveTo(-.18,.1);c.bezierCurveTo(-.02,.7,.3,1.32,.82,1.2);c.bezierCurveTo(1.2,1.08,1.15,.6,.82,.64)
        c.bezierCurveTo(.86,.84,.62,.86,.5,.66);c.bezierCurveTo(.4,.5,.36,.32,.4,.12);c.closePath();ink()
        c.restore()
      }
      c.restore()
    }
  }
  cross('#6f0d17',.1)
  cross('#c4162a',0)
  // A lighter fuller down the blade.
  c.strokeStyle='#e2394a';c.lineWidth=.1;c.lineCap='round'
  c.beginPath();c.moveTo(0,4.75);c.lineTo(0,7.35);c.stroke()
}

// A chart of the age of sail: rhumb lines, a wind rose and the caravel that
// brought the news to Baiona in 1493. Ship and colours are free drawing.
export function caravel(c:Brush){
  const ink='#17324a',red='#bf2230',ochre='#dc9a2c',paper='#f1dfb6',sea='#1f6f78'
  flax(c,['#f1dfb6','#eed9ab','#f4e4c0'])
  const heart:Point=[0,2.6]
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16
    c.strokeStyle=i%4===0?ink:i%2?'#bf223066':'#1f6f7888';c.lineWidth=i%4?.025:.04
    c.beginPath();c.moveTo(...heart);c.lineTo(heart[0]+10*Math.cos(a),heart[1]+10*Math.sin(a));c.stroke()
  }
  disc(c,...heart,1.42,ink);disc(c,...heart,1.32,paper);disc(c,...heart,1.1,ochre);disc(c,...heart,1.02,paper)
  for(const [turn,long,half,dark,pale] of [[Math.PI/8,.98,.15,sea,'#9cc6bd'],[Math.PI/4,1.22,.22,ochre,'#f6d088'],[0,1.75,.3,red,ink]] as const)
    for(let i=0;i<(turn===Math.PI/8?8:4);i++){
      const a=turn===Math.PI/8?turn+i*Math.PI/4:turn+i*Math.PI/2,p=(r:number,b:number):Point=>[heart[0]+r*Math.sin(b),heart[1]-r*Math.cos(b)]
      polygon(c,[heart,p(half*1.35,a-Math.PI/4),p(long,a)],dark);polygon(c,[heart,p(half*1.35,a+Math.PI/4),p(long,a)],pale)
    }
  disc(c,...heart,.13,paper)
  // Rigging, hull and three full sails, the big one with its cross.
  c.save();c.translate(.05,.15)
  c.strokeStyle=ink;c.lineWidth=.09;c.lineCap='round'
  for(const [x,y,u,v] of [[0,7.4,0,4.25],[1.45,7.3,1.45,5],[-1.55,7,-1.55,4.95],[1.9,7,3,6.3]]){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  c.lineWidth=.035
  for(const [x,y,u,v] of [[0,4.4,2.9,6.35],[0,4.4,-2.1,6.6],[1.45,5.1,2.95,6.35],[-1.55,5,-2.2,6.6]]){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  const sail=(x:number,y:number,w:number,h:number)=>{
    c.fillStyle='#fff6df';c.strokeStyle=ink;c.lineWidth=.07
    c.beginPath();c.moveTo(x-w*.82,y);c.lineTo(x+w*.82,y);c.quadraticCurveTo(x+w*1.35,y+h*.55,x+w,y+h);c.quadraticCurveTo(x,y+h*.8,x-w,y+h);c.quadraticCurveTo(x-w*.62,y+h*.5,x-w*.82,y);c.closePath();c.fill();c.stroke()
  }
  sail(1.5,5.25,.52,1.12);sail(0,4.75,.98,1.85)
  c.fillStyle='#fff6df';c.strokeStyle=ink;c.lineWidth=.07
  c.beginPath();c.moveTo(-1.15,4.95);c.quadraticCurveTo(-1.15,6,-1.3,6.7);c.lineTo(-2.35,6.45);c.closePath();c.fill();c.stroke()
  const paws=(x:number,y:number,r:number)=>{
    c.fillStyle=red
    for(let i=0;i<4;i++){
      c.save();c.translate(x,y);c.rotate(i*Math.PI/2)
      c.beginPath();c.moveTo(-r*.12,0);c.quadraticCurveTo(-r*.16,-r*.6,-r*.48,-r);c.lineTo(r*.48,-r);c.quadraticCurveTo(r*.16,-r*.6,r*.12,0);c.fill();c.restore()
    }
  }
  paws(.1,5.55,.6);paws(1.57,5.75,.33)
  for(const [x,y] of [[0,4.25],[1.45,5],[-1.55,4.95]])polygon(c,[[x,y-.02],[x-.85,y+.1],[x-.6,y+.17],[x-.85,y+.27],[x,y+.24]],red)
  c.fillStyle=ink
  c.beginPath();c.moveTo(-2.45,6.65);c.lineTo(-1.15,6.75);c.lineTo(-1.05,7.12);c.quadraticCurveTo(.4,7.35,1.35,7.02);c.lineTo(1.5,6.78);c.lineTo(2.35,6.68)
  c.quadraticCurveTo(2.15,7.7,1.35,8.15);c.lineTo(-1.65,8.15);c.quadraticCurveTo(-2.3,7.6,-2.45,6.65);c.fill()
  c.strokeStyle=ochre;c.lineWidth=.085
  c.beginPath();c.moveTo(-2.22,7.15);c.quadraticCurveTo(0,7.72,2.08,7.12);c.stroke()
  c.strokeStyle=red;c.beginPath();c.moveTo(-2.1,7.4);c.quadraticCurveTo(0,7.94,1.95,7.38);c.stroke()
  c.restore()
  // Scalloped waves, as engravers drew them.
  for(const [y,colour,shift] of [[8.02,sea,0],[8.34,ink,.33],[8.68,sea,0],[9.0,ink,.33]] as const){
    c.fillStyle=colour
    c.beginPath();c.moveTo(-4.4+shift,11);c.lineTo(-4.4+shift,y)
    for(let x=-4.4+shift;x<4.4;x+=.66)c.quadraticCurveTo(x+.33,y+.36,x+.66,y)
    c.lineTo(5,11);c.fill()
  }
}

// The spinnaker of a summer regatta: every gore of the cut in its colour.
export function fiesta(c:Brush){
  const [red,orange,yellow,white,sky,blue,pink]=['#ee2737','#ff7a1a','#ffcf1f','#fffaf0','#20b4e8','#1a3fae','#f0388c']
  flood(c,white)
  const bands=[blue,sky,white,yellow,orange,red,pink,blue]
  bands.forEach((colour,i)=>{
    const y=2.86+.72*i
    c.fillStyle=colour
    c.beginPath();c.moveTo(-5,y-.17);c.quadraticCurveTo(0,y+.25,5,y-.17);c.lineTo(5,12);c.lineTo(-5,12);c.fill()
  })
  const gores=(x:number,y:number,middle:number,half:number,long:number,colours:string[])=>{
    for(let i=0;i<8;i++){
      const a=middle+half*(2*i/8-1),b=middle+half*(2*(i+1)/8-1)
      c.fillStyle=colours[i]
      c.beginPath();c.moveTo(x,y);c.arc(x,y,long,a,b);c.closePath();c.fill()
    }
  }
  const fan=[red,orange,yellow,white,sky,blue,pink,red]
  both(c,c=>{
    c.beginPath();c.rect(0,-1,6,13);c.clip()
    gores(3.05,9.2,-Math.PI+.78,.96,3.7,[...fan].reverse())
  })
  gores(0,-.25,Math.PI*.5,.86,3.55,[red,orange,yellow,white,sky,blue,pink,red])
}
