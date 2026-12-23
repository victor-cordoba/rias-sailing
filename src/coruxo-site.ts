// A Fontaíña to Fechiño. Crossings of the dry sand/rock return on the
// ten metre JGW. The tide in the photo and the rock heights are unknown.
// Cross-sections are scenic. Keep the underlying VIG1 samples intact.
export const coruxoWatch={name:'Coruxo · A Fontaíña',x:-4835,z:4558,course:285,look:182}
export const coruxoMark={x:-4846,z:4935,y:5.9}
const west=-5056
const edge=[
  4956,4947,4938,4911,4841,4820,4819,4856,
  4895,4899,4896,4891,4888,4884,4879,4874,
  4866,4855,4836,4731,4712,4730,4735,4735,
  4733,4732,4729,4728,4729,4728,4726,4722,
  4719,4713,4709,4695,4673,4635,4601,4563
]
const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v)
export function coruxoEdge(x:number){
  const t=Math.max(0,Math.min(edge.length-1,(x-west)/16))
  const i=Math.min(edge.length-2,Math.floor(t)),f=t-i
  const u=edge[Math.max(0,i-1)],v=edge[i],w=edge[i+1],r=edge[Math.min(edge.length-1,i+2)]
  const slope=(a:number,b:number)=>a*b>0?2*a*b/(a+b):0
  const a=slope(v-u,w-v),b=slope(w-v,r-w)
  return v+f*(a+f*(3*(w-v)-2*a-b+f*(a+b-2*(w-v))))
}
export const coruxoWidth=(x:number)=>49+4.4*Math.sin((x+4860)*.035)
export const coruxoCrest=(x:number)=>4.1+.13*Math.sin((x+4816)*.023)
export const coruxoFade=(x:number)=>smooth(Math.min(x+4944,-4760-x)/24)
export function coruxoSurface(x:number,z:number,original:number){
  if(x<=west||x>=-4448||z<4408||z>5104)return original
  const d=z-coruxoEdge(x),fade=smooth(Math.min(x-west,-4448-x)/40)
  const w=fade*smooth((d+104)/38)*smooth((116-d)/60)
  if(!w)return original
  const beach=coruxoFade(x),secondary=smooth(Math.min(x+4720,-4600-x)/25)
  const crag=1-Math.max(beach,secondary)
  const ramp=coruxoCrest(x)/coruxoWidth(x)
  // Limit the new rock shelves to the intertidal fringe to avoid a
  // synthetic ridge inland. Taper the small-scale relief at water level.
  const slope=ramp+crag*(.066+.023*Math.sin(x*.144+z*.14))
  const y=Math.min(d*slope,Math.max(3.8,original)+1.2*crag)
  return original+(y-original)*w
}
export function coruxoSand(x:number,z:number,y:number){
  if(x<=west||x>=-4592||y>6.4)return 0
  const d=z-coruxoEdge(x)
  // Pale sand in the little gap west of the rocks at O Baluarte.
  const cove=smooth((19-Math.abs(x+5030-.25*(z-4965)))/10)*smooth((38-d)/11)
  const cover=Math.max(cove,coruxoFade(x),smooth(Math.min(x+4720,-4600-x)/26))
  return cover*smooth((d+19)/15)*smooth((coruxoWidth(x)+10-d)/18)*smooth((6.4-y)/1.85)
}
