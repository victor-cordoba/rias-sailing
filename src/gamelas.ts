import * as T from 'three/webgpu'
import {timber} from './timber.ts'
import {noise} from './noise.ts'
import {coruxoEdge} from './coruxo-site.ts'
import {sandEdge} from './samil-site.ts'

type V=[number,number,number]
type Ground=(x:number,z:number)=>number
type Spot={x:number,z:number,a:number,paint:number,scale:number}
const paint=[
  [0x155a84,0x76bbcf,0x1b3548,0xb2d1d3],
  [0xad392e,0xd8d4b3,0x4a3229,0x9aada3],
  [0x2b746c,0xede0bf,0x283b3b,0x81b4ac],
  [0xe3e0c9,0x256c85,0x96382d,0x759698]
]
const oak=0x956438,ash=0xcda070,shade=0x513828,tar=0x302e28,rope=0xa88a56
const sides=[-1,1]

// Fibres running fore and aft, lighter streaks of old paint, darker
// rubbed edges. A single small linear albedo map for all three beaches.
function patina(){
  const w=384,h=128,bytes=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const v=j+3.25*noise(i*.018,j*.036)
    const grain=noise(i/17,v*.69),chip=noise(i/3.1,j*.61)
    const rubbing=noise(i*.031,j*.076)
    const wear=grain>.68&&chip>.57||chip>.87?.28:0
    const light=Math.max(.34,Math.min(1,.54+grain*.23+chip*.13+rubbing*.28-wear))
    const k=(j*w+i)*4
    bytes[k]=Math.round(255*light)
    bytes[k+1]=Math.round(255*light*(1-wear*.18))
    bytes[k+2]=Math.round(255*light*(1-wear*.39))
    bytes[k+3]=255
  }
  const map=new T.DataTexture(bytes,w,h)
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
const spots:Spot[][]=[
  [[-4909,25,-.28,0],[-4901,31,.04,1],[-4896,29,-.33,3],[-4848,30,-.19,2],[-4839,26,-.53,0]]
    .map(([x,offset,a,paint])=>({x,z:coruxoEdge(x)+offset,a,paint,scale:1})),
  [{x:-5031,z:4966,a:-.53,paint:3,scale:1}],
  [[3411,40,1.67,3],[3418,37,1.38,0]]
    .map(([z,d,a,paint])=>({x:sandEdge(z)+d,z,a,paint,scale:.88}))
]

