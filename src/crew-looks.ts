import * as T from 'three/webgpu'
import {color,float,materialOpacity,mix,mx_noise_float,positionLocal,positionWorld,pow,sin,smoothstep,texture,time,uniform,uv,vec2,vec3} from 'three/tsl'
import {signRows} from './crew-sign.ts'

// Five ways to stand a name behind each sailor, to compare them side by side
// with ?estilo=1…5. Only the chosen one stays.
export type Sign={object:T.Object3D,update(since:number,lit:number):void,dispose():void}
export type Look={
  // Top of the picture in metres, how much width it needs, and how far the
  // person stands from the middle.
  top(i:number):number,wide:number,aside:number,boat:boolean,
  sign(i:number,name:string,x:number):Sign,
}
export const lookNumber=()=>Number(new URLSearchParams(location.search).get('estilo'))||0
const PAPER='#fff6e8',AMBER='#ffb139',NAVY='#0d263e',CORAL='#d74b26'
const px=640
// Gaspar floats lower than the people stand.
const drop=(name:string)=>/gaspar/i.test(name)?.52:0
const clean=(c:ReturnType<typeof vec3>)=>pow(c,vec3(1.3)).mul(2)

type Line={word:string,lead:string,y:number,h:number,ink:string}
type Pen=CanvasRenderingContext2D
// Letters stretched to an exact box, in metres from the bottom left corner.
function stretch(pen:Pen,font:string,word:string,x:number,y:number,w:number,h:number,paint:(pen:Pen,scale:number)=>void){
  pen.save()
  pen.font=font
  const m=pen.measureText(word),cap=pen.measureText('H').actualBoundingBoxAscent
  const sx=w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),sy=h/cap
  pen.translate(x+m.actualBoundingBoxLeft*sx,y)
  pen.scale(sx,sy)
  paint(pen,Math.sqrt(sx*sy))
  pen.restore()
}
function sheet(w:number,h:number,draw:(pen:Pen,s:number)=>void){
  const canvas=document.createElement('canvas'),s=px*Math.min(1,2.4/w)
  canvas.width=Math.round(w*s)
  canvas.height=Math.round(h*s)
  const pen=canvas.getContext('2d')!
  pen.lineJoin='round'
  draw(pen,s)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
// Rows from the top down inside a box of w × h metres.
function board(name:string,font:string,w:number,h:number,o:{inks?:string[],edge?:string,block?:number,gap?:number,rows?:number[],small?:number,holes?:boolean}={}){
  const words=signRows(name),{inks=[PAPER,AMBER],edge=NAVY,block=0,gap=.07,small=.13}=o,pad=.05
  const share=o.rows&&words.length===2?o.rows:words.map(()=>1),sum=share.reduce((a,b)=>a+b)
  return sheet(w,h,(pen,s)=>{
    let y=pad
    // An accent needs its own room above the first row.
    const hat=Math.max(/[ÁÉÍÓÚ]/.test(words[0].word)?.16*h/words.length:0,words[0].lead?small*.7:0),free=h-2*pad-hat-gap*(words.length-1)-block
    words.forEach(({word,lead},i)=>{
      const tall=free*share[i]/sum,base=y+(i?0:hat)+tall,ink=inks[words.length===1||i?1:0]
      const paint=(dx:number,dy:number,fill:string,line:number)=>stretch(pen,font,word,(pad+dx)*s,(base+dy)*s,(w-2*pad-block)*s,tall*s,(p,k)=>{
        p.fillStyle=p.strokeStyle=fill
        if(line){p.lineWidth=line*s/k;p.strokeText(word,0,0)}
        p.fillText(word,0,0)
      })
      if(block)for(let k=8;k>=0;k--)paint(block*k/8,block*k/8,edge,.03)
      paint(0,0,ink,0)
      if(lead){
        pen.save()
        pen.font=font
        const cap=pen.measureText('H').actualBoundingBoxAscent,k=small*s/cap,wide=pen.measureText(lead).width*k
        pen.translate((pad+.005)*s,(base-tall+small*.35)*s)
        pen.rotate(-.06)
        pen.fillStyle=CORAL
        // On the wall of windows the tag is wall again, and its letters a hole.
        if(o.holes)pen.globalCompositeOperation='destination-out'
        pen.fillRect(-.03*s,-(small+.035)*s,wide+.06*s,(small+.07)*s)
        pen.globalCompositeOperation='source-over'
        pen.scale(k,k)
        pen.fillStyle=PAPER
        pen.fillText(lead,0,0)
        pen.restore()
      }
      y=base+gap
    })
  })
}
const spring=(t:number,speed=9,ring=13)=>t<=0?0:1-Math.exp(-t*speed)*Math.cos(t*ring)
const ease=(t:number)=>T.MathUtils.smootherstep(t,0,1)
const flat=(map:T.Texture)=>{
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false,side:T.DoubleSide}),ink=texture(map)
  material.colorNode=clean(ink.rgb as unknown as ReturnType<typeof vec3>)
  material.opacityNode=ink.a.mul(materialOpacity)
  return material
}
const dispose=(o:T.Object3D,...maps:T.Texture[])=>()=>{
  o.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();(m.material as T.Material).dispose()}})
  maps.forEach(m=>m.dispose())
}

