import {beachAt,samilBeach,vaoBeach,coruxoBeach,type Beach} from './beach-profile.ts'
import {patin,rudderZ} from './cat-lines.ts'
import {heelLift} from './displacement.ts'
import {fleet,type BoatId} from './fleet.ts'
import {depthAt,sandAt} from './shoals.ts'

// What each boat needs under her. The three beaches below have a measured
// slope of their own. Everywhere else the bottom comes from shoals.ts.
//
// Game only. Extend the sand slope seaward until it clears the deepest
// keel. Fade it at both ends. No soundings, inferred passages or change
// to the hard, unsurveyed boundary of the original shoreline.
type Point={x:number,z:number}
type Hull=Point & {boat:BoatId,board:number,heading:number,heel?:number}
// The Cat 16 lands on the keels of her hulls: the blades kick up before.
const tips={cat16:[1.35,-1.2],j80:[.05],ilca:[.44,.353],oceanis:[.662,-.815]} as const
const travel=.44,catKeel=.27
export function boardRise(down:number){
  return travel*(1-Math.min(1,Math.max(0,down)))
}
export function keelDraft(id:BoatId,down=1){
  return id==='cat16'?catKeel:fleet[id].draft-(id==='ilca'?boardRise(down):0)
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
  if(depthAt(p.x,p.z)+level<=draft)return true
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

/** Metres of water over the bottom with the tide of the moment. */
export function waterOver(x:number,z:number,level:number){
  const sea=level+depthAt(x,z),beach=beachAt(x,z)
  if(!beach)return sea
  const t=beach.northFacing?x:z,u=beach.northFacing?z:x
  if(t<=beach.first||t>=beach.last)return sea
  return Math.min(sea,level+(beach.edge(t)-u)/run(t,beach))
}
/** Sand under a point, as opposed to rock. */
export const sandy=(x:number,z:number)=>!!beachAt(x,z)||sandAt(x,z)>.4
/** Unit vector towards deeper water, or nothing on a level bottom. */
export function seaward(x:number,z:number,span=4){
  let a=waterOver(x+span,z,0)-waterOver(x-span,z,0),b=waterOver(x,z+span,0)-waterOver(x,z-span,0)
  if(!Number.isFinite(a))a=0
  if(!Number.isFinite(b))b=0
  const n=Math.hypot(a,b)
  return n<.02?undefined:{x:a/n,z:b/n}
}
// Lowest points of the upright foils in hull coordinates. The Oceanis
// can touch with either end of the foot. Use the same arm for the impact.
function probe(s:Hull,level:number){
  const a=s.heading*Math.PI/180,dx=Math.sin(a),dz=-Math.cos(a)
  let gap=Infinity,arm=0,offset=0
  const cat=s.boat==='cat16',heel=cat?(s.heel??0):0
  const sin=Math.sin(heel*Math.PI/180),cos=Math.cos(heel*Math.PI/180)
  const lift=cat?heelLift('cat16',heel):0,depth=keelDraft(s.boat,s.board)
  // Twin blades rotate with the platform. At speed one may clear the
  // shallows while the other draws more water than it does at rest.
  for(const d of tips[s.boat])for(const x of cat?[-patin,patin]:[0]){
    const y=depth*cos+x*sin-lift,lateral=x*cos-depth*sin
    const h=waterOver(s.x+d*dx-lateral*dz,s.z+d*dz+lateral*dx,level)-y
    if(h<gap){gap=h;arm=d;offset=lateral}
  }
  return {gap,arm,offset,x:s.x+arm*dx-offset*dz,z:s.z+arm*dz+offset*dx}
}
export function underKeel(s:Hull,level:number){
  return probe(s,level).gap
}

export function sandContact(s:Hull,level:number){
  const {gap,x,z,arm,offset}=probe(s,level)
  if(gap>0)return
  const out=seaward(x,z,1)??seaward(x,z,12)
  const h=s.heading*Math.PI/180
  return {x,z,arm,offset,bank:out?{normalX:out.x,normalZ:out.z}:{normalX:-Math.sin(h),normalZ:Math.cos(h)}}
}

// How far the bottom pushes the daggerboard up, as a share of its travel.
// The tip rides a hand's width over the sand until the board is all the way in.
export function boardKick(s:Hull,wanted:number,level:number){
  if(s.boat!=='ilca')return 0
  const need=.04-underKeel({...s,board:wanted},level)
  return need>0?Math.min(Math.max(0,wanted),need/travel):0
}

// ILCA and Cat 16. The stock stays at the transom. The blade can pivot aft
// around its bolt when it meets the bottom.
const blades={ilca:{aft:2.254,pin:.121,tip:.508},cat16:{aft:rudderZ,pin:.16,tip:.555}}
export function rudderLift(s:Hull,level:number){
  if(s.boat!=='ilca'&&s.boat!=='cat16')return 0
  const {aft,pin,tip}=blades[s.boat],a=s.heading*Math.PI/180
  const depth=waterOver(s.x-aft*Math.sin(a),s.z+aft*Math.cos(a),level)
  if(depth>=tip+.022)return 0
  return Math.acos(Math.min(1,(pin+Math.max(0,depth)-.022)/(pin+tip)))
}
