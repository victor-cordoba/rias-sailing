import {disc,flood,outline,polygon,spiral,type Brush,type Point} from './kite-brush.ts'
import {noise} from './noise.ts'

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

// What the great sails of the Spanish fleets were like: narrow cloths of
// flax sewn edge to edge, a bonnet laced to the foot, and the badge painted
// by hand. The sources are in docs/CONTRATOS.md.
const wide=8,tall=10,bolt=.62
type Tiles={wear:HTMLCanvasElement,stain:HTMLCanvasElement}
let tiles:Tiles|undefined
const ease=(a:number,b:number,n:number)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t)}
/** Paint lost to sun and folds, and years of salt, rain and tar. */
function age():Tiles{
  if(tiles)return tiles
  const w=512,h=640,make=(at:(x:number,y:number,out:number[])=>void)=>{
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d')!,image=c.createImageData(w,h),out=[0,0,0,0]
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      at((i+.5)/w*wide-wide/2,(j+.5)/h*tall-.5,out)
      image.data.set(out,4*(i+j*w))
    }
    c.putImageData(image,0,0)
    return canvas
  }
  const wear=make((x,y,out)=>{
    const broad=noise(x*.9+31,y*.7+9),worn=noise(x*3.4+5,y*2.6+17),thread=noise(x*34,y*7),weft=noise(x*8+50,y*42)
    const seam=1-ease(0,.07,Math.abs(((x+4.03)%bolt)-bolt/2)-.24)
    const lost=ease(.5,.78,.4*broad+.33*worn+.15*thread+.12*weft)
    out[0]=out[1]=out[2]=0
    out[3]=255*Math.min(.86,.62*lost+.2*ease(.45,.8,thread*.5+weft*.5)+.16*(1-seam)*worn)
  })
  const stain=make((x,y,out)=>{
    const cloud=noise(x*.8+3,y*.55+41),spot=noise(x*2.7+70,y*2.1),run=noise(x*7.5+11,y*.35+3)
    const foot=ease(6.7,9.6,y+.9*cloud),head=1-ease(.2,2.4,y)
    const dark=.3*ease(.52,.85,cloud*.65+spot*.35)+.3*foot*(.5+.5*run)+.14*ease(.6,.85,run)+.12*head
    out[0]=92;out[1]=70;out[2]=42;out[3]=255*Math.min(.62,dark)
  })
  return tiles={wear,stain}
}
/** The bare canvas, before the painter. */
function flax(c:Brush){
  const tones=['#d8cbae','#d1c3a3','#ddd1b7','#cdbe9d','#d5c8ab']
  for(let i=0;i<14;i++){
    c.fillStyle=tones[(i*7+3)%5];c.fillRect(-4.34+i*bolt,-1,bolt+.02,12)
    // Selvedges overlap by two fingers and are stitched down twice.
    c.fillStyle='#8d785233';c.fillRect(-4.34+i*bolt,-1,.055,12)
    c.fillStyle='#6d5b3b55';c.fillRect(-4.345+i*bolt,-1,.012,12);c.fillRect(-4.29+i*bolt,-1,.012,12)
  }
  // Mended by whoever had a needle at hand.
  for(const [x,y,w,h,turn,tone] of [[-1.72,6.75,.66,.5,.05,'#c3b492'],[1.95,5.55,.5,.72,-.06,'#dcd2bb'],[.95,1.75,.4,.46,.08,'#c8b998'],[-2.45,4.7,.42,.4,-.09,'#d9ceb4']] as const){
    c.save();c.translate(x,y);c.rotate(turn)
    c.fillStyle='#5c4a2e40';c.fillRect(-w/2-.025,-h/2-.015,w+.06,h+.07)
    c.fillStyle=tone;c.fillRect(-w/2,-h/2,w,h)
    c.strokeStyle='#6d5b3b99';c.lineWidth=.02;c.setLineDash([.05,.045]);c.strokeRect(-w/2+.035,-h/2+.035,w-.07,h-.07)
    c.restore()
  }
}
/** The laced bonnet and the grime, over canvas and paint. */
function weathered(c:Brush){
  c.drawImage(age().stain,-wide/2,-.5,wide,tall)
  const y=7.72
  c.fillStyle='#4f3f2645';c.fillRect(-5,y+.05,10,.07)
  c.fillStyle='#c9bb9a';c.fillRect(-5,y-.07,10,.12)
  c.strokeStyle='#4d3d25';c.lineWidth=.028;c.lineCap='round'
  c.beginPath()
  for(let x=-4;x<4;x+=.31){c.moveTo(x,y-.05);c.lineTo(x+.09,y+.1);c.lineTo(x+.18,y-.05)}
  c.stroke()
}
/** Red ochre in oil. It soaks into the flax, and each year takes some. */
function painted(c:Brush,colour:string,draw:(c:Brush)=>void){
  const layer=document.createElement('canvas')
  layer.width=c.canvas.width;layer.height=c.canvas.height
  const g=layer.getContext('2d')!
  g.setTransform(c.getTransform())
  g.fillStyle=g.strokeStyle=colour;g.lineJoin='round'
  draw(g)
  g.globalCompositeOperation='source-atop'
  // The brush goes across, cloth by cloth.
  for(let i=0;i<150;i++){
    const x=-3.6+7.2*noise(i*3.7,2),y=9.4*noise(i*1.9+8,31),w=.5+1.3*noise(i*2.3,77)
    g.fillStyle=i%3?'#3a070722':'#d8583a24'
    g.beginPath();g.ellipse(x,y,w,.05+.07*noise(i,5),.12*(noise(i,9)-.5),0,7);g.fill()
  }
  g.globalCompositeOperation='destination-out'
  g.drawImage(age().wear,-wide/2,-.5,wide,tall)
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='multiply'
  c.drawImage(layer,0,0)
  c.restore()
}

