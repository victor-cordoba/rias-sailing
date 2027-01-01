// Cala Montjoi and Cala Jóncols, between Roses and Cadaqués, in metres of the
// map of Creus. Plans from the orthophoto of the IGN and heights from the
// LiDAR of the ICGC (scripts/mapas/calas.py); only figures, no drawing. The
// houses with no piece of their own are in calas.json.
export type P=[x:number,z:number]
type Height=(x:number,z:number)=>number
/** The two rectangles of 2 m relief: their houses and trees are their own. */
export const coves=[{name:'montjoi',x:-4928,z:3488,w:1088,d:1056},{name:'joncols',x:-2752,z:3392,w:1024,d:896}] as const
export const inCove=(x:number,z:number)=>coves.some(c=>x>c.x&&x<c.x+c.w&&z>c.z&&z<c.z+c.d)

/** elBulli, over the rocks at the west end of the beach: two tiled wings
 *  towards the sea, the gravel roof of the new hall and its stone mound. */
export const bulli={
  wings:[[[-4811,3862],[-4802.4,3859.6],[-4793.2,3876.2],[-4800.4,3880.5],[-4811,3872]],[[-4802.2,3881.6],[-4793.2,3876.2],[-4784,3893],[-4793.4,3898.6]]] as P[][],
  hall:[[-4828.4,3869.4],[-4813,3869.4],[-4803.4,3880],[-4804,3884],[-4813.4,3891.6],[-4828,3874]] as P[],
  mound:{x:-4839,z:3879,r:6.5}
}
/** Casa del General: the long white house with blue shutters. */
export const general=[[-4797.5,3913],[-4784.6,3917.6],[-4794,3936.5],[-4807.5,3928.8]] as P[]
/** Sea front of the holiday village: white wall, reed shades and awning. */
export const front={
  wall:[[[-4780,3791],[-4729,3745.5]],[[-4705,3740.5],[-4671.5,3714.5]]] as P[][],
  reeds:[{x:-4711.5,z:3740,w:6,d:3.2},{x:-4736,z:3751.5,w:5,d:3}],
  awning:{x:-4695,z:3711,w:7.5,d:6.5}
}
/** Ruined watchtower on the summit that closes Montjoi to the east. */
export const tower={x:-4211,z:3630,r:3.6}
/** Hotel of Jóncols: centre of its plan, half length and depth, and the way
 *  its front looks, towards the beach. */
export const hotel={x:-2629.2,z:3463.2,half:15.7,deep:7.2,front:[.619,.785] as P}
/** White boathouse at the head of the beach of Jóncols. */
export const boathouse=[[-2618,3566],[-2611,3558],[-2605,3562.2],[-2612,3570.6]] as P[]
export const gardens:P[][]=[[[-2626,3573],[-2618.6,3565]],[[-2609,3553],[-2589,3530],[-2574,3516]]]
export const cypresses:[number,number,number][]=[[-4806,3722,9],[-4800,3728,11],[-4768,3744,10],[-4838,3852,8],[-4846,3902,9],[-2667,3500,9],[-2664,3502,10],[-2661,3503,8]]

/** Yellow buoys that keep boats off the bathers, each row along its beach. */
const rows:{line:P[],step:number}[]=[
  {line:[[-4738,3896],[-4690,3852],[-4636,3820],[-4580,3800],[-4530,3790]],step:25},
  {line:[[-2545,3668],[-2512,3614],[-2470,3576],[-2436,3566]],step:22}]
function along(line:readonly P[],step:number){
  const out:P[]=[]
  let rest=0
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(let u=rest;u<l;u+=step){out.push([a[0]+(b[0]-a[0])*u/l,a[1]+(b[1]-a[1])*u/l]);rest=u+step-l}
    if(rest<0||l<=rest)rest=Math.max(0,rest)
  }
  return out
}
export const buoys=rows.flatMap(r=>along(r.line,r.step))

/** Parasols and kayaks on the shingle, wherever it lies dry and level. */
export type Gear={x:number,z:number,y:number,turn:number,kind:'parasol'|'kayak',tone:number}
const strands:P[][]=[[[-4792,3850],[-4752,3800],[-4705,3765],[-4650,3735],[-4590,3712]],[[-2602,3640],[-2580,3585],[-2545,3545],[-2505,3510]]]
export function beachGear(height:Height):Gear[]{
  const out:Gear[]=[]
  for(const line of strands)along(line,5.5).forEach(([x,z],i)=>{
    const v=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1,w=v*977%1
    if(v<.45)return
    const px=x+(w-.5)*9,pz=z+(v-.7)*14,y=height(px,pz)
    // Above the reach of the swell, and off any ledge.
    if(!(y>.9&&y<3.6)||Math.abs(height(px+3,pz)-height(px-3,pz))>1.4)return
    out.push({x:px,z:pz,y,turn:w*6.28,kind:i%4===1?'kayak':'parasol',tone:Math.floor(v*997)})
  })
  return out
}

/** Crowns of calas-copas.bin: 8 bytes each. */
export type Crown={x:number,z:number,h:number,w:number,light:number,cove:number}
export function readCrowns(data:ArrayBuffer):Crown[]{
  const view=new DataView(data)
  if(view.byteLength%8)throw Error('Copas de las calas')
  return Array.from({length:view.byteLength/8},(_,i)=>{
    const o=8*i,cove=view.getUint8(o+7),c=coves[cove]
    return {x:c.x+view.getUint16(o,true)/10,z:c.z+view.getUint16(o+2,true)/10,h:view.getUint8(o+4)/12,w:view.getUint8(o+5)/20,light:view.getUint8(o+6)/255,cove}
  })
}
