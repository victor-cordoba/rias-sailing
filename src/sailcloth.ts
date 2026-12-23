import * as T from 'three/webgpu'
import {noise} from './noise.ts'
import {paintSailArt} from './sail-art.ts'

// Three photographic channels, one shared 256² tile. Integrate the
// albedo and relief into the two maps already drawn in the loft.
let sample:Uint8ClampedArray|undefined,clothFinish:T.Texture|undefined
let loading:Promise<void>|undefined
export function prepareWeave(){
  return loading??=new T.TextureLoader().loadAsync('./j80/weave.webp').then(tex=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=256
    const ctx=canvas.getContext('2d')!
    ctx.drawImage(tex.image,0,0)
    sample=ctx.getImageData(0,0,256,256).data
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.repeat.set(4,8)
    tex.anisotropy=4
    clothFinish=tex
  }).catch(()=>{ /* Keep the stitched procedural cloth when offline. */ })
}

// UVs run along the chord, so vertical seams converge towards the head.
// Draw the panel layout once. Camber, seams and corner patches then move
// with the same mesh and share a single draw call per sail.
export function sailcloth(jib:boolean,cut?:readonly number[],relief?:T.DataTexture){
  const canvas=document.createElement('canvas')
  const w=512,h=1024,sharp=2,W=canvas.width=w*sharp,H=canvas.height=h*sharp,c=canvas.getContext('2d')!
  c.scale(sharp,sharp)
  const shade=c.createLinearGradient(0,0,w,0)
  shade.addColorStop(0,'#dad8cb')
  shade.addColorStop(.12,'#f6f5ee')
  shade.addColorStop(.46,'#fffef8')
  shade.addColorStop(.95,'#efeee6')
  shade.addColorStop(1,'#d4d2c7')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  const sport=cut?.[6]!==undefined
  const panels=sport?jib?5:8:11
  if(sport){
    // Horizontal dyed panels and full-width batten pockets. Keep the
    // woven shading underneath and the original Cíes / Gaspar marks.
    const bands=jib?['#e5af39','#e96642','#faf8ea','#f7f2df','#19a3b4']:
      ['#107c9e','#1da6b6','#faf7e5','#ebbd54','#eb7853','#da533d','#fffbea','#18a5b4']
    c.globalCompositeOperation='multiply'
    bands.forEach((colour,i)=>{
      c.fillStyle=colour
      c.fillRect(0,Math.round(h*i/panels),w,Math.round(h*(i+1)/panels)-Math.round(h*i/panels))
    })
    c.globalCompositeOperation='source-over'
    if(jib){
      // Sewn clear vinyl inspection window, with a narrow perimeter tape.
      c.fillStyle='#c4ddd7'
      c.fillRect(118,870,175,59)
      c.clearRect(123,873,165,53)
      c.fillStyle='#658e9957'
      c.fillRect(123,873,165,53)
    }
  }
  function seam(x:number,y:number,u:number,v:number,color:string,width:number){
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }
  // Broad seam allowances, then narrow double rows of stitching.
  for(let row=1;row<panels;row++){
    const y=h*row/panels,d=sport?0:(jib?18:-9)*row/11
    if(sport){
      seam(0,y,w,y,'#343c453c',9)
      seam(0,y-1,w,y-1,'#ffffff9c',4)
      seam(w-17,y,w,y,'#ece6d2',8)
      seam(w-9,y,w-5,y,'#35424b',4)
    }
    seam(0,y,w,y+d,'#a69e822e',6)
    for(const edge of [-2,2])seam(0,y+edge,w,y+d+edge,'#7e7f724a',1)
  }
  for(const i of [1,2,3]){
    const x=w*i/4
    seam(x,0,x,h,'#8d90871e',1.5)
  }
  // Reinforcing layers around tack, clew and head.
  for(const x of [0,w]){
    for(const r of [108,77,48]){
      c.beginPath()
      c.ellipse(x,h,r,.5*r,0,0,Math.PI*2)
      c.fillStyle='#afb4ab52'
      c.fill()
      c.strokeStyle='#a2a49d'
      c.lineWidth=1.3
      c.stroke()
    }
    for(let j=1;j<5;j++){
      const a=j*Math.PI/10
      seam(x,h,x+(x?-1:1)*111*Math.cos(a),h-62*Math.sin(a),'#fffefa',2)
    }
  }
  c.fillStyle='#cdcfc6'
  c.fillRect(0,0,w,37)
  c.fillRect(0,0,8,h)
  c.fillRect(w-9,0,9,h)
  c.fillRect(0,h-6,w,6)
  // Draft stripes and batten pockets. Dark leech tabs break up the edge.
  for(const v of [.23,.48,.73]){
    const y=(1-v)*h
    if(!sport)seam(3,y,w-5,y,'#41555b',4.8)
    if(!jib&&!sport){
      const reach=v>.6?4:w*.56
      seam(reach,y-9,w,y-9,'#c4c3b6',8)
      seam(reach,y-10,w,y-10,'#f9f8f2',4)
      seam(w-23,y-9,w,y-9,'#456373',9)
    }
    const x=50/(1-v)
    seam(x,y-21,x+33/(1-v),y-17,'#9c4032',2.6)
  }
  // Load tapes fan out from the tack and clew. Compensate for the
  // narrowing chord so that they look straight when draped on the sail.
  c.save()
  for(const [x0,sign] of [[10,1],[w-10,-1]]){
    for(const [run,rise] of [[.16,4/11],[.27,3/11],[.37,2/11]]){
      const end=x0+sign*w*run/(1-rise)
      const target=(1-rise)*(h+(jib?18:-9)*end/w)
      c.beginPath()
      for(let j=0;j<=16;j++){
        const t=j/16,x=x0+sign*w*run*t/(1-rise*t),y=(h-10)*(1-t)+target*t
        if(j)c.lineTo(x,y)
        else c.moveTo(x,y)
      }
      c.strokeStyle='#6e776c36';c.lineWidth=7;c.stroke()
      c.strokeStyle='#ffffffc2';c.lineWidth=4;c.stroke()
      c.setLineDash([2,3]);c.lineWidth=1;c.strokeStyle='#67737091';c.stroke();c.setLineDash([])
    }
    for(const r of [10,6,3]){
      c.fillStyle=r===10?'#415158':r===6?'#dcdacd':'#4d5554'
      c.beginPath();c.ellipse(x0,h-10,r,r*.8,0,0,Math.PI*2);c.fill()
    }
  }
  c.restore()
  paintSailArt(c,jib,cut)
  const pixels=c.getImageData(0,0,W,H),data=pixels.data
  let seed=jib?892:481
  for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const fibre=sample?(sample[4*((x&255)+256*(y&255))]-128)*.17:0
    const grain=fibre+(seed>>>29)-4+((x^y)&1)*3-2
    for(let ch=0;ch<3;ch++)data[k+ch]+=grain
  }
  c.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  // A second layer of sailcloth blocks more sunlight. The printing
  // stays registered, but the patches and folded seams transmit less.
  const back=document.createElement('canvas')
  back.width=256;back.height=512
  const b=back.getContext('2d')!
  b.scale(.5,.5)
  b.drawImage(canvas,0,0,w,h)
  b.globalCompositeOperation='source-atop'
  b.strokeStyle='rgba(39,44,50,.24)'
  b.lineWidth=9
  b.strokeRect(3,0,w-6,h-3)
  for(let row=1;row<panels;row++){
    const y=h*row/panels
    b.beginPath()
    b.moveTo(0,y)
    b.lineTo(w,y+(sport?0:(jib?18:-9)*row/11))
    b.stroke()
  }
  for(const x of [0,w]){
    const layers=b.createRadialGradient(x,h,0,x,h,.38*w)
    layers.addColorStop(0,'rgba(39,44,50,.72)')
    layers.addColorStop(.52,'rgba(39,44,50,.39)')
    layers.addColorStop(.54,'rgba(39,44,50,.21)')
    layers.addColorStop(1,'rgba(39,44,50,0)')
    b.fillStyle=layers
    b.fillRect(0,h-.38*w,w,.38*w)
  }
  const through=new T.CanvasTexture(back)
  through.colorSpace=T.SRGBColorSpace
  return {map,through,roughnessMap:clothFinish,bump:relief??used(seamRelief(jib,w,h,panels))}
}

