import * as T from 'three/webgpu'
import {tabs} from './telltales.ts'
import {sailColumns,sailRows} from './cloth-shape.ts'
import {noise} from './noise.ts'
import {paintSailArt} from './sail-art.ts'
import {clothOf,dyeSail,sailTall,type Livery} from './dinghy-sail-art.ts'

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
// A dyed livery replaces the white cloth, its draft stripes and its print.
export function sailcloth(jib:boolean,cut?:readonly number[],relief?:T.DataTexture,livery?:Livery){
  const dyed=livery&&livery!=='clasica'
  const canvas=document.createElement('canvas')
  const w=512,h=1024,sharp=2,W=canvas.width=w*sharp,H=canvas.height=h*sharp,c=canvas.getContext('2d')!
  c.scale(sharp,sharp)
  const shade=c.createLinearGradient(0,0,w,0)
  shade.addColorStop(0,'#c0c6c4')
  shade.addColorStop(.12,'#eff0ee')
  shade.addColorStop(.46,'#fafaf6')
  shade.addColorStop(.95,'#e8eae7')
  shade.addColorStop(1,'#c5cac7')
  c.fillStyle=shade
  c.fillRect(0,0,w,h)
  const dinghy=!jib&&cut?.[2]===sailTall
  if(dyed)dyeSail(c,livery,cut&&!dinghy?clothOf(cut,jib):undefined)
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
    // Each cross-cut panel ends in a narrow turned hem. Let the weave
    // and the broadseam just catch the light, even at a distance.
    if(!sport){
      c.fillStyle=row%3===1?'#6575810b':row%3===2?'#ae986905':'#ffffff05'
      c.beginPath()
      c.moveTo(0,y)
      c.lineTo(w,y+d)
      c.lineTo(w,(y+d)*(1+1/row))
      c.lineTo(0,y+h/panels)
      c.fill()
    }
    if(sport){
      seam(0,y,w,y,'#343c453c',9)
      seam(0,y-1,w,y-1,'#ffffff9c',4)
      seam(w-17,y,w,y,'#ece6d2',8)
      seam(w-9,y,w-5,y,'#35424b',4)
    }
    seam(0,y,w,y+d,'#67777736',5)
    seam(0,y-1.6,w,y+d-1.6,'#ffffffaa',1.1)
    for(const edge of [-1,1.6]){
      c.setLineDash([1.1,.85])
      seam(0,y+edge,w,y+d+edge,'#565f62a1',.68)
      c.setLineDash([])
    }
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
  for(const x of [2,6,w-6,w-2]){
    c.setLineDash([1.7,1.1])
    seam(x,3,x,h-4,'#566775ae',1)
    c.setLineDash([])
  }
  // Draft stripes and batten pockets. Dark leech tabs break up the edge.
  for(const v of [.23,.48,.73]){
    const y=(1-v)*h
    if(!sport&&!dyed)seam(3,y,w-5,y,'#273e47',3.4)
    if(!jib&&!sport){
      const reach=dyed&&dinghy?w*.7:v>.6?4:w*.56
      seam(reach,y-9,w,y-9,'#c4c3b6',8)
      seam(reach,y-10,w,y-10,'#f9f8f2',4)
      seam(w-23,y-9,w,y-9,'#456373',9)
    }
  }
  // Circular adhesive pads hold the real yarn on each face. Convert
  // the radius in metres to the local widths at each attachment.
  if(cut)for(const [row,col] of tabs){
    const drop=row/(sailRows-1),x=col*w/(sailColumns-1),y=drop*h
    const chord=cut[3]*drop*(1+(cut[6]??(jib?-.055:.215))*(1-drop))
    const r=Math.min(.038,.011*cut[3])
    c.beginPath()
    c.ellipse(x,y,r*w/chord,r*h/cut[2],0,0,2*Math.PI)
    c.fillStyle='#e5e3dcd6'
    c.fill()
    c.strokeStyle='#50585d75'
    c.lineWidth=.9
    c.stroke()
  }
  // Load tapes fan out from the tack and clew. Compensate for the
  // narrowing chord so that they look straight when draped on the sail.
  function tapes(c:CanvasRenderingContext2D,transmit=false){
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
        if(transmit){
          c.strokeStyle='rgba(28,35,44,.43)'
          c.lineWidth=6
          c.stroke()
          continue
        }
        c.strokeStyle='#6e776c36';c.lineWidth=7;c.stroke()
        c.strokeStyle='#ffffffc2';c.lineWidth=4;c.stroke()
        c.setLineDash([2,3]);c.lineWidth=1;c.strokeStyle='#67737091';c.stroke();c.setLineDash([])
      }
      if(transmit)continue
      for(const r of [10,6,3]){
        c.fillStyle=r===10?'#415158':r===6?'#dcdacd':'#4d5554'
        c.beginPath();c.ellipse(x0,h-10,r,r*.8,0,0,Math.PI*2);c.fill()
      }
    }
    c.restore()
  }
  tapes(c)
  if(!dyed)paintSailArt(c,jib,cut)
  const bump=relief??used(seamRelief(jib,w,h,panels),jib)
  const heights=bump.image.data as Uint8Array
  const pixels=c.getImageData(0,0,W,H),data=pixels.data
  let seed=jib?892:481
  for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const fibre=sample?(sample[4*((x&255)+256*(y&255))]-128)*.17:0
    // Slight dirt catches in the troughs of the creases.
    // No fixed sun direction is baked into the colour.
    const valley=Math.max(0,122-heights[(x>>1)+w*(h-1-(y>>1))])
    const grain=fibre+(seed>>>29)-4+((x^y)&1)*3-2-valley*.223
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
  b.lineWidth=8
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
  // Count the extra layers where the corners are webbed and along
  // the boltrope. Keep the transparent window of the cat jib intact.
  b.globalCompositeOperation='source-atop'
  b.fillStyle='rgba(49,57,65,.41)'
  b.fillRect(0,0,9,h)
  b.fillRect(w-9,0,9,h)
  tapes(b,true)
  const through=new T.CanvasTexture(back)
  through.colorSpace=T.SRGBColorSpace
  return {map,through,roughnessMap:clothFinish,bump,normal:clothNormals(bump,cut,jib)}
}

