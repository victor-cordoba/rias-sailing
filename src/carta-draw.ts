// Draws the training chart: land, depth tints, contour lines, lights and the
// graduated border. Everything comes from the game's own open data: relief of
// the IGN and the Xunta, depths of EMODnet (a 115 m model, never soundings)
// and, in San Simón, the survey of INTECMAR.
import {aldanRafts} from './aldan.ts'
import {northRafts} from './norte/bateas.ts'
import {randeRafts} from './rafts.ts'
import {lights,minute,minutesOf,rosePlace,sights,type Light,type Point} from './carta.ts'
import {roseText,variationOf} from './magnetic.ts'
import type {Survey} from './soundings.ts'

export type View={x:number,z:number,mpp:number}
type Ground={height:(x:number,z:number)=>number,depth:(x:number,z:number)=>number}
/** Width of the graduated border, in pixels. */
export const collar={side:36,top:24}
export const magenta='#a3157a'
const ink='#22313c'
const contours=[0,5,10,20,30]
const towns:readonly (Point&{name:string,sea?:boolean})[]=[
  {name:'Vigo',x:700,z:1500},{name:'Cangas',x:-4500,z:-2900},{name:'Moaña',x:-900,z:-4700},{name:'Redondela',x:9200,z:-4400},
  {name:'Baiona',x:-9700,z:14600},{name:'Nigrán',x:-6300,z:11600},{name:'Samil',x:-3300,z:4100},
  {name:'Illas Cíes',x:-14300,z:1250},{name:'RÍA DE VIGO',x:-7300,z:900,sea:true},{name:'OCÉANO ATLÁNTICO',x:-18600,z:9000,sea:true},
  {name:'ENSENADA DE BAIONA',x:-9000,z:12300,sea:true}
]
const font=(size:number,weight=500)=>weight+' '+size+'px Outfit,system-ui,sans-serif'

