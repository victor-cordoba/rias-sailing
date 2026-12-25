import * as T from 'three/webgpu'
import {braidMaps} from './braid.ts'
import {winchHead} from './winch-head.ts'
import type {batch} from './deck.ts'
import {drum,drumAngle,joinTangent,joinAngle,joinRise,pitch,ropeRadius,sheetRoute} from './sheet-route.ts'
import {sheetBlocks} from './sheet-blocks.ts'
import {sheetTube} from './sheet-tube.ts'

type Point=[number,number,number]
type Parts=ReturnType<typeof batch>
const steel=0xc1cdd2,alloy=0x65747e,black=0x1a252c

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
// One rope whose path changes: the same rings as `lines`, written again
// in place. The braid is laid from `phase` at the first point.
export function liveRope(color:number,material:T.Material,capacity:number){
  const n=8,r=ropeRadius,geometry=new T.BufferGeometry()
  const attribute=(size:number)=>new T.BufferAttribute(new Float32Array(capacity*(n+1)*size),size).setUsage(T.DynamicDrawUsage)
  const position=attribute(3),normals=attribute(3),uv=attribute(2),rgb=attribute(3)
  const paint=new T.Color(color),faces:number[]=[],along=new Float32Array(capacity)
  for(let k=0;k<capacity*(n+1);k++)rgb.setXYZ(k,paint.r,paint.g,paint.b)
  for(let j=1;j<capacity;j++)for(let i=0;i<n;i++){
    const k=j*(n+1)+i,back=k-n-1
    faces.push(back,back+1,k,k,back+1,k+1)
  }
  geometry.setAttribute('position',position)
  geometry.setAttribute('normal',normals)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('color',rgb)
  geometry.setIndex(faces)
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  const axis=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3(),radial=new T.Vector3()
  const p=new T.Vector3(),previous=new T.Vector3()
  let turn=0
  function braid(phase:number){
    turn=phase
    for(let j=0;j<capacity;j++)for(let i=0;i<=n;i++)uv.setXY(j*(n+1)+i,i/n,phase+along[j]/(8*r))
    uv.needsUpdate=true
  }
  function write(points:Point[],startTangent?:Point){
    let length=0
    for(let j=0;j<capacity;j++){
      // Spare rings collapse on the last point.
      const at=Math.min(j,points.length-1)
      p.set(...points[at])
      const a=points[Math.max(0,at-1)],b=points[Math.min(points.length-1,at+1)]
      if(!j&&startTangent)axis.set(...startTangent).normalize()
      else axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(!j)normal.set(0,Math.abs(axis.y)<.91?1:0,Math.abs(axis.y)<.91?0:1)
      else length+=p.distanceTo(previous)
      binormal.crossVectors(axis,normal).normalize()
      normal.crossVectors(binormal,axis).normalize()
      along[j]=length
      for(let i=0;i<=n;i++){
        const angle=i*2*Math.PI/n,k=j*(n+1)+i
        radial.copy(normal).multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle))
        position.setXYZ(k,p.x+r*radial.x,p.y+r*radial.y,p.z+r*radial.z)
        normals.setXYZ(k,radial.x,radial.y,radial.z)
      }
      previous.copy(p)
    }
    position.needsUpdate=normals.needsUpdate=true
    braid(turn)
  }
  return {mesh,write,braid}
}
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
// Bottom of the drum at y. Feed tangentially, follow the barrel upwards,
// climb past the tail and lie in the groove of the self-tailer for most of
// the top turn before the tail leaves it. `wraps` and `bite` describe a
// sheet being eased by hand: fewer turns, and a tail that is out of the
// jaws and comes straight off the barrel.
export function winchRun(centre:Point,r:number,feed:Point[],turns:number,wraps=turns,bite=1){
  const [x,y,z]=centre,entry=feed[feed.length-1],radius=r+.00645,full=2*Math.PI
  const start=entry?drumAngle(x,z,radius,entry[0],entry[2]):joinAngle
  const rise=entry ? .011 : joinRise
  const spare=(-start+9*full)%full,sweep=full*wraps+spare
  // The same samples whatever the turns, for a rope that is redrawn.
  const count=Math.ceil((full*turns+spare)*5)
  const level=y+(turns===3?.116:.122)
  // Half the rope stands proud of the cheeks, where the jaws grip it.
  let top=0
  const jaw=.015
  for(let i=0;i<=count;i++){
    const a=start+sweep*i/count,back=sweep*(1-i/count)
    // Allow for the sagitta of an inscribed 0.2 rad cord segment. Lead
    // the rope outside the lower cheek before lifting it into the groove.
    const lift=bite*(1-T.MathUtils.smoothstep(back,4.4,5.4))
    const h=y+rise+(a-start)*pitch
    const w=radius+bite*(.029*(1-T.MathUtils.smoothstep(back,5,5.6))-(.029-jaw)*(1-T.MathUtils.smoothstep(back,4.2,4.6)))
    top=h+(level-.009-h)*lift
    feed.push([x+w*Math.cos(a),top,z+w*Math.sin(a)])
  }
  const side=Math.sign(x),free=1-bite
  feed.push([x+radius+jaw*bite,level-.009+(top-.004-level+.009)*free,z+.081],
    [x+radius+.009*bite,level-.022+(top-.016-level+.022)*free,z+.145],
    [x+radius,level-.089+Math.min(0,top-.03-level+.089)*free,z+.217],[x+radius-.047*side,level-.149,z+.32])
  if(turns===4&&Math.abs(x)<1){
    // Fall into the halyard bag on the aft face of the coachroof.
    feed.push([x-.01*side,1.668,1.13],[side*.55,1.575,1.15],[side*.53,1.5,1.12],[side*.525,1.42,1.115])
  }else{
    const deck=turns===3?.772:1.506
    const centreX=side*(turns===3?.785:1.07)
    const edge=turns===3?z+.29:3.036
    if(turns===4&&Math.abs(x)>1){
      feed.push([x+radius-side*.074,1.8,3.35],[side*1.228,1.789,3.38],[side*1.17,1.69,3.39])
    }
    const radiusX=turns===3?.067:.078
    for(let i=0;i<=55;i++){
      const a=i*Math.PI/12
      feed.push([centreX+radiusX*Math.cos(a),deck+i*.00055,edge+.154+.143*Math.sin(a)])
    }
  }
  return feed
}