// Convert the height to a slope BEFORE mip filtering. Differentiating
// a shrinking bump in screen space produced a moiré at sailing distance.
// The texel's physical width varies with the chord. Limit the slope at
// the head where the whole last row collapses into a single point.
export function clothNormals(bump:T.DataTexture,cut:readonly number[]|undefined,jib:boolean){
  const {width:w,height:h,data}=bump.image as {width:number,height:number,data:Uint8Array}
  const bytes=new Uint8Array(4*w*h)
  const [,,height,foot,rake=0,rise=0,roach]=cut??[0,0,8.15,3.48]
  const luff=Math.hypot(height,rake)
  const amplitude=Math.min(.029,foot*.009)
  for(let y=0,k=0;y<h;y++){
    const v=(y+.5)/h
    const chord=(1-v)*Math.hypot(foot*(1+(roach??(jib?-.055:.215))*v),rise)
    const dx=w*amplitude/(510*Math.max(.32*foot,chord)),dy=h*amplitude/(510*luff)
    for(let x=0;x<w;x++,k++){
      const du=(data[k-(x?1:0)]-data[k+(x<w-1?1:0)])*dx
      const dv=(data[k-(y?w:0)]-data[k+(y<h-1?w:0)])*dy
      const n=127.5/Math.sqrt(1+du*du+dv*dv)
      bytes[4*k]=Math.round(127.5+n*du)
      bytes[4*k+1]=Math.round(127.5+n*dv)
      bytes[4*k+2]=Math.round(127.5+n)
      bytes[4*k+3]=255
    }
  }
  const normal=new T.DataTexture(bytes,w,h)
  normal.generateMipmaps=true
  normal.minFilter=T.LinearMipmapLinearFilter
  normal.magFilter=T.LinearFilter
  normal.anisotropy=8
  normal.needsUpdate=true
  return normal
}

// Creases left by folding and flogging. Long in the direction of the
// weft, shallower than the stitched seams.
function used(map:T.DataTexture,jib:boolean){
  const {data,width:w,height:h}=map.image as {data:Uint8Array,width:number,height:number}
  for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){
    const u=i/w,v=j/h
    const lateral=noise(u*3.1+4*v,v*23)-.5
    const crease=lateral*27+(noise(u*17-9*v,v*61+u*5)-.5)*6
    // DataTexture begins at the foot. Average the four finer colour
    // texels per relief texel so the weave stays in register.
    let fibre=0
    if(sample){
      const k=4*((2*i&255)+256*(2*(h-1-j)&255))+2
      fibre=(sample[k]+sample[k+4]+sample[k+1024]+sample[k+1028]-512)*.083
    }
    data[p]=Math.max(0,Math.min(255,Math.round(data[p]+crease+fibre)))
  }
  // Strain lines start at the corners and die away across the lower
  // panels. Work along each ray, visiting only its narrow neighbourhood.
  // The tapered cloth is wider at the foot than higher up the leech.
  const crease=(right:boolean,run:number,rise:number,strength:number)=>{
    const start=right?1:-1,hand=right?-1:1
    for(let j=0;j<h*rise;j++){
      const t=j/(h*rise),v=j/h
      const fade=Math.min(1,t*10)*(1-t*t)**2
      const width=(2.6+8*t)/(1-v)
      const bend=Math.sin(t*5+run*31)*Math.sin(t*Math.PI)*.012
      const centre=(right?w-10:10)+hand*w*(run*t+bend)/(1-v)
      const k=j*w
      for(let x=Math.max(0,Math.floor(centre-width*3));x<Math.min(w,centre+width*3);x++){
        const r=(x-centre)/width
        const pinch=r/(1+r*r)**2
        data[k+x]=Math.max(0,Math.min(255,Math.round(data[k+x]+start*strength*pinch*fade)))
      }
    }
  }
  for(const right of [false,true]){
    const power=right?1.26:jib?1.08:.84
    crease(right,.065,.385,112*power)
    crease(right,.122,.31,-148*power)
    crease(right,.188,.228,151*power)
    crease(right,.288,.178,-135*power)
    crease(right,.388,.116,112*power)
    crease(right,.448,.062,-154*power)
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
