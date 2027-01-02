import * as T from 'three/webgpu'
import {braidMaps} from './braid.ts'
import {winchHead} from './winch-head.ts'
import type {batch} from './deck.ts'
import {drumAngle,joinTangent,joinAngle,joinRise,pitch,ropeRadius,sheetRoute} from './sheet-route.ts'
import {sheetBlocks} from './sheet-blocks.ts'
import {sheetTube} from './sheet-tube.ts'

type Point=[number,number,number]
type Parts=ReturnType<typeof batch>
const steel=0xc1cdd2,alloy=0x65747e,black=0x1a252c

/** Where a deck leaves the reach of the turns of one headsail winch. */
export const sheetTurnsKey=(side:number)=>side<0?'sheetTurnsPort':'sheetTurnsStarboard'
export function braid(){return braidMaps().colour}

// Share the two maps between the loose sheets and fixed turns. Only cords
// with a different running length need independent texture transforms.
function ropeMaterial(color:number,vertexColors:boolean,repeats=1){
  const {colour,relief}=braidMaps()
  const map=repeats===1?colour:colour.clone()
  const bumpMap=repeats===1?relief:relief.clone()
  if(repeats!==1){
    for(const t of [map,bumpMap]){
      t.repeat.y=repeats
      t.needsUpdate=true
    }
  }
  const mat=new T.MeshStandardMaterial({color,vertexColors,map,bumpMap,bumpScale:.00042,roughness:.69})
  mat.name='Trenza'
  return mat
}

export function cord(color=0xffffff,repeats=3){
  return ropeMaterial(color,false,repeats)
}

// Parallel transport around a drum preserves the lay through successive
// turns. Fixed lines in each assembly share one indexed mesh.
export function lines(group:T.Group){
  const xyz:number[]=[],uv:number[]=[],rgb:number[]=[],normals:number[]=[],faces:number[]=[]
  const paint=new T.Color()
  function run(points:Point[],color:number,r=.006,startTangent?:Point){
    const axis=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3(),radial=new T.Vector3()
    const p=new T.Vector3(),previous=new T.Vector3(),n=8
    paint.setHex(color)
    let length=0
    const from=xyz.length/3
    for(let j=0;j<points.length;j++){
      p.set(...points[j])
      const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)]
      if(!j&&startTangent)axis.set(...startTangent).normalize()
      else axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(!j)normal.set(0,Math.abs(axis.y)<.91?1:0,Math.abs(axis.y)<.91?0:1)
      else length+=p.distanceTo(previous)
      binormal.crossVectors(axis,normal).normalize()
      normal.crossVectors(binormal,axis).normalize()
      const first=xyz.length/3
      for(let i=0;i<=n;i++){
        const angle=i*2*Math.PI/n
        radial.copy(normal).multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle))
        xyz.push(p.x+r*radial.x,p.y+r*radial.y,p.z+r*radial.z)
        normals.push(radial.x,radial.y,radial.z)
        uv.push(i/n,length/(8*r))
        rgb.push(paint.r,paint.g,paint.b)
        if(j&&i<n){
          const k=first+i,back=k-n-1
          faces.push(back,back+1,k,k,back+1,k+1)
        }
      }
      previous.copy(p)
    }
    return {from,count:xyz.length/3-from}
  }
  function finish(name='Cabos de labor'){
    const geometry=new T.BufferGeometry()
    for(const [key,values,size] of [['position',xyz,3],['normal',normals,3],['uv',uv,2],['color',rgb,3]] as const){
      geometry.setAttribute(key,new T.Float32BufferAttribute(values,size))
    }
    geometry.setIndex(faces)
    const mesh=new T.Mesh(geometry,ropeMaterial(0xffffff,true))
    mesh.name=name
    group.add(mesh)
    return mesh
  }
  return {run,finish}
}

type Lines=ReturnType<typeof lines>
/** A pivot on the axis of a winch. Parts added to `frame` keep hull
 * coordinates, so the finishes that read the local position still hold. */