// `spin` takes the parts that turn with the drum: both cheeks of the
// self-tailer, its jaws and the crown. The stripper arm stays with `metal`.
// Without `rig` the rope is left to whoever redraws it as it is worked.
export function winch(metal:Parts,rig:Lines|undefined,centre:Point,r:number,feed:Point[],color:number,turns:number,dark=false,spin=metal){
  const [x,y,z]=centre,entry=feed[feed.length-1],radius=r+.00645,full=2*Math.PI
  const level=y+(turns===3?.116:.122)
  winchRun(centre,r,feed,turns)
  const reach=rig?.run(feed,color,.006,entry?undefined:joinTangent(radius))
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
  const arm=x-lip-.019,seat=x-.037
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
  const port=cruiser?0x9b413b:0xb64a38,starboard=cruiser?0x2c7690:0x23608b
  const tube=sheetTube(port,starboard,cruiser)
  const material=ropeMaterial(0xffffff,true)
  const rope=new T.Mesh(tube.geometry,material)
  rope.name='Escotas de foque'
  rope.frustumCulled=false
  group.add(rope)
  const place=sheetBlocks(group,cruiser?4:6)
  const tip=new T.Vector3(),paid:[number,number]=[0,0]
  // The turns and tail of each primary winch are redrawn as they are
  // worked. Made fast, the sheet lies in the jaws over all its turns. To
  // ease it the tail comes out of the jaws first and the turns are thrown
  // off down to one, and the rope surges round the still drum. Hauling
  // again, the turns go back on before the tail is pressed into the jaws.
  const tails=new T.Group(),size=cruiser ? .073 : .067,full=cruiser?4:3
  tails.name='Chicotes de las escotas'
  group.add(tails)
  const hands=[-1,1].map((side,row)=>{
    const centre=drum(cruiser,side),tangent=joinTangent(size+.00645)
    const made=winchRun(centre,size,[],full)
    const rope=liveRope(row?starboard:port,material,made.length)
    rope.mesh.name='Chicote de escota'
    tails.add(rope.mesh)
    rope.write(made,tangent)
    return {rope,centre,tangent,free:0,drawn:0,until:-1,last:NaN,turn:0}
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
  /** Returns the metres of each sheet between the clew and its drum.
   * `time` in seconds lets the hands on the tails keep their own pace. */
  return (jib:T.Group,points:T.BufferAttribute|T.InterleavedBufferAttribute,angle:number,load:number,time?:number)=>{
    tip.fromBufferAttribute(points,points.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    for(let row=0;row<2;row++){
      const run=routes[row]
      run.update(tip,angle,load)
      paid[row]=tube.write(row,run.points)
      const drum=drums[row],hand=hands[row],length=paid[row]
      if(drum.low!==drum.low)drum.low=length
      else if(length<drum.low){
        drum.turn+=(drum.low-length)/reach
        drum.low=length
        hand.until=-1
      }else if(length-give>drum.low){
        drum.low=length-give
        // Rope is going out: keep the tail in hand for a moment more.
        if(time!==undefined)hand.until=time+.7
      }
      if(drum.pivot)drum.pivot.rotation.y=-drum.turn
      if(time!==undefined){
        const dt=time-hand.last
        hand.last=time
        // A jump in time, as when a replay is scrubbed, leaves it made fast.
        if(!(dt>=0&&dt<.5))hand.until=-1,hand.free=0
        else hand.free=T.MathUtils.clamp(hand.free+(time<hand.until?dt:-dt)/.55,0,1)
      }
      if(Math.abs(hand.free-hand.drawn)>.0005||hand.free!==hand.drawn&&hand.free%1===0){
        hand.drawn=hand.free
        const bite=1-T.MathUtils.smoothstep(hand.free,0,.45)
        const wraps=full-(full-1)*T.MathUtils.smoothstep(hand.free,.35,1)
        hand.rope.write(winchRun(hand.centre,size,[],full,wraps,bite),hand.tangent)
      }
      const turn=coverTurns(length)
      if(Math.abs(turn-hand.turn)>.002){
        hand.turn=turn
        hand.rope.braid(turn)
      }
      // Both wheels carry the same rope, so they turn by the same length.
      const passed=tip.distanceTo(run.car.enter),n=run.wheels.length
      for(let i=0;i<n;i++)place(n*row+i,run.wheels[i],passed,i?undefined:run.eye)
    }
    return paid
  }
}