export function painter(canvas:HTMLCanvasElement,ground:Ground){
  const ctx=canvas.getContext('2d')!
  const sheet=document.createElement('canvas'),brush=sheet.getContext('2d')!
  let made:{x:number,z:number,mpp:number,cell:number,w:number,h:number}|undefined
  let notes:{x:number,z:number,text:string,kind:'line'|'model'|'measured'|'dries'}[]=[]
  let survey:Survey|undefined
  let w=0,h=0,ratio=1
  const X=(v:View,p:Point)=>w/2+(p.x-v.x)/v.mpp,Y=(v:View,p:Point)=>h/2+(p.z-v.z)/v.mpp

  function resize(){
    ratio=Math.min(3,devicePixelRatio||1)
    w=canvas.clientWidth
    h=canvas.clientHeight
    canvas.width=Math.round(w*ratio)
    canvas.height=Math.round(h*ratio)
    made=undefined
  }
  /** Land and water, with a margin so that a drag does not show an edge. */
  function measure(v:View){
    const spread=1.3,cell=1/Math.min(2,ratio),cols=Math.round(w*spread/cell),rows=Math.round(h*spread/cell),step=v.mpp*cell
    const x0=v.x-cols*step/2,z0=v.z-rows*step/2
    made={x:x0,z:z0,mpp:v.mpp,cell,w:cols*cell,h:rows*cell}
    sheet.width=cols
    sheet.height=rows
    const image=brush.createImageData(cols,rows),data=image.data
    let above=new Int8Array(cols),row=new Int8Array(cols)
    notes=[]
    const free=(px:number,py:number,room:number)=>!notes.some(n=>Math.hypot((n.x-x0)/v.mpp-px,(n.z-z0)/v.mpp-py)<room)
    const plumb=(x:number,z:number)=>survey?.(x,z)?.depth??ground.depth(x,z)
    const open=(x:number,z:number)=>[0,45,90,135,180,225,270,315].every(a=>!(ground.height(x+300*Math.sin(a*Math.PI/180),z+300*Math.cos(a*Math.PI/180))!==0))
    for(let j=0;j<rows;j++){
      const z=z0+(j+.5)*step
      for(let i=0;i<cols;i++){
        const x=x0+(i+.5)*step,k=4*(j*cols+i),up=ground.height(x,z)
        let band=-1
        if(!Number.isFinite(up)){band=9;data[k]=214;data[k+1]=219;data[k+2]=220}
        else if(up>0){data[k]=243;data[k+1]=225;data[k+2]=173}
        else{
          const d=plumb(x,z)
          band=contours.filter(c=>d>=c).length
          // Green dries out at low tide, as on any chart.
          const tint=band===0?[178,205,160]:band===1?[142,196,226]:band===2?[196,226,241]:[248,251,250]
          data[k]=tint[0];data[k+1]=tint[1];data[k+2]=tint[2]
        }
        data[k+3]=255
        const left=i?row[i-1]:band,over=j?above[i]:band
        if((left<0)!==(band<0)||(over<0)!==(band<0)){data[k]=60;data[k+1]=62;data[k+2]=58}
        else if(band>=0&&band<9&&left<9&&over<9&&(left!==band||over!==band)){
          data[k]=92;data[k+1]=148;data[k+2]=190
          const px=i*cell,py=j*cell,limit=Math.max(band,left,over)
          if(free(px,py,92))notes.push({x,z,text:String(contours[limit-1]),kind:'line'})
        }
        row[i]=band
      }
      [above,row]=[row,above]
    }
    // Loose depths, on a grid fixed to the ground. Not near the shore, where
    // the bottom of the game is an estimate and not EMODnet's.
    const gap=[1000,2000,4000].find(g=>g/v.mpp>=70)??8000
    // Twice as many where they were measured.
    for(let z=Math.ceil(z0/gap)*gap;z<z0+rows*step;z+=gap/2)for(let x=Math.ceil(x0/gap)*gap;x<x0+cols*step;x+=gap/2){
      if(ground.height(x,z)!==0||!free((x-x0)/v.mpp,(z-z0)/v.mpp,34))continue
      const sounded=survey?.(x,z)
      if(!sounded&&(x%gap||z%gap))continue
      if(sounded){
        // Real soundings carry a decimal. One that dries is underlined.
        const d=sounded.depth,size=Math.abs(d),text=size<10?size.toFixed(1).replace('.',','):String(Math.round(size))
        if(sounded.measured&&size>=.1)notes.push({x,z,text,kind:d<0?'dries':'measured'})
        continue
      }
      const d=ground.depth(x,z)
      // The map stops at 40 m: a deeper sea has no figure to print.
      if(d<38&&open(x,z))notes.push({x,z,text:String(Math.round(d)),kind:'model'})
    }
    brush.putImageData(image,0,0)
  }
  function label(text:string,x:number,y:number,colour:string,halo='#fffdf5dd'){
    ctx.lineWidth=3
    ctx.lineJoin='round'
    ctx.strokeStyle=halo
    ctx.strokeText(text,x,y)
    ctx.fillStyle=colour
    ctx.fillText(text,x,y)
  }
  function star(x:number,y:number,l:Light){
    // The magenta flare every chart gives a light, and its star.
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.PI*.72)
    ctx.beginPath()
    ctx.moveTo(0,-3)
    ctx.quadraticCurveTo(4,-15,0,-23)
    ctx.quadraticCurveTo(-5,-15,0,-3)
    ctx.fillStyle=l.colour==='red'?'#d3202f':l.colour==='green'?'#118a4b':'#c62a94'
    ctx.fill()
    ctx.restore()
    ctx.beginPath()
    for(let i=0;i<10;i++){
      const r=i%2?2.4:6,a=i*Math.PI/5
      ctx.lineTo(x+r*Math.sin(a),y-r*Math.cos(a))
    }
    ctx.closePath()
    ctx.fillStyle=ink
    ctx.fill()
  }
  /** True ring outside and magnetic ring inside, with the variation. */
  function compass(v:View){
    const x=X(v,rosePlace),y=Y(v,rosePlace),r=rosePlace.r/v.mpp
    if(r<34||x<-r||y<-r||x>w+r||y>h+r)return
    ctx.strokeStyle=ctx.fillStyle=magenta
    for(const [reach,turn] of [[r,0],[r*.74,variationOf.degrees]] as const){
      ctx.lineWidth=1
      ctx.beginPath()
      ctx.arc(x,y,reach,0,7)
      const step=r>90?5:10
      for(let a=0;a<360;a+=step){
        const s=Math.sin((a+turn)*Math.PI/180),k=-Math.cos((a+turn)*Math.PI/180),long=reach*(a%90===0?.12:a%30===0?.08:.04)
        ctx.moveTo(x+s*reach,y+k*reach);ctx.lineTo(x+s*(reach-long),y+k*(reach-long))
      }
      ctx.stroke()
      if(r>(turn?130:62))for(let a=0;a<360;a+=r>130?30:90){
        const s=Math.sin((a+turn)*Math.PI/180),k=-Math.cos((a+turn)*Math.PI/180)
        ctx.font=font(9.5,700)
        ctx.fillText(String(a).padStart(3,'0'),x+s*reach*.87,y+k*reach*.87)
      }
    }
    // True north with a star, magnetic north with half an arrow.
    const m=variationOf.degrees*Math.PI/180,tip=r*.52
    ctx.lineWidth=1.2
    ctx.beginPath()
    ctx.moveTo(x,y+tip);ctx.lineTo(x,y-tip)
    ctx.moveTo(x-Math.sin(m)*tip,y+Math.cos(m)*tip);ctx.lineTo(x+Math.sin(m)*tip,y-Math.cos(m)*tip);ctx.lineTo(x+Math.sin(m)*tip-5,y-Math.cos(m)*tip+11)
    ctx.stroke()
    ctx.font=font(r>90?14:11,700)
    label(roseText,x,y+r*.2,magenta)
  }
  /** Lights that fit at this scale: two that touch would be one blot. */
  function shownLights(v:View){
    const out:(Light&{px:number,py:number})[]=[]
    for(const l of lights){
      const px=X(v,l),py=Y(v,l)
      if(px<0||py<0||px>w||py>h||out.some(o=>Math.hypot(o.px-px,o.py-py)<26))continue
      out.push({...l,px,py})
    }
    return out
  }
  function symbols(v:View){
    ctx.textBaseline='middle'
    ctx.textAlign='center'
    for(const n of notes){
      const x=X(v,n),y=Y(v,n)
      if(n.kind==='line'){ctx.font=font(10.5,700);label(n.text,x,y,'#2f7fb0','#f8fbfaee');continue}
      ctx.font=n.kind==='model'?'italic '+font(11):font(11.5,600)
      ctx.fillStyle=n.kind==='model'?'#5f7787':ink
      ctx.fillText(n.text,x,y)
      if(n.kind==='dries'){const r=ctx.measureText(n.text).width/2;ctx.fillRect(x-r,y+6,2*r,1.2)}
    }
    compass(v)
    // Rafts to scale, but never too small to be told apart.
    const size=Math.max(24/v.mpp,3.2)
    ctx.strokeStyle='#22313ccc'
    ctx.lineWidth=.8
    for(const r of [...randeRafts,...aldanRafts,...northRafts]){
      const x=X(v,r),y=Y(v,r)
      if(x<0||y<0||x>w||y>h)continue
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(-r.angle)
      ctx.strokeRect(-size/2,-size*.4,size,size*.8)
      if(size>5)for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(-size/2+size*i/4,-size*.4);ctx.lineTo(-size/2+size*i/4,size*.4);ctx.stroke()}
      ctx.restore()
    }
    // Names keep off the symbols first, and then off each other.
    const used:{x:number,y:number,rx:number}[]=[...sights.map(s=>({x:X(v,s),y:Y(v,s),rx:4})),...shownLights(v).map(l=>({x:l.px,y:l.py,rx:4}))]
    const clear=(x:number,y:number,rx:number)=>!used.some(u=>Math.abs(u.x-x)<u.rx+rx+4&&Math.abs(u.y-y)<13)
    for(const s of sights){
      const x=X(v,s),y=Y(v,s)
      if(x<0||y<0||x>w||y>h)continue
      ctx.strokeStyle=ctx.fillStyle=ink
      ctx.lineWidth=1.4
      ctx.beginPath()
      if(s.kind==='peak'){ctx.moveTo(x-5,y+4);ctx.lineTo(x,y-5);ctx.lineTo(x+5,y+4);ctx.closePath()}
      else{ctx.arc(x,y,4.5,0,7);ctx.moveTo(x+1.2,y);ctx.arc(x,y,1.2,0,7)}
      ctx.stroke()
      ctx.font=font(11,600)
      const text=s.name+(s.kind==='peak'?' '+Math.round(s.y):''),rx=ctx.measureText(text).width/2
      const tx=Math.min(w-collar.side-rx-3,Math.max(collar.side+rx+3,x))
      if(!clear(tx,y+15,rx))continue
      used.push({x:tx,y:y+15,rx})
      label(text,tx,y+15,ink)
    }
    for(const l of shownLights(v)){
      star(l.px,l.py,l)
      ctx.font=font(11.5,700)
      const wide=Math.max(ctx.measureText(l.name).width,ctx.measureText(l.text).width)/2
      // Beside it, above or below: the first place with room for both lines.
      const spot=[[1,0],[-1,0],[1,-24],[-1,-24],[1,26],[-1,26]].map(([side,dy])=>({x:l.px+side*(wide+11),y:l.py+dy}))
        .find(({x,y})=>x-wide>collar.side&&x+wide<w-collar.side&&clear(x,y-6,wide)&&clear(x,y+7,wide))
      if(!spot)continue
      const {x,y}=spot
      used.push({x,y:y-6,rx:wide},{x,y:y+7,rx:wide})
      label(l.name,x,y-6,ink)
      ctx.font=font(11,600)
      label(l.text,x,y+7,magenta)
    }
    for(const t of towns){
      const x=X(v,t),y=Y(v,t)
      if(x<0||y<0||x>w||y>h)continue
      ctx.font=t.sea?'italic '+font(12,500):font(13,700)
      const rx=ctx.measureText(t.name).width/2
      if(x-rx<collar.side||x+rx>w-collar.side||!clear(x,y,rx))continue
      used.push({x,y,rx})
      label(t.name,x,y,t.sea?'#46789a':'#5b4a22')
    }
  }
  /** Meridians, parallels and the black and white border, by minutes. */
  function border(v:View){
    const west=minutesOf({x:v.x-w/2*v.mpp,z:0}).lon,north=minutesOf({x:0,z:v.z-h/2*v.mpp}).lat
    const px=minute.lon/v.mpp,py=minute.lat/v.mpp
    const xOf=(m:number)=>(west-m)*px,yOf=(m:number)=>(north-m)*py
    const every=(p:number)=>[1,2,5,10].find(n=>n*p>=46)??20
    const ex=every(px),ey=every(py)
    const lons:number[]=[],lats:number[]=[]
    for(let m=Math.floor(west);xOf(m)<w;m--)lons.push(m)
    for(let m=Math.floor(north);yOf(m)<h;m--)lats.push(m)
    const {side,top}=collar
    ctx.strokeStyle='#22313c30'
    ctx.lineWidth=1
    ctx.beginPath()
    for(const m of lons)if(m%ex===0){ctx.moveTo(xOf(m),0);ctx.lineTo(xOf(m),h)}
    for(const m of lats)if(m%ey===0){ctx.moveTo(0,yOf(m));ctx.lineTo(w,yOf(m))}
    ctx.stroke()
    ctx.fillStyle='#fffaf0'
    ctx.fillRect(0,0,side,h);ctx.fillRect(w-side,0,side,h)
    ctx.fillRect(0,0,w,top);ctx.fillRect(0,h-top,w,top)
    ctx.save()
    ctx.beginPath()
    ctx.rect(side-6,top,w-2*side+12,h-2*top)
    ctx.rect(side,top-6,w-2*side,h-2*top+12)
    ctx.clip()
    ctx.fillStyle=ink
    for(const m of [lats[0]+1,...lats])if(m%2===0)for(const x of [side-5,w-side])ctx.fillRect(x,yOf(m),5,-py)
    for(const m of [lons[0]+1,...lons])if(m%2===0)for(const y of [top-5,h-top])ctx.fillRect(xOf(m),y,-px,5)
    ctx.restore()
    ctx.strokeStyle=ink
    ctx.strokeRect(side,top,w-2*side,h-2*top)
    ctx.strokeRect(side-5,top-5,w-2*side+10,h-2*top+10)
    // Two tenths of a minute, longer at the half that starts a new minute.
    ctx.beginPath()
    for(const m of [lats[0]+1,...lats])for(let i=0;i<5;i++){
      const y=yOf(m-i/5),l=i?4:8
      if(y<top||y>h-top)continue
      ctx.moveTo(side-5,y);ctx.lineTo(side-5-l,y);ctx.moveTo(w-side+5,y);ctx.lineTo(w-side+5+l,y)
    }
    for(const m of [lons[0]+1,...lons])for(let i=0;i<5;i++){
      const x=xOf(m-i/5),l=i?3:6
      if(x<side||x>w-side)continue
      ctx.moveTo(x,top-5);ctx.lineTo(x,top-5-l);ctx.moveTo(x,h-top+5);ctx.lineTo(x,h-top+5+l)
    }
    ctx.stroke()
    ctx.fillStyle=ink
    ctx.textBaseline='middle'
    ctx.textAlign='center'
    const minutes=(m:number)=>String(((m%60)+60)%60).padStart(2,'0')+"'"
    lats.filter(m=>m%ey===0&&yOf(m)>top+12&&yOf(m)<h-top-12).forEach((m,i)=>{
      for(const x of [(side-13)/2,w-(side-13)/2]){
        ctx.font=font(11.5,700)
        ctx.fillText(minutes(m),x,yOf(m)+(i===0||m%60===0?6:0))
        if(i===0||m%60===0){ctx.font=font(10,600);ctx.fillText(Math.floor(m/60)+'°',x,yOf(m)-6)}
      }
    })
    lons.filter(m=>m%ex===0&&xOf(m)>side+20&&xOf(m)<w-side-20).forEach((m,i)=>{
      ctx.font=font(11,700)
      const text=(i===0||m%60===0?Math.floor(m/60)+'° ':'')+minutes(m)
      for(const y of [6.5,h-6])ctx.fillText(text,xOf(m),y)
    })
  }
  return {
    resize,
    get size(){return {w,h}},
    ctx,X,Y,font,label,shownLights,
    /** Marks the drawing as old: the next one surveys the ground again. */
    stale(){made=undefined},
    /** Real depths where there are any. */
    sound(s:Survey){survey=s;made=undefined},
    chart(v:View,moving:boolean){
      const drawn=made&&{x:w/2+(made.x-v.x)/v.mpp,y:h/2+(made.z-v.z)/v.mpp,k:made.mpp/v.mpp}
      const covers=drawn&&made&&drawn.x<=0&&drawn.y<=0&&drawn.x+made.w*drawn.k>=w&&drawn.y+made.h*drawn.k>=h
      if(!made||!moving&&(!covers||made.mpp!==v.mpp))measure(v)
      const m=made!,k=m.mpp/v.mpp
      ctx.setTransform(ratio,0,0,ratio,0,0)
      ctx.fillStyle='#f8fbfa'
      ctx.fillRect(0,0,w,h)
      ctx.drawImage(sheet,w/2+(m.x-v.x)/v.mpp,h/2+(m.z-v.z)/v.mpp,m.w*k,m.h*k)
      symbols(v)
    },
    border
  }
}