export function drumPivot(parent:T.Group,centre:Point,side:number){
  const pivot=new T.Group(),frame=new T.Group()
  pivot.name='Tambor de winche'
  pivot.userData.sheetDrum=side
  pivot.position.set(centre[0],0,centre[2])
  frame.position.set(-centre[0],0,-centre[2])
  pivot.add(frame)
  parent.add(pivot)
  return frame
}
export type Reach=ReturnType<Lines['run']>
/** Metres of rope to texture turns of the cover, shared with the sheet tube. */
export const coverTurns=(metres:number)=>metres/(8*ropeRadius)%1
// The fixed turns of a winch keep their shape while the rope runs through
// them: only the braid moves, by the length of sheet between clew and drum.
export function running(mesh:T.Mesh,reach:Reach){
  const uv=mesh.geometry.attributes.uv as T.BufferAttribute
  const rest=Float32Array.from({length:reach.count},(_,i)=>uv.getY(reach.from+i))
  uv.setUsage(T.DynamicDrawUsage)
  let was=0
  return (metres:number)=>{
    const turn=coverTurns(metres)
    if(Math.abs(turn-was)<.002)return
    was=turn
    for(let i=0;i<reach.count;i++)uv.setY(reach.from+i,rest[i]+turn)
    uv.needsUpdate=true
  }
}
// The two primary winches strip on the same side of their drum. The
// starboard fall therefore has farther to travel to reach the cockpit.
// Drape the loose end over the moulding, then the padded backrest. It
// lands outside the later turns so they never cut through the fall.
function cruiserTail(feed:Point[],side:number){
  const outer=1.276+.014*side
  function to(b:Point,c:Point,d:Point,n:number){
    const curve=new T.CubicBezierCurve3(...[feed[feed.length-1],b,c,d].map(p=>new T.Vector3(...p)))
    for(let i=1;i<=n;i++)feed.push(curve.getPoint(i/n).toArray())
  }
  const x=feed[feed.length-1][0]
  to([x,1.933,3.161],[side*(outer+.016),1.743,3.223],[side*outer,1.743,3.224],12)
  feed.push([side*1.252,1.743,3.224])
  to([side*1.229,1.743,3.223],[side*1.228,1.728,3.216],[side*1.217,1.714,3.208],6)
  to([side*1.198,1.701,3.199],[side*1.175,1.71,3.19],[side*1.165,1.689,3.173],6)
  to([side*1.159,1.655,3.158],[side*1.162,1.514,3.143],[side*1.162,1.514,3.19],10)
  for(let i=1;i<=55;i++){
    const a=i*Math.PI/12,lead=.014*(1-T.MathUtils.smoothstep(i,0,5))
    const hinge=Math.cos(a)>0?.007*(1-T.MathUtils.smoothstep(Math.abs(Math.sin(a)),.46,.60)):0
    feed.push([side*(1.07+(.078+lead)*Math.cos(a)),1.507+i*(.02925/55)+hinge,3.19+.143*Math.sin(a)])
  }
}

// Bottom of the drum at y. Feed tangentially, follow the barrel upwards,
// then strip the tail through the jaws. Keep the socket open for a handle.
// `spin` takes the parts that turn with the drum: both cheeks of the
// self-tailer, its jaws and the crown. The stripper arm stays with `metal`.
export function winch(metal:Parts,rig:Lines,centre:Point,r:number,feed:Point[],color:number,turns:number,dark=false,spin=metal){
  const [x,y,z]=centre,entry=feed[feed.length-1],radius=r+.00645,full=2*Math.PI
  const start=entry?drumAngle(x,z,radius,entry[0],entry[2]):joinAngle
  const rise=entry ? .011 : joinRise
  const sweep=full*turns+((-start+9*full)%full)
  const count=Math.ceil(sweep*5)
  const level=y+(turns===3?.116:.122)
  for(let i=0;i<=count;i++){
    const a=start+sweep*i/count
    // Allow for the sagitta of an inscribed 0.2 rad cord segment. Lead
    // the final turn outside the jaw before lifting it into the groove.
    const u=1-sweep*(1-i/count)/2.68
    const lift=T.MathUtils.smoothstep(u,.19,.76)
    const h=y+rise+(a-start)*pitch
    const w=radius+.029*T.MathUtils.smoothstep(u,.04,.37)-.020*T.MathUtils.smoothstep(u,.79,1)
    feed.push([x+w*Math.cos(a),h+(level-.009-h)*lift,z+w*Math.sin(a)])
  }
  const side=Math.sign(x)
  feed.push([x+radius+.009,level-.009,z+.081])
  const primary=turns===4&&Math.abs(x)>1
  if(!primary)feed.push([x+radius+.009,level-.022,z+.145],
    [x+radius,level-.089,z+.217],[x+radius-.047*side,level-.149,z+.32])
  if(turns===4&&Math.abs(x)<1){
    // Fall into the halyard bag on the aft face of the coachroof.
    feed.push([x-.01*side,1.668,1.13],[side*.55,1.575,1.15],[side*.53,1.5,1.12],[side*.525,1.42,1.115])
  }else if(primary)cruiserTail(feed,side)
  else{
    const deck=turns===3?.772:1.506
    const centreX=side*(turns===3?.785:1.07)
    const edge=turns===3?z+.29:3.036
    const radiusX=turns===3?.067:.078
    for(let i=0;i<=55;i++){
      const a=i*Math.PI/12
      feed.push([centreX+radiusX*Math.cos(a),deck+i*.00055,edge+.154+.143*Math.sin(a)])
    }
  }
  const reach=rig.run(feed,color,.006,entry?undefined:joinTangent(radius))
  const lip=r+.018
  spin.disc(x,level-.025,z,lip,.009,black)
  spin.disc(x,level-.002,z,lip,.009,dark?0x23282c:alloy)
  winchHead(spin,x,level,z,r,dark)
  metal.disc(x,y+.0005,z,r+.004,.0025,dark?0x2a2f33:steel)
  for(let i=0;i<18;i++){
    const a=i*full/18
    const u=x+(r+.003)*Math.cos(a),v=z+(r+.003)*Math.sin(a)
    spin.rod([u,level-.017,v],[u,level-.002,v],.0027,alloy)
  }
  // The stationary stripper sits outboard of both rotating cheeks.
  const arm=x-lip-.011,seat=x-.037
  const foot=y-(turns===3?.029:.04)
  metal.disc(arm,foot,z,.014,.007,steel)
  metal.disc(arm,foot+.007,z,.011,y-foot-.007,alloy)
  metal.rod([arm,y-.001,z],[arm,level+.02,z],.008,alloy)
  metal.disc(seat,level+.015,z,.009,.005,alloy)
  metal.panel((seat+arm)/2,level+.018,z,seat-arm+.022,.013,.023,.011,steel)
  metal.screw(seat,level+.031,z,.006)
  metal.screw(arm,level+.031,z,.005)
  for(let i=0;i<24;i++){
    const a=i*full/24,u=x+lip*Math.cos(a),v=z+lip*Math.sin(a)
    spin.disc(u,level-.002,v,.002,.008,steel)
  }
  return reach
}