// The full-size hull follows the registered dimensions of a gamela
// coruxeira (4.50 × 1.65 × 0.58 m). Flat bottom, no keel. The sheer,
// flare, rake, oars and colours are original interpretations.
function shape(t:number,u:number,f:number,lip=0):V{
  const h=.58+.088*t*t-.036*t*t*t
  const beam=.808-.30*t*t+.092*t*t*t-(1-f)*.259
  return [u*(beam+lip),h*f,2.25*t-(1-f)*(.24-.075*t)*t*t*t]
}
function boat(kit:ReturnType<typeof timber>,style:number,detail:boolean){
  const {face,strip,box,spar}=kit
  const [hull,rail,base,liner]=paint[style]
  const n=detail?10:4
  const row=(u:number,f:number,lip=0)=>Array.from({length:n+1},(_,i)=>shape(2*i/n-1,u,f,lip))
  // Seams between the longitudinal floor boards and the two end boards.
  strip(row(-1,0),row(1,0),base)
  for(const s of sides){
    strip(row(s,0),row(s,.22),base)
    strip(row(s,.22),row(s,.9),hull)
    strip(row(s,.9),row(s,1,.017),rail)
    strip(row(s,1,.017),row(s,1,-.052),rail)
    strip(row(s,.99,-.033),row(s,.055,-.033),liner)
    face(shape(s,-1,0),shape(s,1,0),shape(s,1,1),shape(s,-1,1),hull)
    if(!detail)continue
    for(const f of [.245,.582,.89])strip(row(s,f,.003),row(s,f+.013,.003),f===.245?rail:base)
    strip(row(s,.864,.016),row(s,.91,.016),rail)
    strip(row(s,.864,.016),row(s,.864),base)
    strip(row(s,.461,-.062),row(s,.51,-.061),shade)
    // Thin paint at the ends and the heads of the fastenings.
    for(const t of [-.96,-.76,-.54,-.24,.03,.29,.54,.76,.96]){
      const v=(t:number,f:number)=>shape(t,s,f,.006)
      for(const y of [.31,.795]){
        face(v(t-.004,y),v(t+.004,y),v(t+.004,y+.025),v(t-.004,y+.025),tar)
        if(style===0||style===2){
          face(v(t-.003,y+.026),v(t+.004,y+.026),v(t+.004,y+.035),v(t-.003,y+.035),oak)
        }
      }
    }
    for(const t of [-.76,-.54,-.24,.03,.29,.54,.76]){
      const a=shape(t,s,.064,-.042),b=shape(t,s,.962,-.042)
      spar([a,b],[.029,.026],oak,4,true)
    }
    const z=s*2.25
    box(0,shape(s,1,1)[1]-.02,z-s*.04,2*shape(s,1,1)[0],.04,.08,rail)
  }
  const seats=[-.59,.04,.62]
  for(const t of seats){
    const [w,y,z]=shape(t,1,.55,-.032)
    box(0,y,z,2*w,.047,.218,style%2===0?rail:ash)
    if(detail)for(const k of sides){
      const x=k*(w-.066)
      box(x*.86,y/2,z,.041,y,.078,oak)
      box(x,y+.024,z,.022,.003,.023,tar)
    }
  }
  if(!detail)return
  for(let i=-4;i<=4;i++){
    const lo=(i-.48)/4.5,hi=(i+.48)/4.5
    strip(row(lo,.056,-.029),row(hi,.056,-.029),i%2?0x967c5c:0xab8a61)
  }
  // Sole bearers, thole pins and a pair of oars with flattened blades.
  for(const t of [-.78,-.4,-.15,.24,.49,.76]){
    const [w,y,z]=shape(t,1,.096,-.04)
    box(0,y,z,w*2,.038,.053,shade)
  }
  for(const k of sides){
    const [x,y,z]=shape(-.12,k,1,-.019)
    box(x,y+.022,z,.093,.043,.198,oak)
    spar([[x,y+.03,z],[x,y+.153,z]],[.016,.014],tar,6,true)
    const p=(t:number,dx=0):V=>[k*.148+(style%2?-.139:.142)*t+dx,.392-.004*t,t]
    spar([p(-1.34),p(-1.17),p(-1.15),p(.38),p(.66),p(.88)],
      [.018,.017,.029,.03,.026,.025],ash,6,true)
    spar([p(-.36),p(-.15)],[.034,.033],shade,6)
    for(const s of sides){
      const a=(t:number,w:number):V=>p(t,s*w)
      face(p(.78),p(1.48),a(1.48,.065),a(1.04,.08),ash)
      face(p(1.48),p(1.58),a(1.58,.06),a(1.48,.065),hull)
    }
  }
  // Painter secured through the end board. Most of the boats are
  // secured to a small peg on the dry sand, the others are hauled high.
  if(style!==1){
    const q:V=[-.12,.51,-2.164]
    const side=style===2?-1:1
    const axis:V=[.39*side,.024,-3.18]
    const path:V[]=[q,[-.104,.48,-2.214],[-.083,.418,-2.269],[-.064,.303,-2.32],
      [-.037,.168,-2.384],[0,.091,-2.443],[.053*side,.045,-2.54],[.214*side,.038,-2.808],axis]
    spar(path,path.map((_,i)=>i<4?.014:.012),rope,7)
    spar([[axis[0],-.081,axis[2]],[axis[0]-.031,.151,axis[2]+.026]],[.033,.029],shade,6,true)
    spar([[-.156,.51,-2.138],[-.143,.51,-2.19],[-.095,.51,-2.19],[-.081,.51,-2.138]],
      [.011,.011,.011,.011],tar,6)
  }
  // A short coil on the forward thwart.
  let prev:V|undefined
  for(let i=0;i<=36;i++){
    const a=Math.PI*i/6,r=.067+.0011*i
    const p:V=[.35+Math.cos(a)*r,.373+i*.00024,-1.28+.74*r*Math.sin(a)]
    if(prev)spar([prev,p],[.006,.006],rope,4)
    prev=p
  }
}