// 1 · Marejada: very tall letters that ride the swell.
const surge:Look={
  top:()=>2.72,wide:1.62,aside:0,boat:false,
  sign(_,name,x){
    const w=1.72,h=1.52,map=board(name,'400 200px Anton',w,h,{gap:.10,rows:[1,1.1],block:.022}),material=flat(map)
    const born=uniform(0),p=positionLocal,phase=p.x.mul(5.2)
    material.positionNode=p.add(vec3(0,sin(phase.add(time.mul(1.7))).mul(.045).add(sin(phase.mul(.45).sub(time.mul(1.1))).mul(.03))
      .sub(born.oneMinus().mul(smoothstep(0,1,p.x.div(w).add(.5)).mul(.9).add(.5))),0))
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h,48,1),material)
    mesh.position.set(x+.04,1.22+h/2-drop(name),-.95)
    mesh.renderOrder=2
    return {object:mesh,update(t,lit){born.value=spring(t+.05,6,9);material.opacity=lit},dispose:dispose(mesh,map)}
  }
}

// 2 · Islas: thick letters standing in the ría like islands, with their
// reflection on the water.
const islands:Look={
  top:()=>2.42,wide:1.66,aside:0,boat:false,
  sign(_,name,x){
    const group=new T.Group(),words=signRows(name),maps:T.Texture[]=[],fades:T.Material[]=[]
    group.position.set(x+.17,-.46,-6.2)
    const w=2.72
    words.forEach(({word,lead},i)=>{
      const back=words.length===2&&!i,h=words.length===2?(back?1.20:1.42):2.15,z=back?-1.5:0,y=back?1.72:0
      const map=board((lead?lead+' ':'')+word,'900 200px Unbounded',w,h+(/[Á]/.test(word)?.2:0),{inks:back?[PAPER,PAPER]:[AMBER,AMBER],small:.20}),tall=h+(/[Á]/.test(word)?.2:0)
      maps.push(map)
      // Slices one behind another make the thickness.
      for(let k=0;k<12;k++){
        const m=flat(map),front=k===0
        if(!front)m.colorNode=clean(mix(color(back?0x6e8ea0:0xb5481f),color(back?0x24445a:0x6b2a1c),float(k/11)) as unknown as ReturnType<typeof vec3>)
        m.depthWrite=true;m.alphaTest=.45
        const o=new T.Mesh(new T.PlaneGeometry(w,tall),m)
        o.position.set(.018*k,y+tall/2+.002*k,z-.05*k)
        o.renderOrder=3
        group.add(o);fades.push(m)
      }
      if(!back||words.length===1){
        const m=flat(map),ink=texture(map,uv().add(vec2(sin(uv().y.mul(70).add(time.mul(2.4))).mul(.008),0)))
        m.colorNode=clean(ink.rgb as unknown as ReturnType<typeof vec3>).mul(.72)
        m.opacityNode=ink.a.mul(smoothstep(.02,.95,uv().y.oneMinus()).oneMinus()).mul(mx_noise_float(vec3(uv().x.mul(26),uv().y.mul(90),time)).mul(.5).add(.55)).mul(materialOpacity).mul(.7)
        const o=new T.Mesh(new T.PlaneGeometry(w,3.8).rotateX(Math.PI/2),m)
        o.position.set(.05,.03,1.95)
        o.renderOrder=2
        group.add(o);fades.push(m)
      }
    })
    return {object:group,update(t,lit){const r=spring(t+.05,5,7);group.position.y=-.46-2.6*(1-r);for(const m of fades)m.opacity=lit},dispose:dispose(group,...maps)}
  }
}