// The badge of the Order of Santiago in its old form: a sword with a leaf
// for a pommel, arms that open in curled lilies and a broad, short blade.
export function santiago(c:Brush){
  flax(c)
  painted(c,'#86150d',g=>{
    // Pommel and grip.
    both(g,g=>{
      g.beginPath();g.moveTo(-.01,.95)
      g.bezierCurveTo(.12,1.4,.98,1.98,.98,2.38);g.bezierCurveTo(1.02,2.8,.92,3.05,.7,3.06)
      g.bezierCurveTo(.3,3.1,.4,2.86,.48,2.66);g.bezierCurveTo(.5,2.5,.31,2.44,.28,2.72)
      g.quadraticCurveTo(.24,3.4,.27,4.2);g.lineTo(-.01,4.2);g.closePath();g.fill()
      // Arm with its two petals curling back and the bud between them.
      g.beginPath();g.moveTo(-.01,3.92);g.lineTo(.25,3.92)
      g.bezierCurveTo(1.1,3.92,1.75,3.94,1.72,3.3);g.bezierCurveTo(1.72,3.05,1.3,3.22,1.1,3.3)
      g.bezierCurveTo(1.18,3,1.5,2.72,1.78,2.74);g.bezierCurveTo(2.12,2.78,2.36,3.18,2.24,3.5)
      g.bezierCurveTo(2.16,3.72,1.9,3.78,1.92,3.88);g.bezierCurveTo(2,3.95,2.2,3.92,2.32,3.92)
      g.bezierCurveTo(2.42,3.9,2.42,3.75,2.6,3.76);g.bezierCurveTo(2.8,3.78,2.92,4.08,3.12,4.16)
      g.bezierCurveTo(2.92,4.24,2.8,4.54,2.6,4.56);g.bezierCurveTo(2.42,4.57,2.42,4.42,2.32,4.4)
      g.bezierCurveTo(2.2,4.4,2,4.37,1.92,4.44);g.bezierCurveTo(1.9,4.54,2.16,4.6,2.24,4.82)
      g.bezierCurveTo(2.36,5.14,2.12,5.54,1.78,5.58);g.bezierCurveTo(1.5,5.6,1.18,5.32,1.1,5.02)
      g.bezierCurveTo(1.3,5.1,1.72,5.27,1.72,5.02);g.bezierCurveTo(1.75,4.38,1.1,4.4,.25,4.4);g.lineTo(-.01,4.4);g.closePath();g.fill()
      // Shoulders and blade.
      g.beginPath();g.moveTo(-.01,4.3);g.lineTo(.26,4.3);g.quadraticCurveTo(.24,4.95,.8,5.3)
      g.lineTo(.36,7.75);g.quadraticCurveTo(.24,8.3,0,8.75);g.lineTo(-.01,8.75);g.closePath();g.fill()
    })
  })
  weathered(c)
}

// The caravel that brought the news to Baiona in 1493, as later painters
// dressed her: a broad cross pattee with a pale cross left inside.
export function caravel(c:Brush){
  flax(c)
  painted(c,'#80170f',g=>{
    const arm=(root:number,tip:number,long:number)=>{
      g.beginPath();g.moveTo(-root,0);g.bezierCurveTo(-root*1.05,-long*.42,-tip*.72,-long*.8,-tip,-long)
      g.quadraticCurveTo(0,-long*.95,tip,-long);g.bezierCurveTo(tip*.72,-long*.8,root*1.05,-long*.42,root,0);g.closePath();g.fill()
    }
    for(let i=0;i<4;i++){g.save();g.translate(0,4.75);g.rotate(i*Math.PI/2);arm(.42,1.32,i%2?2.72:2.95);g.restore()}
    g.fillRect(-.44,4.31,.88,.88)
    g.globalCompositeOperation='destination-out'
    g.fillRect(-.085,2.5,.17,4.5);g.fillRect(-2.08,4.665,4.16,.17)
    g.globalCompositeOperation='source-over'
  })
  weathered(c)
}

// The ragged saltire of Burgundy, two pruned trunks crossed: the ensign of
// the Spanish armadas and regiments from Charles V on.
export function burgundy(c:Brush){
  flax(c)
  painted(c,'#89180d',g=>{
    // Pruned stubs lean towards the tip, none of them near the crossing.
    const trunk=()=>{
      g.beginPath();g.moveTo(-3.3,-.17)
      for(const x of [-2.75,-1.75,.95,1.95]){g.lineTo(x,-.2);g.lineTo(x+.2,-.62);g.lineTo(x+.47,-.54);g.lineTo(x+.4,-.2)}
      g.lineTo(3.22,-.18);g.lineTo(3.34,.16)
      for(const x of [2.35,1.4,-1.35,-2.3]){g.lineTo(x+.4,.2);g.lineTo(x+.47,.56);g.lineTo(x+.18,.64);g.lineTo(x,.2)}
      g.lineTo(-3.22,.19);g.closePath()
    }
    for(const s of [1,-1]){
      g.save();g.translate(0,4.85);g.scale(s,1);g.rotate(.84)
      trunk()
      if(s<0){
        // The upper trunk is outlined in bare canvas.
        g.globalCompositeOperation='destination-out';g.lineWidth=.16;g.stroke()
        g.globalCompositeOperation='source-over'
      }
      g.fill();g.restore()
    }
  })
  weathered(c)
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