// Both runs start at the moving clew and end on the first fixed turn.
export function headsailSheets(group:T.Group,cruiser:boolean){
  const routes=[sheetRoute(cruiser,-1),sheetRoute(cruiser,1)]
  const tube=sheetTube(cruiser?0x9b413b:0xb64a38,cruiser?0x2c7690:0x23608b,cruiser)
  const material=ropeMaterial(0xffffff,true)
  const rope=new T.Mesh(tube.geometry,material)
  rope.name='Escotas de foque'
  rope.frustumCulled=false
  group.add(rope)
  const place=sheetBlocks(group,cruiser?4:6)
  const tip=new T.Vector3(),paid:[number,number]=[0,0]
  // The turns and tail of each primary winch, where the deck has them.
  const wraps=[-1,1].map(side=>{
    let turn:ReturnType<typeof running>|undefined
    group.traverse(node=>{
      const reach=node.userData[sheetTurnsKey(side)] as Reach|undefined
      if(reach)turn=running(node as T.Mesh,reach)
    })
    return turn
  })
  // A winch only turns one way. Hauling, the drum goes round with the rope
  // on it. Easing, the pawls hold it and the turns slip round the barrel.
  // A centimetre of give keeps a shaking sail from winding it by itself.
  const reach=(cruiser ? .073 : .067)+.00645,give=.01
  const drums=[-1,1].map(side=>{
    let pivot:T.Object3D|undefined
    group.traverse(node=>{if(node.userData.sheetDrum===side)pivot=node})
    return {pivot,low:NaN,turn:0}
  })
  /** Returns the metres of each sheet between the clew and its drum. */
  return (jib:T.Group,points:T.BufferAttribute|T.InterleavedBufferAttribute,angle:number,load:number)=>{
    tip.fromBufferAttribute(points,points.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    for(let row=0;row<2;row++){
      const run=routes[row]
      run.update(tip,angle,load)
      paid[row]=tube.write(row,run.points)
      wraps[row]?.(paid[row])
      const drum=drums[row],length=paid[row]
      if(drum.pivot){
        if(drum.low!==drum.low)drum.low=length
        else if(length<drum.low){
          drum.turn+=(drum.low-length)/reach
          drum.low=length
        }else drum.low=Math.max(drum.low,length-give)
        drum.pivot.rotation.y=-drum.turn
      }
      // Both wheels carry the same rope, so they turn by the same length.
      const passed=tip.distanceTo(run.car.enter),n=run.wheels.length
      for(let i=0;i<n;i++)place(n*row+i,run.wheels[i],passed,i?undefined:run.eye)
    }
    return paid
  }
}