// 3 · Ventanas: a coral wall across the whole ría, and the letters are holes.
const windows:Look={
  top:()=>2.60,wide:1.62,aside:0,boat:false,
  sign(_,name,x){
    const w=1.66,h=1.62,map=board(name,'400 200px "Gasoek One"',w,h,{gap:.10,rows:[1,1.15],small:.13,inks:[PAPER,PAPER],holes:true})
    const m=new T.MeshBasicNodeMaterial({transparent:true,fog:false}),open=uniform(0)
    const p=positionWorld.xy,at=vec2(p.x.sub(x+.06-w/2).div(w),p.y.sub(1.02-drop(name)).div(h))
    const inside=smoothstep(0,.002,at.x).mul(smoothstep(0,.002,at.x.oneMinus())).mul(smoothstep(0,.002,at.y)).mul(smoothstep(0,.002,at.y.oneMinus()))
    // Each letter grows from its own middle line.
    const slot=at.y.sub(.5).div(open.max(.001)).add(.5),hole=(dx:number,dy:number)=>texture(map,vec2(at.x.add(dx),slot.add(dy))).a.mul(inside).mul(smoothstep(0,.02,open))
    const cut=hole(0,0),lip=hole(.016,-.016).max(hole(.008,-.008))
    m.colorNode=clean(mix(mix(color(0xd74b26),color(0xe25a2f),smoothstep(-1,2.8,p.y)),color(0x7a2412),lip) as unknown as ReturnType<typeof vec3>)
    m.opacityNode=cut.oneMinus()
    m.alphaTest=.02
    const mesh=new T.Mesh(new T.PlaneGeometry(40,12),m)
    mesh.position.set(x,2,-1.5)
    mesh.renderOrder=2
    return {object:mesh,update(t,lit){open.value=Math.min(1.06,spring(t-.02,8,10))*Math.max(0,lit-.31)/.69},dispose:dispose(mesh,map)}
  }
}

