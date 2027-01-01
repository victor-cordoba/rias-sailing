import {legObstacles,legsOf,mooredObstacles,type Moored} from './far-works.ts'
import type {Grid} from './height-field.ts'
import type {Obstacle} from './navigation.ts'

// Es Freus, Espalmador, Illetes and the port of La Savina: plans and places,
// without drawing. Outlines of buildings, quays and marks come from
// OpenStreetMap (ODbL); palms, stalls, moored boats and parasols are read on
// the aerial photograph of the IGN. Heights come from photographs: scenery.
export type P=readonly [x:number,z:number]
type Height=(x:number,z:number)=>number

export const penjats={x:154.1,z:11727,
  house:[[141.6,11712.5],[147.3,11710.8],[149.4,11720.8],[154.1,11719.5],[152,11709.5],[157,11707.8],[163.3,11731.5],[148.7,11736]] as P[]}
export const pou={x:1004.5,z:13453.3,
  house:[[1031.2,13463.6],[1034,13473.4],[1059.6,13465.8],[1056.9,13456]] as P[]}
export const watchtower={x:685.2,z:15027.9,r:5.3}
export const savinaLight={x:502.8,z:20518.6}
/** The old salt mill by the beach: its local axes and middle. */
export const saltMill={x:1889,z:19301,turn:.07,tower:{x:1918.6,z:19301.3}}

/** Edge of the quays, in order, from the long pier to the eastern mole. */
export const quay:P[]=[[563.3,20599.4],[586.3,20596.2],[587.1,20602.8],[664.8,20602.5],[784,20602],[784.2,20610.7],[664.5,20611],[664.4,20626.9],
  [620.2,20627.2],[620.9,20640.3],[581.9,20642.6],[582,20666.7],[583.4,20735.1],[570.3,20735.7],[569.7,20712.3],[573.2,20712.2],[572.9,20670.8],
  [568.5,20667],[476.3,20668],[476.4,20701.1],[462.3,20701.5],[462.4,20739.9],[448.3,20740.2],[448.7,20773.4],[463,20773.4],[526,20801.5],
  [560.4,20818.4],[592.3,20830.7],[623.6,20842.7],[677.8,20759.5],[694.6,20769.5],[659.9,20828.4],[679.6,20834.8],[695.9,20844.6],[902.9,20821.6],
  [902,20812.7],[912.9,20811.4],[909.3,20776.6],[896.5,20777.8],[895.2,20763.2],[842.2,20769.1],[765.1,20777.4],[763.6,20771]]
/** The landward edge that closes the paved ground behind them. */
export const inland:P[]=[[899,20755],[930,20782],[952,20808],[958,20826],[940,20842],[905,20850],[862,20869],[790,20877],[700,20879],[655,20873],
  [600,20858],[500,20822],[440,20797],[408,20783],[392,20764],[400,20735],[425,20690],[440,20640],[470,20618],[520,20602]]
/** Photograph laid on that ground. */
export const paving={x:380,z:20585,width:600,depth:300}

type Block={plan:P[],h:number,wall:number,arcade?:boolean}
const white=0xf6f3ec
export const blocks:Block[]=[
  // Hostal Bahía, Bellavista and the row behind the palms.
  {plan:[[500.4,20825.2],[522,20835.5],[510,20865.5],[487.4,20853.8]],h:10.4,wall:white,arcade:true},
  {plan:[[478,20832],[496,20832],[487,20853.5],[456,20839.5]],h:10.2,wall:0xdcbc8e,arcade:true},
  {plan:[[454.5,20809.5],[500,20825.5],[496.5,20832],[472.5,20822.5],[467.5,20829.5],[449.5,20822.5]],h:6.8,wall:white,arcade:true},
  {plan:[[522.5,20836],[552,20847],[547.5,20861],[519.5,20846]],h:7.4,wall:white,arcade:true},
  {plan:[[552,20847],[573,20855.5],[569,20866],[548,20860.5]],h:7.2,wall:0xf1e6d2,arcade:true},
  {plan:[[573,20855.5],[598.5,20865.5],[594.5,20876],[569.5,20865.5]],h:7,wall:white,arcade:true},
  {plan:[[516,20857.5],[552,20873],[549.5,20883],[511,20866]],h:7.6,wall:white},
  // Western square: shops, the blue-grey restaurant and the two offices.
  {plan:[[417.5,20654.5],[435.5,20663.5],[413.5,20703],[396.5,20694]],h:4.4,wall:white,arcade:true},
  {plan:[[391.5,20702.5],[413.5,20714.5],[399,20741.5],[376,20728.5]],h:7.2,wall:white},
  {plan:[[376,20746.5],[392,20755],[384.5,20769],[369.5,20759.5]],h:7,wall:0xf3ead9},
  {plan:[[421,20741],[437,20741],[437,20761],[419,20761]],h:4.3,wall:0x8d9496},
  {plan:[[403.5,20806],[409,20798],[427,20801.5],[429.5,20808],[423,20819.5],[404,20812]],h:7,wall:white},
  // Station of the ferries and its open roof.
  {plan:[[504,20625],[530.5,20625],[530.5,20651.5],[504,20651.5]],h:6.4,wall:0xd9d5ca},
  {plan:[[531.5,20628],[554.8,20628],[554.8,20643],[531.5,20643]],h:4.2,wall:white},
  // Arches of the eastern marina.
  {plan:[[726,20849.5],[779,20845],[781.5,20869.5],[728,20874.5]],h:7.2,wall:white,arcade:true},
  {plan:[[797.5,20857],[813.5,20855],[814.5,20865],[798.5,20866.5]],h:3.8,wall:white,arcade:true},
  {plan:[[831.5,20844.5],[855,20842],[858,20862.5],[834,20865]],h:7.2,wall:white,arcade:true}]