// Creases left by folding and flogging. Long in the direction of the
// weft, shallower than the stitched seams.
function used(map:T.DataTexture){
  const {data,width:w,height:h}=map.image as {data:Uint8Array,width:number,height:number}
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){
    const u=i/w,v=j/h
    const crease=(noise(u*3.1+4*v,v*23)-.5)*17+(noise(u*17-9*v,v*61+u*5)-.5)*8
    // DataTexture begins at the foot. Average the four finer colour
    // texels per relief texel so the weave stays in register.
    let fibre=0
    if(sample){
      const k=4*((2*i&255)+256*(2*(h-1-j)&255))+2
      fibre=(sample[k]+sample[k+4]+sample[k+1024]+sample[k+1028]-512)*.083
    }
    data[p]=Math.max(0,Math.min(255,Math.round(data[p]+crease+fibre)))
  }
  return map
}

// Linear height field independent of the printed insignia, draft strips
// and luff telltales. Row zero of a DataTexture is already at the foot.
export function seamRelief(jib:boolean,w=512,h=1024,panels=11){
  const bytes=new Uint8Array(w*h)
  const slope=panels===11?(jib?18:-9)/h:0
  for(let j=0,p=0;j<h;j++){
    const v=(j+.5)/h
    for(let i=0;i<w;i++,p++){
      const u=(i+.5)/w,q=(1-v)*panels/(1+slope*u)
      const gap=Math.abs(q-Math.round(q))*h/panels
      const seam=Math.max(0,Math.min(1,(4-gap)*.5))
      const edge=Math.max(0,Math.min(1,9-Math.min(u,1-u)*w))
      // Tension wrinkles radiate out from both cringles and diminish
      // before reaching the first full chord.
      const x=Math.min(u,1-u)*(1-v)*.47,d=x*x+v*v
      const fold=d<.05?(1-d/.05)**3*Math.min(1,d/.0007)*
        Math.sin(22*Math.atan2(v,x)+14*x+(u<.5?0:1.7)):0
      bytes[p]=Math.round(128+36*seam+18*edge+52*fold)
    }
  }
  const bump=new T.DataTexture(bytes,w,h,T.RedFormat)
  bump.generateMipmaps=true
  bump.minFilter=T.LinearMipmapLinearFilter
  bump.magFilter=T.LinearFilter
  bump.anisotropy=4
  bump.needsUpdate=true
  return bump
}
