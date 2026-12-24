import {station} from './hull.ts'
import type {batch} from './deck.ts'
import type {lines} from './ropework.ts'
import * as T from 'three/webgpu'
import {sheaves,turnOf} from './sheaves.ts'

// Gennaker sheets of the J/80. The builder's class specification gives four
// blocks and two cam cleats: one block aft on each quarter and a ratchet at
// the foot of the mid-cockpit stanchion. Positions are estimated for play.
type P=[number,number,number]
export const sheetColour=(side:number)=>side<0?0xd9532f:0x2a7f8c
const wheel=.032,bench=.765
/** Bottom of the groove of the four wheels. */
export const groove=wheel-.006
export const aftBlock=(side:number):P=>[side*1.052,.768,3]
export const ratchet=(side:number):P=>[side*1.128,.752,1.8]
/** Where the moving part meets the wheel of the aft block. */
export const sheetEnd=(side:number):P=>[side*(1.052+wheel),.768,3]

const mix=(a:number,b:number,t:number)=>a+(b-a)*t
/** Keep a point outside the topsides, the shrouds and the stanchions. */
function outboard(p:P,side:number):P{
  const [x,y,z]=p
  if(z<-3.95||z>2.7||y>1.9)return p
  const {beam,sheer}=station(z),free=Math.min(1,(2.7-z)/.5)
  const clear=beam+.035*free
  // Under the lower lifeline once aft, resting on the toe rail if slack.
  return [side*Math.max(side*x,clear),Math.max(y,sheer+.045),z]
}
/** From the clew straight aft, outside everything. */
export function leeSheet(side:number,clew:P,slack:number,steps=12):P[]{
  const end=sheetEnd(side)
  return Array.from({length:steps+1},(_,i):P=>{
    const t=i/steps,p:P=[mix(clew[0],end[0],t),mix(clew[1],end[1],t)-4*slack*t*(1-t),mix(clew[2],end[2],t)]
    return !i||i===steps?p:outboard(p,side)
  })
}
/** The lazy one: along the foot, round ahead of the tack line and aft along
 * the other rail. It is already in place for the next gybe. */
export function lazySheet(side:number,foot:readonly P[],steps=24):P[]{
  const tack=foot[foot.length-1],end=sheetEnd(side)
  const path=foot.map(([x,y,z],i):P=>{
    const t=i/(foot.length-1),hang=4*t*(1-t)
    return [x+.05*side*t,y-.05*Math.min(1,8*t)-.07*hang,z-.13*Math.min(1,3*t)]
  })
  const from:P=[side*.13+tack[0],tack[1]-.07,tack[2]-.1]
  path.push(from)
  for(let i=1;i<=steps;i++){
    const t=i/steps
    const p:P=[mix(from[0],end[0],t),mix(from[1],end[1],t**.6)-.1*Math.sin(Math.PI*t),mix(from[2],end[2],t)]
    path.push(i===steps?p:outboard(p,side))
  }
  return path
}

// The four wheels stay on deck while the sail is below, so the deck builds
// them and the sail, which is made on its first hoist, only turns them.
// Each pair turns by the length of its own sheet from the sail to the block.
const hub=new T.Vector3(),pin=new T.Vector3(0,1,0)
let wheels:ReturnType<typeof sheaves>|undefined
export const kiteWheels={
  build(boat:T.Object3D){
    wheels=sheaves(boat,4,'Roldanas del gennaker')
    for(const side of [-1,1])kiteWheels.turn(side,0)
  },
  turn(side:number,paid:number){
    const k=side<0?0:2
    wheels?.set(k,hub.fromArray(aftBlock(side)),pin,groove,side*turnOf(paid,groove),.022)
    wheels?.set(k+1,hub.fromArray(ratchet(side)),pin,groove,-side*turnOf(paid,groove),.022)
  }
}

/** Fixed part: blocks, cleats and the tails that end coiled on the bench. */
export function kiteTackle(deck:ReturnType<typeof batch>,metal:ReturnType<typeof batch>,running:ReturnType<typeof lines>){
  const alloy=0x67747d,inox=0xc4ced3,black=0x1a252c
  for(const side of [-1,1]){
    const rope:P[]=[]
    for(const [[x,y,z],ratcheted] of [[aftBlock(side),false],[ratchet(side),true]] as const){
      const {sheer}=station(z)
      metal.disc(x,sheer+.012,z,.03,.018,inox)
      metal.disc(x,sheer+.02,z,.009,y-sheer-.03,inox)
      // Hub caps only: the wheel turns with the sheet and is drawn in `kite`.
      for(const h of [-.019,.012])metal.disc(x,y+h,z,.012,.006,ratcheted?black:alloy)
      metal.disc(x,y+.018,z,.009,.007,inox)
    }
    const [ax,ay,az]=aftBlock(side),[rx,ry,rz]=ratchet(side)
    for(let i=0;i<=10;i++){
      const a=i*Math.PI/10
      rope.push([ax+side*wheel*Math.cos(a),ay,az+wheel*Math.sin(a)])
    }
    // Outside the ratchet, round its forward face and up over the coaming.
    for(let i=0;i<=7;i++){
      const a=-i*Math.PI*.55/7
      rope.push([rx+side*wheel*Math.cos(a),ry,rz+wheel*Math.sin(a)])
    }
    metal.box(side*.955,.918,1.62,.062,.016,.09,alloy)
    for(const d of [-.02,.02])deck.disc(side*.955,.93,1.62+d,.015,.022,black)
    metal.box(side*.955,.956,1.62,.05,.005,.062,inox)
    const over:P[]=[[side*1.072,.874,1.68],[side*1.03,.925,1.635],[side*.955,.938,1.62],[side*.908,.905,1.612],[side*.893,.85,1.6],[side*.884,.79,1.57],[side*.862,.775,1.53]]
    rope.push(...over)
    const cx=side*.768,cz=1.4
    for(let i=0;i<=75;i++){
      const a=i*Math.PI/12.5
      rope.push([cx+side*(.082+.007*Math.sin(3*a))*Math.cos(a),bench+.009+i*.0005,cz+(.1+.01*Math.cos(2*a))*Math.sin(a)])
    }
    running.run(rope,sheetColour(side))
  }
}
