import {beachAt,samilBeach,vaoBeach,coruxoBeach,type Beach} from './beach-profile.ts'
import {patin,rudderZ} from './cat-lines.ts'
import {heelLift} from './displacement.ts'
import {fleet,type BoatId} from './fleet.ts'

// Game only. Extend the sand slope seaward until it clears the deepest
// keel. Fade it at both ends. No soundings, inferred passages or change
// to the hard, unsurveyed boundary of the original shoreline.
type Point={x:number,z:number}
type Hull=Point & {boat:BoatId,board:number,heading:number,heel?:number}
const tips={cat16:[-rudderZ],j80:[.05],ilca:[.44,.353],oceanis:[.662,-.815]} as const
const travel=.44
export function boardRise(down:number){
  return travel*(1-Math.min(1,Math.max(0,down)))
}
export function keelDraft(id:BoatId,down=1){
  return fleet[id].draft-(id==='ilca'?boardRise(down):0)
}

function run(t:number,beach:Beach){
  const fade=Math.min(1,Math.max(0,Math.min(t-beach.first,beach.last-t)/72))
  return fade*fade*(3-2*fade)*beach.width(t)/beach.crest(t)
}

// Outer edge of the shallow strip. Land contact is tested separately,
// including when the tide covers the sand. Defaults to Samil for the
// existing east-west exercise.
export function bankLimit(t:number,draft:number,level:number,beach:Beach=samilBeach){
  if(t<=beach.first||t>=beach.last||draft<=level)return undefined
  return beach.edge(t)-(draft-level)*run(t,beach)
}
export function shallow(p:Point,draft:number,level:number){
  const beach=beachAt(p.x,p.z)
  if(!beach)return false
  const t=beach.northFacing?p.x:p.z,u=beach.northFacing?p.z:p.x
  const limit=bankLimit(t,draft,level,beach)
  return limit!==undefined&&u>=limit&&u<=beach.edge(t)+.3
}

// Build one interval per map column or row. This avoids evaluating the
// spline for each pixel of a panned or rotated canvas.
export function chartBank(beach:Beach,origin:number,step:number,n:number,draft:number,level:number){
  const spans=new Float64Array(n*2)
  for(let i=0;i<n;i++){
    const t=origin+(i+.5)*step,limit=bankLimit(t,draft,level,beach)
    spans[2*i]=limit??Infinity
    if(limit!==undefined)spans[2*i+1]=beach.edge(t)+.3
  }
  return spans
}
export function bankVisible(x:number,z:number,east:number,south:number){
  return x< -3870&&east> -4390&&z<samilBeach.last&&south>samilBeach.first||
    x<vaoBeach.last&&east>vaoBeach.first&&z<5156&&south>4900||
    x<coruxoBeach.last&&east>coruxoBeach.first&&z<4912&&south>4750
}

function water(x:number,z:number,level:number,beach:Beach){
  const t=beach.northFacing?x:z,u=beach.northFacing?z:x
  if(t<=beach.first||t>=beach.last)return Infinity
  return level+(beach.edge(t)-u)/run(t,beach)
}
// Lowest points of the upright foils in hull coordinates. The Oceanis
// can touch with either end of the foot. Use the same arm for the impact.
function probe(s:Hull,level:number){
  const beach=beachAt(s.x,s.z)
  if(!beach)return
  const a=s.heading*Math.PI/180,dx=Math.sin(a),dz=-Math.cos(a)
  let gap=Infinity,arm=0,offset=0,draft=0
  const cat=s.boat==='cat16',heel=cat?(s.heel??0):0
  const sin=Math.sin(heel*Math.PI/180),cos=Math.cos(heel*Math.PI/180)
  const lift=cat?heelLift('cat16',heel):0,depth=keelDraft(s.boat,s.board)
  // Twin blades rotate with the platform. At speed one may clear the
  // shallows while the other draws more water than it does at rest.
  for(const d of tips[s.boat])for(const x of cat?[-patin,patin]:[0]){
    const y=depth*cos+x*sin-lift,lateral=x*cos-depth*sin
    const h=water(s.x+d*dx-lateral*dz,s.z+d*dz+lateral*dx,level,beach)-y
    if(h<gap){gap=h;arm=d;offset=lateral;draft=y}
  }
  return {gap,draft,arm,offset,beach,x:s.x+arm*dx-offset*dz,z:s.z+arm*dz+offset*dx}
}
export function underKeel(s:Hull,level:number){
  return probe(s,level)?.gap??Infinity
}

export function sandContact(s:Hull,level:number){
  const point=probe(s,level)
  if(!point||point.gap>0)return
  const {x,z,draft,arm,offset,beach}=point
  const t=beach.northFacing?x:z
  const edge=(v:number)=>bankLimit(v,draft,level,beach)??beach.edge(v)
  const slope=(edge(t+1)-edge(t-1))*.5
  const length=Math.hypot(1,slope)
  const normalX=(beach.northFacing?slope:-1)/length
  const normalZ=(beach.northFacing?-1:slope)/length
  return {x,z,arm,offset,bank:{normalX,normalZ}}
}

// ILCA. The stock stays at the transom. Its lower blade can pivot aft
// around the bolt at y = 0.121 m when it meets the simulated sand.
export function rudderLift(s:Hull,level:number){
  if(s.boat!=='ilca')return 0
  const beach=beachAt(s.x,s.z)
  if(!beach)return 0
  const a=s.heading*Math.PI/180
  const depth=water(s.x-2.254*Math.sin(a),s.z+2.254*Math.cos(a),level,beach)
  if(depth>=.53)return 0
  return Math.acos(Math.min(1,(.121+Math.max(0,depth)-.022)/.629))
}
