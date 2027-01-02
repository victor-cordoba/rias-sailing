// Slow geometry audit, separate from the normal unit tests. CANA_ROOT
// accepts the checkout to inspect, with its dependencies installed.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from 'three/webgpu'

const root=process.env.CANA_ROOT||process.cwd()
const load=name=>import(pathToFileURL(resolve(root,'src',name+'.ts')).href)
const {skipperPose,skipperFigure,crewOrder}=await load('skipper')
const {defaults,start,step}=await load('sim')
const {extrusion}=await load('extrusion')
const {j80Rig}=await load('j80-shrouds')
const {deckBatch}=await load('deck')
const id=process.argv[2]||'capitan'
assert(crewOrder.includes(id)&&id!=='gaspar','Elige un patrón humano del J/80')
const figure=skipperFigure(id),handle=figure.mesh.geometry
// Match sport() in player-boat. The gooseneck is out of reach.
const group=new T.Group(),spar=deckBatch(group,.28,.39)
spar.loft(extrusion(.046,j80Rig.boom,[.118,3.55],(u,v,t)=>[-u,v,t]),0xa3abad)
spar.rod([0,0,3.52],[0,0,3.57],.067,0xa1aaac)
spar.rod([0,-.06,.21],[0,-.06,3.44],.006,0xe2d1ad)
const boom=spar.finish().geometry
const tack=new T.Vector3(...j80Rig.tack),up=new T.Vector3(0,1,0)
const ray=new T.Ray(),point=new T.Vector3(),delta=new T.Vector3()
function triangles(geo,first=0,toLocal=v=>v){
  const vertices=new Map(),out=[]
  function at(i){
    const k=geo.index.getX(i)
    if(!vertices.has(k))vertices.set(k,toLocal(new T.Vector3().fromBufferAttribute(geo.attributes.position,k)))
    return vertices.get(k)
  }
  for(let i=first;i<geo.index.count;i+=3){
    const face=[at(i),at(i+1),at(i+2)]
    out.push({face,bounds:new T.Box3().setFromPoints(face)})
  }
  return out
}
const sparFaces=triangles(boom),bounds=new T.Box3().setFromBufferAttribute(boom.attributes.position)
function pierces(a,b){
  for(let i=0;i<3;i++){
    const origin=a[i]
    const d=delta.subVectors(a[(i+1)%3],origin).length()
    if(d<1e-8)continue
    ray.set(origin,delta.normalize())
    if(!ray.intersectTriangle(...b,false,point))continue
    const hit=point.distanceTo(origin)
    if(hit>1e-6&&hit<d-1e-6)return true
  }
  return false
}
function contacts(pose,angle){
  const {frames,shafts,base}=pose
  // Broad phase against the infinite continuation of the spar. The
  // largest radii are 67 and 16 mm. Include the rounded end of the foam.
  const a=new T.Vector3(...base),b=a.clone().addScaledVector(new T.Vector3(...frames[14].y),1.018)
  ray.set(tack,delta.set(Math.sin(angle),0,Math.cos(angle)))
  if(ray.distanceSqToSegment(a,b)>.093**2)return 0
  // Only the extension uses the range appended to the helmsman's mesh.
  figure.apply(frames,false,shafts)
  const first=handle.drawRange.start+handle.drawRange.count
  figure.apply(frames,true,shafts)
  assert(handle.index.count>first)
  const shaft=triangles(handle,first,v=>v.sub(tack).applyAxisAngle(up,-angle))
  let count=0
  for(const x of shaft){
    if(!bounds.intersectsBox(x.bounds))continue
    for(const y of sparFaces)if(x.bounds.intersectsBox(y.bounds)&&
      (pierces(x.face,y.face)||pierces(y.face,x.face)))count++
  }
  return count
}
const summary={id,turns:0,poses:0,blockedTurns:0,blockedPoses:0,maxStepMm:0,worst:undefined}
const dt=1/60
function turn(side,windAngle,sheet,mark,helm){
  const s=start('j80')
  s.boom=-side*sheet
  const c={...defaults(),wind:12,from:s.heading+side*windAngle,sheet}
  for(let i=0;i<60;i++)step(s,c,dt)
  let change,previous,blocked=false
  for(let i=0;i<850&&(change===undefined||i<change+140);i++){
    if(change===undefined&&s.post*side<mark)change=i
    c.tiller=side*(change===undefined?-.8:helm)
    c.sheet=change===undefined?sheet:0
    step(s,c,dt)
    if(change===undefined||Math.abs(s.boom)>5||Math.abs(s.post)>.994)continue
    const pose=skipperPose(s,c.tiller),hand=new T.Vector3(...pose.grip)
    summary.poses++
    if(previous?.i===i-1)summary.maxStepMm=Math.max(summary.maxStepMm,1000*hand.distanceTo(previous.hand))
    previous={i,hand}
    const hits=contacts(pose,s.boom*Math.PI/180)
    if(!hits)continue
    blocked=true
    summary.blockedPoses++
    if(!summary.worst||hits>summary.worst.hits)
      summary.worst={hits,side,windAngle,sheet,mark,helm,i,change,post:s.post,boom:s.boom,heel:s.heel}
  }
  assert(previous,'La orden de cazar no llegó a aplicarse')
  summary.turns++
  if(blocked)summary.blockedTurns++
}
for(const side of [-1,1])for(const windAngle of [28,48])for(const sheet of [8,14,26]){
  for(const mark of [.89,.69,.49,.39,.29,.19,.09,-.09,-.29])
    for(const helm of [-.65,-.4,-.3,-.1,0,.1,.3,.4,.65])turn(side,windAngle,sheet,mark,helm)
}
console.log(JSON.stringify(summary,null,2))
assert.equal(summary.turns,972)
assert.equal(summary.blockedTurns,0,'El prolongador atraviesa la botavara')
assert(summary.maxStepMm<100,'Salto de agarre de más de 10 cm')
