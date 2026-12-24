import type {batch} from './deck.ts'

type Point=[number,number,number]
// The rudder hangs on the transom, as on the class boats, and the tiller
// reaches forward over the aft deck to the helmsman.
export const pivot:Point=[0,.83,4.045]
export const handleHeight=(d:number)=>.014+.21*d-.038*d*d
const handle=(d:number):Point=>[0,handleHeight(d),-d]

// Boat-local metres. A laminated tiller: deep where the cheeks clamp it,
// slimmer and rounder towards the hand, with eased edges all the way and a
// rounded end. The extension hinges on top, a hand's width from the end.
export const hinge=1.14,tip=1.36
const lay:[number,number,number][]=[[.034,.02,.021],[.05,.027,.031],[.09,.03,.034],[.20,.029,.034],
  [.32,.027,.031],[.60,.022,.0245],[.95,.019,.02],[1.2,.018,.0182],[tip-.02,.018,.0182]]
/** Half width and half height of the wood at `d` metres from the stock. */
export function tillerSection(d:number):[number,number]{
  if(d>=tip-.02){
    // A quarter round closes the end.
    const t=Math.min(1,(d-(tip-.02))/.02),k=Math.sqrt(Math.max(0,1-t*t))
    return [.018*k,.0182*k]
  }
  let i=1
  while(i<lay.length-1&&lay[i][0]<d)i++
  const [a,w,h]=lay[i-1],[b,u,v]=lay[i]
  const t=Math.max(0,Math.min(1,(d-a)/(b-a))),e=t*t*(3-2*t)
  return [w+(u-w)*e,h+(v-h)*e]
}
/** Height of the pin of the extension joint over the tiller's own pivot. */
export const hingeHeight=()=>handleHeight(hinge)+tillerSection(hinge)[1]+.013
export function tillerHandle(helm:ReturnType<typeof batch>){
  const inox=0xc1cdd1,alloy=0x63727c,rubber=0x1c2226
  for(const sign of [-1,1]){
    const x=sign*.036
    helm.rod([x,0,0],[x,.056,-.225],.015,inox)
    helm.rod([x,-.036,0],[x,.021,-.222],.012,alloy)
    helm.rod([x,0,0],[x+.012*sign,0,0],.034,inox)
  }
  for(const d of [0,.105,.194]){
    const y=d===0?0:handle(d)[1]
    helm.rod([-.052,y,-d],[.052,y,-d],.009,alloy)
    for(const side of [-1,1])helm.rod([side*.048,y,-d],[side*.055,y,-d],.013,inox)
  }
  const rings:Point[][]=[]
  // Rounded rectangle: flat laminations on the sides, eased corners.
  function section(d:number){
    const [w,h]=tillerSection(d)
    rings.push(Array.from({length:24},(_,i):Point=>{
      const a=i*Math.PI/12,c=Math.cos(a),s=Math.sin(a)
      return [w*Math.sign(c)*Math.abs(c)**.7,handleHeight(d)+h*Math.sign(s)*Math.abs(s)**.7,-d]
    }))
  }
  for(let d=lay[0][0];d<tip-.0201;d+=.04)section(d)
  for(const t of [0,.3,.55,.75,.9,.97,.999])section(tip-.02+.02*t)
  helm.loft(rings,0xd69e62,handleHeight)
  // Steel saddle and pin of the extension joint, let into the top.
  const [,top]=tillerSection(hinge),y=handleHeight(hinge)+top
  helm.box(0,y+.001,-hinge,.024,.004,.052,inox)
  for(const dz of [-.019,.019])helm.rod([0,y+.002,-hinge+dz],[0,y+.0045,-hinge+dz],.0042,alloy)
  helm.rod([0,y+.002,-hinge],[0,y+.009,-hinge],.0085,rubber)
}
