import {beachCrest,beachWidth,sandEdge} from './samil-site.ts'
import {fleet,type BoatId} from './fleet.ts'

// Game only. Extend the sand slope seaward until it clears the deepest
// keel. Fade it at both ends. No soundings, inferred passages or change
// to the hard, unsurveyed boundary of the original shoreline.
type Point={x:number,z:number}
type Hull=Point & {boat:BoatId,board:number,heading:number}
const tips={j80:[.05],ilca:[.44,.353],oceanis:[.662,-.815]} as const
const travel=.44
export function boardRise(down:number){
  return travel*(1-Math.min(1,Math.max(0,down)))
}
export function keelDraft(id:BoatId,down=1){
  return fleet[id].draft-(id==='ilca'?boardRise(down):0)
}

function run(z:number){
  const t=Math.min(1,Math.max(0,Math.min(z-3216,4336-z)/72))
  return t*t*(3-2*t)*beachWidth(z)/beachCrest(z)
}

// X of the outer edge of the shallow strip at a given draft. Land
// contact is tested separately, including when the tide covers the sand.
export function bankLimit(z:number,draft:number,level:number){
  if(z<=3216||z>=4336||draft<=level)return undefined
  return sandEdge(z)-(draft-level)*run(z)
}
export function shallow(p:Point,draft:number,level:number){
  if(p.x< -4390||p.x> -3870)return false
  const x=bankLimit(p.z,draft,level)
  return x!==undefined&&p.x>=x&&p.x<=sandEdge(p.z)+.3
}

function water(x:number,z:number,level:number){
  if(z<=3216||z>=4336||x< -4390||x> -3870)return Infinity
  return level+(sandEdge(z)-x)/run(z)
}
// Lowest points of the upright foils in hull coordinates. The Oceanis
// can touch with either end of the foot. Use the same arm for the impact.
function probe(s:Hull,level:number){
  if(s.x< -4391||s.x> -3869||s.z<3215||s.z>4337)return
  const a=s.heading*Math.PI/180,dx=Math.sin(a),dz=-Math.cos(a)
  let gap=Infinity,arm=0
  const draft=keelDraft(s.boat,s.board)
  for(const d of tips[s.boat]){
    const h=water(s.x+d*dx,s.z+d*dz,level)-draft
    if(h<gap){gap=h;arm=d}
  }
  return {gap,draft,arm,x:s.x+arm*dx,z:s.z+arm*dz}
}
export function underKeel(s:Hull,level:number){
  return probe(s,level)?.gap??Infinity
}

export function sandContact(s:Hull,level:number){
  const point=probe(s,level)
  if(!point||point.gap>0)return
  const {x,z,draft,arm}=point
  const edge=(v:number)=>bankLimit(v,draft,level)??sandEdge(v)
  const slope=(edge(z+1)-edge(z-1))*.5
  const length=Math.hypot(1,slope)
  return {x,z,arm,bank:{normalX:-1/length,normalZ:slope/length}}
}

// ILCA. The stock stays at the transom. Its lower blade can pivot aft
// around the bolt at y = 0.121 m when it meets the simulated sand.
export function rudderLift(s:Hull,level:number){
  if(s.boat!=='ilca'||s.z<3213||s.z>4339||s.x< -4393||s.x> -3867)return 0
  const a=s.heading*Math.PI/180
  const depth=water(s.x-2.254*Math.sin(a),s.z+2.254*Math.cos(a),level)
  if(depth>=.53)return 0
  return Math.acos(Math.min(1,(.121+Math.max(0,depth)-.022)/.629))
}
