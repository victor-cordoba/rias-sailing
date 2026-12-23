import * as T from 'three/webgpu'
import {batch} from './deck.ts'

// Gaspar's own wardrobe: an olive field cap, dark glasses, a gold chain
// with his name and a plain black speaker. Every badge and shape is original.
type P=[number,number,number]
const {sin,cos,PI}=Math
const glyph:Record<string,number[]>={G:[14,17,16,23,17,17,14],A:[14,17,17,31,17,17,17],
  S:[15,16,16,14,1,1,30],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17]}

export function nameplate(){
  const w=128,h=40,data=new Uint8Array(w*h*4),word='GASPAR'
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const edge=Math.min(x,y,w-1-x,h-1-y)
    const i=Math.floor((x-11)/18),col=Math.floor((x-11-18*i)/3),row=Math.floor((h-7-y)/4)
    const on=i>=0&&i<6&&col>=0&&col<5&&row>=0&&row<7&&(glyph[word[i]][row]>>(4-col)&1)===1
    const gold=!on&&edge!==2
    data.set(gold?[238,184,82,255]:[38,24,8,255],4*(y*w+x))
  }
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

// Height of the head over a point in plan, from the measured sections.
const profile=[[-1.147,-.025,.119,.11],[-1.104,.004,.135,.148],[-1.043,.021,.16,.188],[-.97,.03,.18,.22],
  [-.87,.035,.202,.245],[-.75,.035,.22,.262],[-.54,.028,.246,.288]]
function skull(x:number,z:number){
  let i=0
  while(i<profile.length-2&&z>profile[i+1][0])i++
  const a=profile[i],b=profile[i+1],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])))
  const [h,w,d]=[1,2,3].map(j=>a[j]+(b[j]-a[j])*t)
  return h+d*Math.sqrt(Math.max(0,1-(x/w)**2))
}

// Where the neck bends: the head is rigid forward of `from`.
export const nape={y:-.15,z:-.5,from:-.72,to:-.3}