function row(from:P,to:P,n:number):P[]{
  return Array.from({length:n},(_,i)=>{const t=n>1?i/(n-1):.5;return [from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t]})
}
export const palms:P[]=[...row([455,20798],[602,20860],22),...row([486,20803],[566,20836.5],11),...row([402,20786],[432,20794],5),
  [443,20797],[409,20793],[640,20866],[649,20863],[722,20850],[723,20858],[722,20867],[700,20874],[709,20873],[790,20849],[795,20852],[818,20850],
  [827,20843],[826,20853],[832,20838],[844,20837],[857,20835],[866,20846],[870,20856],[882,20847],[893,20845],[444,20676],[440,20690],[467,20664],[486,20662],[500,20661]]
/** Market stalls along the promenade, facing the boats. */
export const stalls:P[]=[...row([470,20786],[517,20806.5],9),...row([531,20813],[596,20839],12)]
export const lampPosts:P[]=[...row([462,20779],[618,20846],8),[470,20705],[520,20657],[575,20650],[610,20615],[655,20607],[710,20606],[765,20606],[720,20846],[790,20839],[860,20831],[905,20800],[850,20763]]

/** Passenger catamarans at rest, bow towards `to`; lengths in metres. */
export const ferries:{x:number,z:number,dx:number,dz:number,size:number}[]=([
  [528.6,20681,0,1,24],[557.3,20684,0,1,26],[564.6,20685,0,1,22],[587.9,20676,0,-1,26],[589.2,20717,0,1,21],[602.5,20646.6,1,0,25],
  [661,20772,-.545,.838,30],[637.6,20802,-.45,.893,25],[646.5,20807,-.545,.838,25],[686.6,20760.5,.86,.51,20]
] as const).map(([x,z,dx,dz,size])=>({x,z,dx,dz,size}))
/** The fast ship of the mainland line, alongside the long pier. */
export const fastShip={x:706,z:20618.2,dx:1,dz:0,length:80,width:13.2}

const hash=(x:number,z:number)=>Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1
/** Boats stern to the quays, as they lie on the photograph. */
export function berths(height:Height):Moored[]{
  const fleet:Moored[]=[]
  const line=(a:P,b:P,n:number,nx:number,nz:number,size:number,sail:number)=>{
    for(const [x,z] of row(a,b,n)){
      const h=hash(x,z),l=size*(.88+.24*h),o=l/2+1.5
      const q={x:x+nx*o,z:z+nz*o,dx:nx,dz:nz,size:l,tone:Math.floor(h*997),sail:h*7%1<sail}
      if([-.5,0,.5].every(u=>height(q.x+nx*l*u,q.z+nz*l*u)===0))fleet.push(q)
    }
  }
  line([476.5,20674],[476.5,20697],5,1,0,8.5,.1)
  line([462.5,20707],[462.5,20733],5,1,0,13.5,0)
  line([450.5,20773],[462,20773],4,0,-1,8,.2)
  line([476,20779],[504,20791.5],5,.407,-.913,13,.7)
  line([596,20832],[620,20841],6,.357,-.934,7,.2)
  line([838,20769.5],[889,20764],11,.09,.99,7.2,.25)
  line([909.5,20781],[912,20807],6,-1,.1,8,.2)
  line([738,20839.8],[746,20839],2,-.1,-.99,16,0)
  line([781,20835.1],[781,20835.1],1,-.1,-.99,17,1)
  line([801,20832.9],[815,20831.4],3,-.1,-.99,14.5,.2)
  line([853,20827.2],[899,20822],6,-.1,-.99,10.5,.4)
  return fleet
}

/** Marks of the passage and of the way into the port. */
export const marks:{x:number,z:number,kind:'north'|'south'|'red'|'green',tower?:boolean}[]=[
  {x:810.3,z:12692.9,kind:'north',tower:true},{x:-187.4,z:12175.9,kind:'south'},
  {x:1161.5,z:20318.9,kind:'red'},{x:1094,z:20455.2,kind:'red'},{x:999.1,z:20615.4,kind:'red'},{x:640.7,z:20442.8,kind:'green'}]

