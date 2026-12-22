import {coruxoSurface,coruxoSand} from './coruxo-site.ts'

// O Vao, Coruxo. North edge and extent of the light sand estimated from
// the 10 m PNOA image at 32 m intervals. Blend into the 32 m DTM on both
// headlands. The transverse shape is for the game, not a sounding.
export const vaoGrid={x0:-5600,z0:4352,east:-4448,south:5408}
export const vaoWatch={name:'O Vao · Coruxo',x:-5120,z:4688,course:302,look:209}
const west=-5584
const edge=[5115,5113,5111,5105,5092,5081,5076,5069,5063,5059,5055,5047,5041,5033,5017,4999,4974,4956]
const band=[113,128,121,119,123,126,128,126,121,109,93,88,92,94,93,88,65,50]

function smooth(v:number){
  const t=Math.min(1,Math.max(0,v))
  return t*t*(3-2*t)
}
function at(a:number[],x:number){
  const t=Math.max(0,Math.min(a.length-1,(x-west)/32))
  const i=Math.min(a.length-2,Math.floor(t)),f=t-i
  const u=a[Math.max(0,i-1)],v=a[i],w=a[i+1],r=a[Math.min(a.length-1,i+2)]
  return v+.5*f*((w-u)+f*(2*u-5*v+4*w-r+f*(3*(v-w)+r-u)))
}
export const vaoEdge=(x:number)=>at(edge,x)
export const vaoWidth=(x:number)=>at(band,x)
export const vaoCrest=(x:number)=>4.68+.19*Math.cos((x+5352)*.047)
export const vaoFade=(x:number)=>smooth(Math.min(x+5592,-5056-x)/52)
export const vaoMark={x:-5360,z:vaoEdge(-5360)+vaoWidth(-5360)-6,y:6.07}

export function vaoSurface(x:number,z:number,original:number){
  if(x> -5056)return coruxoSurface(x,z,original)
  const fade=vaoFade(x)
  if(!fade)return original
  const d=z-vaoEdge(x),width=vaoWidth(x)
  const gain=fade*smooth((d+72)/30)*smooth((width+52-d)/52)
  if(!gain)return original
  const beach=d/width*vaoCrest(x)
  // A pair of low dunes above the tide line, with paths through them.
  const t=d/width
  const ridge=1.45*Math.exp(-(((t-.93)/.13)**2))+.46*Math.exp(-(((t-1.14)/.11)**2))
  const opening=smooth((Math.abs(Math.sin((x+5360)*Math.PI/134))-.055)/.34)
  const rise=beach+ridge*opening*(.83+.17*Math.sin(x*.099))+
    .062*Math.sin(d*.209+x*.057)*smooth((d-27)/38)
  return original+(rise-original)*gain
}

export function vaoSand(x:number,z:number,y:number){
  if(x> -5056)return coruxoSand(x,z,y)
  if(y>7.8||x<=-5592||x>=-5056)return 0
  const d=z-vaoEdge(x)
  return vaoFade(x)*smooth((d+24)/14)*smooth((vaoWidth(x)+12-d)/24)*smooth((7.8-y)/1.56)
}

// Ground tint for marram and other dry plants. It remains when the
// individual leaves disappear with distance. Leave paths in pale sand.
export function vaoDune(x:number,z:number,y:number){
  if(y<2.8||x<=-5592||x>=-5056)return 0
  const d=z-vaoEdge(x)-vaoWidth(x)
  const path=smooth((Math.abs(Math.sin((x+5360)*Math.PI/134))-.065)/.23)
  const bands=smooth((d+27+3*Math.cos(x*.31))/19)*smooth((22-d)/14)
  return vaoFade(x)*path*bands*(.65+.24*Math.cos(x*.133+z*.18))
}