// 4 · Regata: slanted bands and an oblique name that slams in from both sides.
const race:Look={
  top:()=>2.50,wide:1.62,aside:0,boat:false,
  sign(_,name,x){
    const group=new T.Group(),words=signRows(name),two=words.length===2,maps:T.Texture[]=[],fades:T.Material[]=[],runs:{o:T.Object3D,from:number,late:number,x:number}[]=[]
    const band=(y:number,h:number,ink:number,from:number,late:number,z:number,ribs=0)=>{
      const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false})
      const rib=smoothstep(.80,.82,sin(positionLocal.x.mul(9).add(positionLocal.y.mul(9)).sub(time.mul(5)))).mul(ribs)
      m.colorNode=clean(mix(color(ink),color(0xfff6e8),rib) as unknown as ReturnType<typeof vec3>)
      const o=new T.Mesh(new T.PlaneGeometry(7,h),m)
      o.position.set(0,y,z);o.renderOrder=2
      group.add(o);fades.push(m);runs.push({o,from,late,x:0})
    }
    const word=(l:{word:string,lead:string},y:number,h:number,ink:string,from:number,late:number)=>{
      const w=1.62,tall=h+(/Á/.test(l.word)?.17:0)
      const map=board((l.lead?l.lead+' ':'')+l.word,'italic 900 200px Kanit',w,tall+.06,{inks:[ink,ink],block:.026,edge:ink===NAVY?PAPER:NAVY,small:.12})
      const m=flat(map),o=new T.Mesh(new T.PlaneGeometry(w,tall+.06),m)
      o.position.set(0,y+(tall-h)/2,.03);o.renderOrder=4
      maps.push(map);group.add(o);fades.push(m);runs.push({o,from,late,x:0})
    }
    if(two){
      band(.36,.70,0xd74b26,-7,0,-.04,.10);band(-.30,.70,0xffb139,7,.06,-.05,.16);band(-.72,.10,0x0d263e,-7,.12,-.03);band(.78,.09,0x0d263e,7,.12,-.03)
      word(words[0],.34,.50,PAPER,-4,.10);word(words[1],-.31,.52,NAVY,4,.17)
    }else{
      band(0,1.0,0xd74b26,-7,0,-.04,.10);band(-.62,.18,0xffb139,7,.06,-.05,.3);band(.60,.14,0x0d263e,7,.12,-.03)
      word(words[0],-.01,.74,PAPER,-4,.10)
    }
    group.position.set(x+.04,(two?1.88:1.92)-drop(name),-.95)
    group.rotation.z=.13
    return {object:group,update(t,lit){
      for(const r of runs)r.o.position.x=r.from*(1-spring((t+.12-r.late)*1.5,7,6))
      for(const m of fades)m.opacity=lit
    },dispose:dispose(group,...maps)}
  }
}

// 5 · Anillo: the name spins round the person, in front and behind, and comes
// to rest at the legs, well below the face.
const ring:Look={
  top:()=>2.24,wide:1.86,aside:0,boat:true,
  sign(_,name,x){
    const group=new T.Group(),spin=new T.Group(),r=.92,two=signRows(name).length===2,h=two?.66:.46
    const w=Math.PI*r*.58,face=board(name,'400 200px "Bowlby One"',w,h,{gap:.05,small:.10,block:.022})
    const maps=[face],fades:T.Material[]=[]
    for(const side of [0,1])for(const inner of [false,true]){
      const m=flat(face)
      m.side=inner?T.BackSide:T.FrontSide
      m.depthWrite=true;m.alphaTest=.4
      const g=new T.CylinderGeometry(r,r,h,48,1,true,-w/r/2+side*Math.PI,w/r)
      if(inner){const u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setX(k,1-u.getX(k))}
      const o=new T.Mesh(g,m)
      o.renderOrder=3
      spin.add(o);fades.push(m)
    }
    for(const y of [-h/2-.045,h/2+.045]){
      const m=new T.MeshBasicNodeMaterial({transparent:true,fog:false});m.colorNode=clean(color(0xd74b26) as unknown as ReturnType<typeof vec3>)
      const o=new T.Mesh(new T.TorusGeometry(r,.014,8,96).rotateX(Math.PI/2),m)
      o.position.y=y;o.renderOrder=3
      spin.add(o);fades.push(m)
    }
    group.add(spin)
    const low=/gaspar/i.test(name)
    group.position.set(x,low?.42:1.10,low?.35:0)
    group.rotation.x=.52
    return {object:group,update(t,lit){
      const s=ease(Math.min(1,Math.max(0,t+.1)/1.5)),grow=Math.min(1.04,spring(t+.1,7,8))
      spin.rotation.y=-3*Math.PI*(1-s)+(t<8?.10*Math.sin(Math.max(0,t-1.5)*1.1):0)
      group.scale.setScalar(Math.max(.01,grow))
      for(const m of fades)m.opacity=lit
    },dispose:dispose(group,...maps)}
  }
}
export const looks:(Look|undefined)[]=[undefined,surge,islands,windows,race,ring]
