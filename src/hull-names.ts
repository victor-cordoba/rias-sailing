import * as T from 'three/webgpu'
import {attribute,mix,normalLocal,positionLocal,smoothstep,texture,vec2} from 'three/tsl'
import type {BoatId} from './fleet.ts'
import mould from './j80-mould.json' with {type:'json'}

// Position in the local hull frame, in metres. Do not put paint on
// the transom, windows, deck, or the inside of a recessed cockpit.
export const lettering={
  j80:{name:mould.mark,font:'Trade Winds',z:2.55,y:.39,w:1.96,h:.32,edge:.92,nx:.75},
  ilca:{name:'Fariña',font:'Kaushan Script',z:.95,y:.084,w:.53,h:.118,edge:.46,nx:.56},
  oceanis:{name:'El Kraken',font:'New Rocker',z:3.95,y:.71,w:1.62,h:.29,edge:1.49,nx:.80}
} as const
type Named=keyof typeof lettering
const decals=new Map<Named,T.Texture>()

let ready:Promise<void[]>|undefined
export function prepareLettering(){
  return ready??=Promise.all(Object.values(lettering).map(async ({font})=>{
    try{
      const face=new FontFace(font,'url("./fonts/'+font.replaceAll(' ','')+'-Regular.ttf")')
      document.fonts.add(await face.load())
    }catch{ /* Each name can fall back independently if its local font is missing. */ }
  }))
}

function vinyl(id:Named){
  const existing=decals.get(id)
  if(existing)return existing
  const canvas=document.createElement('canvas')
  const small=id==='ilca',sport=id==='j80'
  canvas.width=small?512:1024
  canvas.height=small?128:256
  const c=canvas.getContext('2d')!
  c.textAlign='center'
  c.fillStyle='#082940'
  const width=sport?768:canvas.width
  c.save()
  const {font,name}=lettering[id]
  c.font=(sport?176:small?124:248)+'px "'+font+'", serif'
  const {actualBoundingBoxAscent:up,actualBoundingBoxDescent:down,
    actualBoundingBoxLeft:left,actualBoundingBoxRight:right}=c.measureText(name)
  c.translate(width/2,canvas.height/2)
  if(sport){
    c.transform(1,0,-.105,1,0,0)
    c.scale(1,Math.min(1,canvas.height*.82/Math.max(1,up+down)))
    c.fillText(name,0,(up-down)/2,width*.93)
  }else{
    // Fit the actual ink bounds. Preserve the tilde and the outer swashes
    // even if a platform reports different typographic line metrics.
    c.scale(width*.89/Math.max(1,left+right),canvas.height*.82/Math.max(1,up+down))
    c.fillText(name,(left-right)/2,(up-down)/2)
  }
  c.restore()
  if(sport){
    c.textBaseline='middle'
    // The bow number occupies the last quarter of the same atlas.
    c.font='bold 216px sans-serif'
    c.fillText('80',896,139,226)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  decals.set(id,map)
  return map
}

export function identification(id:BoatId){
  const paint=attribute('color','vec3')
  if(id==='cat16')return paint
  const {z,y,w,h,edge,nx}=lettering[id]
  const p=positionLocal
  // Starboard reads towards the bow, port towards the stern.
  const mark=(cz:number,cy:number,width:number,height:number)=>
    vec2(p.z.sub(cz).mul(p.x.sign()).mul(-1/width).add(.5),p.y.sub(cy).div(height).add(.5))
  const stern=mark(z,y,w,h)
  const bow=p.z.lessThan(0)
  const uv=id==='j80'?bow.select(mark(-3.30,.44,.50,.48),stern):stern
  const xy=id==='j80'?vec2(bow.select(uv.x.mul(.25).add(.75),uv.x.mul(.75)),uv.y):uv
  const decal=texture(vinyl(id),xy)
  const delta=uv.sub(.5).abs(),clear=delta.x.max(delta.y)
  const side=smoothstep(nx,nx+.065,normalLocal.x.abs()).mul(smoothstep(edge,edge+.02,p.x.abs()))
  const mask=id==='j80'?bow.select(smoothstep(.14,.18,p.x.abs()).mul(smoothstep(.7,.78,normalLocal.x.abs())),side):side
  return mix(paint,decal.rgb,decal.a.mul(mask).mul(smoothstep(.48,.5,clear).oneMinus()))
}
