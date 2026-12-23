import * as T from 'three/webgpu'
import {materialOpacity,pow,texture,vec3} from 'three/tsl'

// The name of each sailor in huge letters, standing on the pontoon behind
// them, so a head or a raised hand passes in front.
const px=1024,widest=1.56,tallest=.55,lowest=.27

// Short words ride small over the start of the next one: O CAPITÁN, DO CARALLO.
export function signRows(name:string){
  const rows:{lead:string,word:string}[]=[]
  let lead=''
  for(const word of name.toUpperCase().split(' ')){
    if(word.length<3){lead=word;continue}
    rows.push({lead,word})
    lead=''
  }
  return rows
}
const css=(name:string,otherwise:string)=>getComputedStyle(document.documentElement).getPropertyValue(name).trim()||otherwise

export function crewSign(name:string){
  const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')!
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false})
  // Undo what the tone curve of the scene takes from flat paint.
  const ink=texture(map)
  material.colorNode=pow(ink.rgb,vec3(1.3)).mul(2)
  material.opacityNode=ink.a.mul(materialOpacity)
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material)
  const rows=signRows(name),font=css('--sign-font','italic 800 200px Barlow, Impact, sans-serif')
  const inks=[css('--paper','#fff6e8'),css('--amber','#ffb139')],edge=css('--navy','#0d263e')
  const per=px/widest,rim=.018*per,gap=.05*per
  const sign={mesh,height:.5,width:widest,dispose(){gone=true;mesh.geometry.dispose();material.dispose();map.dispose()}}
  let gone=false
  function paint(){
    pen.font=font
    const lines=rows.map(({lead,word})=>{
      const m=pen.measureText(word),left=m.actualBoundingBoxLeft,w=left+m.actualBoundingBoxRight,h=pen.measureText('H').actualBoundingBoxAscent
      // Every word fills the width; short ones grow until the ceiling.
      const across=(px-4*rim)/w,up=T.MathUtils.clamp(across*h,lowest*per,tallest*per)/h
      const sx=Math.min(across,up*1.22)
      return {lead,word,left,x:(px-w*sx)/2,h:up*h,up,across:sx,hat:Math.max(0,m.actualBoundingBoxAscent-h)*up}
    })
    const leads=lines.map(l=>l.lead?.105*per:0)
    const height=lines.reduce((s,l,i)=>s+l.h+Math.max(l.hat,leads[i])+gap,0)+4*rim
    canvas.width=px
    canvas.height=Math.ceil(height)
    sign.height=canvas.height/per
    pen.lineJoin='round'
    let y=2*rim
    lines.forEach((l,i)=>{
      const ink=inks[lines.length===1||i?1:0],over=Math.max(l.hat,leads[i])
      const write=(word:string,x:number,base:number,sx:number,sy:number,fill:string)=>{
        // A solid block of shade below, as if cut out of thick board.
        for(let k=7;k>=0;k--){
          pen.setTransform(sx,0,0,sy,x+k*rim*.16,base+k*rim*.26)
          pen.font=font
          pen.strokeStyle=pen.fillStyle=edge
          pen.lineWidth=rim*1.5/Math.sqrt(sx*sy)
          pen.strokeText(word,0,0)
        }
        pen.fillStyle=fill
        pen.fillText(word,0,0)
      }
      const base=y+over+l.h
      write(l.word,l.x+l.left*l.across,base,l.across,l.up,ink)
      if(l.lead){
        const k=.1*per/(l.h/l.up)
        write(l.lead,l.x+.4*rim,y+.09*per,k,k,inks[1-inks.indexOf(ink)])
      }
      y=base+gap
    })
    map.needsUpdate=true
  }
  paint()
  // Measure and paint again once the letters arrive: the stand-in is wider.
  if(!document.fonts.check(font))void document.fonts.load(font,name.toUpperCase()).then(()=>{
    if(gone)return
    map.dispose()
    paint()
  },()=>{})
  return sign
}
