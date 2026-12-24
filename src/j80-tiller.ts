import type {batch} from './deck.ts'

type Point=[number,number,number]
// The rudder hangs on the transom, as on the class boats, and the tiller
// reaches forward over the aft deck to the helmsman.
export const pivot:Point=[0,.83,4.045]
export const handleHeight=(d:number)=>.014+.21*d-.038*d*d
const handle=(d:number):Point=>[0,handleHeight(d),-d]

// Boat-local metres. The lay-up follows the bend of the centreline. Keep
// the section changes at the cheeks and the rubber grip, even at full lock.
export function tillerHandle(helm:ReturnType<typeof batch>){
  const inox=0xc1cdd1,alloy=0x63727c,rubber=0x263237
  for(const sign of [-1,1]){
    const x=sign*.044
    helm.rod([x,0,0],[x,.056,-.225],.017,inox)
    helm.rod([x,-.036,0],[x,.021,-.222],.014,alloy)
    helm.rod([x,0,0],[x+.015*sign,0,0],.037,inox)
  }
  for(const d of [0,.105,.194]){
    const y=d===0?0:handle(d)[1]
    helm.rod([-.065,y,-d],[.065,y,-d],.011,alloy)
    for(const side of [-1,1])helm.rod([side*.06,y,-d],[side*.068,y,-d],.015,inox)
  }
  const shaft=[
    [.036,.025,.021],[.046,.041,.046],[.20,.04,.045],[.29,.039,.044],
    [.59,.032,.039],[.94,.027,.032],[1.07,.025,.027]
  ]
  const rings:Point[][]=[]
  function section(d:number,w:number,h:number){
    rings.push(Array.from({length:20},(_,i):Point=>{
      const a=i*Math.PI/10
      return [w*Math.cos(a),handleHeight(d)+h*Math.sin(a),-d]
    }))
  }
  for(let i=1;i<shaft.length;i++){
    const [a,w,h]=shaft[i-1],[b,u,v]=shaft[i]
    const n=Math.ceil((b-a)/.05)
    for(let j=0;j<n;j++){
      const t=j/n
      section(a+(b-a)*t,w+(u-w)*t,h+(v-h)*t)
    }
  }
  const [end,w,h]=shaft[shaft.length-1]
  section(end,w,h)
  helm.loft(rings,0xd69e62,handleHeight)
  helm.rod(handle(1.05),handle(1.36),.028,rubber)
  for(let i=0;i<19;i++){
    const d=1.077+i*.014
    helm.rod(handle(d),handle(d+.008),.0295,0x39464a)
  }
  for(const d of [1.048,1.34])helm.rod(handle(d),handle(d+.017),.032,inox)
  helm.rod(handle(1.357),handle(1.37),.033,rubber)
}