/** Waterline of the beach of Illetes, where the parasols stand. */
const strand:P[]=[[1918,18501],[1946,18469],[1978,18440],[2017,18403],[2048,18360],[2085,18290],[2112,18215],[2138,18130],[2148,18060],[2146,17960]]
export function parasols(height:Height):P[]{
  const spots:P[]=[]
  for(let i=1;i<strand.length;i++){
    const a=strand[i-1],b=strand[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    for(let u=0;u<l;u+=5.5){
      const x=a[0]+(b[0]-a[0])*u/l,z=a[1]+(b[1]-a[1])*u/l,h=hash(x,z)
      if(h<.3)continue
      // Inland from wherever the relief puts the edge of the water.
      for(let d=-24;d<40;d+=2)if(height(x+d,z)>0&&height(x+d-3,z)>0){
        const q:P=[x+d+4+7*(h*13%1),z]
        if(height(...q)>.3&&height(...q)<3.2)spots.push(q)
        break
      }
    }
  }
  return spots
}

/** Beach restaurants: place, turn and front of each, the tables to seaward. */
export const taverns:readonly (readonly [x:number,z:number,turn:number,width:number])[]=[
  [2024,18459,-.72,14],[2180,18192,-1.35,16],[1907,19026,-.35,12],[1804,19846,-1.1,14],[1721,20090,-1.05,14]]

/** Ground whose houses are modelled here instead. */
export const cleared:{x:number,z:number,r:number}[]=[
  {x:152,z:11722,r:16},{x:1046,z:13465,r:14},{x:1004.5,z:13453,r:8},{x:685.2,z:15028,r:8},{x:502.8,z:20518.6,r:6},{x:1888,z:19301,r:17},{x:1917,z:19302,r:8},
  ...blocks.map(b=>{
    const x=b.plan.reduce((s,p)=>s+p[0],0)/b.plan.length,z=b.plan.reduce((s,p)=>s+p[1],0)/b.plan.length
    return {x,z,r:5}
  }),{x:410,z:20752,r:12},{x:445,z:20690,r:14},{x:437,z:20730,r:8},...taverns.map(([x,z])=>({x,z,r:16})),{x:642,z:20849,r:6},{x:683,z:20778,r:6}]

export function siteObstacles(fleet:readonly Moored[]):Obstacle[]{
  const f=fastShip,half=f.length/2-4
  return [...legObstacles(legsOf([{c:'dique',f:0,w:1.8,a:0,p:quay.flat()},
    {c:'dique',f:0,w:f.width,a:0,p:[f.x-f.dx*half,f.z-f.dz*half,f.x+f.dx*half,f.z+f.dz*half]}])),
    ...mooredObstacles([...fleet,...ferries.map(q=>({...q,tone:0,sail:false}))]),
    ...marks.map(m=>({x:m.x,z:m.z,radius:m.tower?2.4:1.3}))]
}
export const besideFerry=(b:Moored)=>[...ferries,{...fastShip,size:fastShip.length}].some(f=>{
  const u=b.x-f.x,v=b.z-f.z
  return Math.abs(u*f.dx+v*f.dz)<(f.size+b.size)/2+1&&Math.abs(u*f.dz-v*f.dx)<f.size*.19+b.size*.5
})||Math.hypot(b.x-638,b.z-20803)<8

export type Bush={x:number,z:number,r:number}
/** Junipers and scrub, one crown each (scripts/mapas/sabinas.py). */
export function readBushes(data:ArrayBuffer):Bush[]{
  const view=new DataView(data),n=view.getUint32(4,true)
  if(view.getUint32(0)!==0x53414231||view.byteLength!==8+5*n)throw Error('Sabinas')
  return Array.from({length:n},(_,i)=>{
    const o=8+5*i
    return {x:600+view.getUint16(o,true)/4,z:13600+view.getUint16(o+2,true)/4,r:view.getUint8(o+4)/10}
  })
}

/** The relief, a vertex every 8 m, leaves a beach at the foot of a quay. Sink
 *  the wet side, so that the water reaches the wall. */
export function dredge(patches:readonly Grid[]){
  const ring=[...quay,...inland],inside=(x:number,z:number)=>{
    let odd=false
    ring.forEach(([a,b],i)=>{const [c,d]=ring[(i+1)%ring.length];if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd})
    return odd
  }
  for(const p of patches){
    if(p.east<540||p.x0>940||p.south<20590||p.z0>20860)continue
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      const x=p.x0+i*p.step,z=p.z0+j*p.step
      if(x<430||x>940||z<20590||z>20860||inside(x,z))continue
      for(let k=3;k<quay.length;k++){
        const [a,b]=quay[k-1],[c,d]=quay[k],l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l))
        if(Math.hypot(a+t*(c-a)-x,b+t*(d-b)-z)<9){const q=j*p.width+i;p.surface[q]=Math.min(p.surface[q],-4);break}
      }
    }
  }
}
