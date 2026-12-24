// Seafront of Baiona, traced on the 2023 photograph of the Xunta at 0.5 m to
// the pixel, from A Ribeira beach to Santa Marta. The level is that of its
// 2 m relief. Metres in the game grid; the sea is on the left hand.
type Point=[number,number]
const trace=(list:Point[]):Point[]=>list.map(([u,v])=>[u/2-10050,v/2+13500])
export const paseoLevel=3.8
/** Edge of the water, round the fishing quay and the boatyard. */
export const paseoShore=trace([[55,375],[200,535],[300,645],[390,740],[500,737],[620,768],[525,850],[590,910],[740,1000],
  [750,950],[825,905],[890,895],[935,965],[928,1010],[872,1082],[960,1145],[1060,1265],[1210,1440],[1330,1590],[1440,1720],[1500,1770],[1600,1810],[1760,1870]])
/** Sea edge of the walk itself, which passes behind both of them. */
export const paseoWalk=trace([[55,375],[200,535],[300,645],[390,740],[440,790],[525,850],[590,910],[740,1000],[872,1082],
  [960,1145],[1060,1265],[1210,1440],[1330,1590],[1440,1720],[1500,1770],[1600,1810],[1760,1870]])
/** Along the walk: the row of flagpoles faces the bay of the caravel. */
export const paseoFlags=[0,3] as const,paseoYards=[[3,5],[7,8]] as const
export const paseoYardEdges=[[3,6],[8,14]] as const

const hinterland=trace([[1800,2100],[-300,2100],[-300,150]])
const town=[...paseoWalk,...hinterland],made=[...paseoShore,...hinterland]
function within(closed:Point[],x:number,z:number){
  let inside=false
  for(let i=0,j=closed.length-1;i<closed.length;j=i++){
    const [a,b]=closed[i],[c,d]=closed[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside
}
/** Signed distance inland from the edge, and how far past its two ends. */
export function paseoEdge(x:number,z:number,line=paseoShore){
  let best=Infinity,past=0
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],[c,d]=line[i],l=Math.hypot(c-a,d-b)
    const t=((x-a)*(c-a)+(z-b)*(d-b))/l,k=Math.max(0,Math.min(l,t)),gap=Math.hypot(a+(c-a)*k/l-x,b+(d-b)*k/l-z)
    if(gap<best){
      best=gap
      past=i===1&&t<0?-t:i===line.length-1&&t>l?t-l:0
    }
  }
  return {inland:within(line===paseoShore?made:town,x,z)?best:-best,past}
}
const smooth=(x:number,a:number,b:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
/** Ground of the seafront: level behind the wall, open water before it. */
export function paseoSurface(x:number,z:number,original:number){
  if(x< -10110||x> -9040||z<13600||z>14560)return original
  const {inland:d,past}=paseoEdge(x,z),weight=1-smooth(past,0,34)
  const back=paseoEdge(x,z,paseoWalk).inland
  if(!weight||d< -70||back>56)return original
  const level=paseoLevel-.16
  const flat=d<7?Math.min(original,-2.5):level+(Math.max(level,original)-level)*smooth(back,24,56)
  const own=d<0?flat+(original-flat)*smooth(-d,46,70):flat
  return original+(own-original)*weight
}
type Side='west'|'east'|'north'|'south'
/** Three grids that meet edge to edge where two tiles do. */
export const paseoGrids:{x0:number,z0:number,east:number,south:number,joints:Side[]}[]=[
  {x0:-10048,z0:13632,east:-9760,south:13824,joints:['south']},
  {x0:-10048,z0:13824,east:-9728,south:14528,joints:['north','east']},
  {x0:-9728,z0:13856,east:-9120,south:14528,joints:['west']}
]