type Frame=(v:V)=>V
function rest({x,z,a,scale}:Spot,height:Ground):Frame|undefined{
  const ca=Math.cos(a)*scale,sa=Math.sin(a)*scale
  // Fit a rigid bottom to this patch of sand. Never bend the hull over
  // individual vertices or let it float if a terrain tile is revised.
  const upX=(height(x+1,z)-height(x-1,z))*.5,upZ=(height(x,z+1)-height(x,z-1))*.5
  let y=height(x,z)
  const at=([u,h,v]:V):V=>{
    const dx=u*ca+v*sa,dz=v*ca-u*sa
    return [x+dx,y+h*scale+upX*dx+upZ*dz,z+dz]
  }
  let lo=Infinity,hi=-Infinity
  for(const t of [-1,-.5,0,.5,1])for(const s of [-1,0,1]){
    const [px,py,pz]=at(shape(t,s,0)),land=height(px,pz)
    if(!Number.isFinite(land)||land<1.55)return
    hi=Math.max(hi,land-py)
    lo=Math.min(lo,land-py)
  }
  if(hi-lo>.098)return
  y+=lo-.012
  return at
}

function shadow(frames:Frame[],height:Ground){
  const xyz:number[]=[],rgba:number[]=[],idx:number[]=[]
  for(const at of frames){
    const start=rgba.length/4
    for(let j=0;j<=12;j++)for(let i=0;i<=8;i++){
      const s=i/4-1,t=j/6-1
      const [x,,z]=at([s*1.18-.09,0,t*2.77+.04])
      const u=s/(1-.38*t*t),r=Math.min(1,u*u+.92*t*t*t*t)
      xyz.push(x,height(x,z)+.023,z)
      rgba.push(.043,.029,.021,.85*(1-r)**2)
      const k=start+9*j+i
      if(i*j>0)idx.push(k-10,k-1,k-9,k-9,k-1,k)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  return g.setIndex(idx)
}

export function varadoiro(group:T.Group,height:Ground){
  const wood=new T.MeshStandardMaterial({roughness:.84,side:T.DoubleSide,vertexColors:true,map:patina()})
  const dark=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
  const batches=spots.map((list,i)=>{
    const name='Varadoiro · '+['A Fontaíña','O Baluarte','Samil'][i]
    let frames:{at:Frame,spot:Spot}[]|undefined
    let near:T.Mesh|undefined,far:T.Mesh|undefined,ao:T.Mesh|undefined
    function mesh(detail:boolean){
      const kit=timber(detail,([x,y,z])=>[z/2.12+x*.11,(y+.32*x)*1.89])
      for(const {at,spot} of frames!){
        kit.place(at)
        boat(kit,spot.paint,detail)
      }
      const result=new T.Mesh(kit.finish(),wood)
      result.name=name+(detail?' · remos':' · perfil')
      result.userData.boats=frames!.length
      group.add(result)
      return result
    }
    return (x:number,z:number,zoom:number)=>{
      const {x:cx,z:cz}=list[0]
      const d=Math.hypot(x-cx,z-cz)
      const visible=d<650*zoom,close=d<155*zoom+(list.length>2?74:0)
      if(visible){
        if(!frames)frames=list.flatMap(spot=>{
          const at=rest(spot,height)
          return at?[{at,spot}]:[]
        })
        if(!frames.length)return
        if(close&&!near)near=mesh(true)
        if(!close&&!far)far=mesh(false)
        if(!ao){
          ao=new T.Mesh(shadow(frames.map(f=>f.at),height),dark)
          ao.name=name+' · contacto'
          group.add(ao)
        }
      }
      if(near)near.visible=visible&&close
      if(far)far.visible=visible&&!close
      if(ao)ao.visible=visible
    }
  })
  return (x:number,z:number,zoom:boolean,inland:boolean)=>{
    for(const [i,update] of batches.entries())update(x,z,i<2&&!inland?0:zoom?3:1)
  }
}