// Fitted to the fixed part of the head, forward of the bending peduncle.
export function gasparKit(){
  const kit=new T.Group(),music=new T.Group(),head=new T.Group(),throatline=new T.Group()
  kit.name='Gaspar · gorra, gafas y cadena'
  const cloth=batch(head,0,.94),shiny=batch(head,.25,.09),gold=batch(throatline,1,.24)
  const ring=(n:number,at:(a:number)=>P,flip=false)=>{
    const loop=Array.from({length:n},(_,i)=>at(-i*2*PI/n))
    return flip?loop.reverse():loop
  }
  // The sweatband follows the skull; the crown is squarer and leans forward.
  const olive=0x4b5131,dark=0x30351f
  const crown=(t:number,out=1,drop=0)=>ring(40,a=>{
    const x=.18*out*sin(a),z=-.872+.205*out*cos(a)
    const base=skull(x,z)-.022-drop,top=.392+.045*cos(a)-.02*Math.max(0,cos(a))
    return [x,base+(top-base)*t,z-.012*t]
  })
  cloth.loft([crown(0),crown(.3,1.02),crown(.72,1),crown(.9,.955),crown(1,.86),crown(1.02,.45),crown(1.02,.01)],olive)
  cloth.loft([crown(0,1.02,.004),crown(.02,1.045),crown(.16,1.05),crown(.18,1.02)],dark)
  // One closed section, swept round the front from temple to temple.
  cloth.loft(Array.from({length:25},(_,i):P[]=>{
    const a=(i/24-.5)*PI*.92,reach=.125*Math.max(0,cos(a/.92))**.55
    const at=(out:number,lift:number):P=>{
      const x=(.18+out*.72)*sin(a),z=-.872-(.207+out)*cos(a)
      const root=skull(.18*sin(a),-.872-.205*cos(a))
      return [x,root+.004+lift-out*.2-1.6*x*x*out/.125*.5,z]
    }
    return [at(0,.011),at(reach*.5,.012),at(reach,.008),at(reach+.004,.003),at(reach,-.002),at(reach*.5,0),at(0,0)]
  }),olive)
  cloth.disc(0,.398,-.884,.013,.01,dark)
  // Square dark lenses wrapped round the melon, arms back past the eyes.
  for(const k of [-1,1]){
    const lens=(r:number,z:number)=>ring(28,a=>{
      const q=(v:number)=>Math.sign(v)*Math.abs(v)**.55
      const x=.088+.068*r*q(sin(a)),y=.062+.044*r*q(cos(a))
      return [k*x,y,-1.2+3.5*x*x+z+.35*(y-.062)]
    },k<0)
    shiny.loft([lens(.98,.012),lens(1.08,.01),lens(1.1,-.003),lens(.97,-.01)],0x08090b)
    shiny.loft([lens(.97,-.008),lens(.5,-.012),lens(.01,-.013)],0x10151c)
    shiny.rod([k*.158,.08,-1.11],[k*.19,.078,-1.0],.009,0x08090b)
    shiny.rod([k*.19,.078,-1.0],[k*.212,.066,-.8],.008,0x08090b)
  }
  shiny.rod([-.024,.078,-1.198],[.024,.078,-1.198],.009,0x08090b)
  // Alternate links lie flat and on edge around the throat.
  const n=66,throat=(a:number,out=0):P=>[(.252+out)*sin(a),.031+(.294+out)*cos(a),-.5-.075*cos(a)]
  for(let i=0;i<n;i++){
    const a=i*2*PI/n
    if(Math.abs(a-PI)<.36)continue
    const hang=.022*Math.max(0,-cos(a)),p=throat(a,.006+hang),q=throat(a+2*PI/n*.82,(i%2?.013:.006)+hang)
    gold.rod(p,q,i%2?.0125:.0095,0xe0a83a)
  }
  // Heavy speaker, worn under the flipper only when he comes to say hello.
  const box=batch(music,.1,.55),trim=box,sx=-.47,sy=-.23,sz=-.68
  box.rod([sx,sy,sz-.17],[sx,sy,sz+.17],.125,0x111316)
  for(let i=-6;i<=6;i++)box.rod([sx,sy,sz+i*.024-.003],[sx,sy,sz+i*.024+.003],.1275,0x202327)
  for(const e of [-1,1]){
    trim.rod([sx,sy,sz+e*.168],[sx,sy,sz+e*.186],.126,0x585e64)
    box.rod([sx,sy,sz+e*.184],[sx,sy,sz+e*.189],.106,0x060708)
    trim.rod([sx,sy,sz+e*.188],[sx,sy,sz+e*.193],.052,0x777e85)
    box.rod([sx,sy+.11,sz+e*.13],[sx,sy+.19,sz+e*.11],.013,0x0d0f11)
  }
  box.rod([sx,sy+.19,sz-.11],[sx,sy+.19,sz+.11],.016,0x0d0f11)
  for(const part of [cloth,shiny,gold,box])part.finish()
  const map=nameplate(),plaque=new T.MeshStandardMaterial({map,metalness:.3,roughness:.36,side:T.DoubleSide})
  const plate=new T.Mesh(new T.PlaneGeometry(.28,.0875),plaque)
  plate.name='Placa de Gaspar'
  // Read upright by whoever he rises to greet.
  const [x,y,z]=throat(PI,.04)
  plate.position.set(x,y,z)
  plate.rotation.set(PI/2,0,PI)
  throatline.add(plate)
  kit.add(head,throatline,music)
  music.visible=false
  function nod(angle:number){
    for(const [part,share] of [[head,1],[throatline,.3]] as const){
      const a=angle*share,c=cos(a),n=sin(a)
      part.rotation.x=-a
      part.position.set(0,nape.y-nape.y*c-nape.z*n,nape.z+nape.y*n-nape.z*c)
    }
  }
  return {kit,music,nod,dispose(){
    kit.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      o.geometry.dispose()
      for(const m of [o.material].flat())m.dispose()
    })
    map.dispose()
  }}
}
