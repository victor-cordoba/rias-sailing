import * as T from 'three/webgpu'

type Point=[number,number,number]

// Local geometry for the two independent sheets of the headsail.
// Dimensions in metres, estimated for play. Both drums wind clockwise.
export const ropeRadius=.006,sheaveRadius=.028,runRadius=.03455
const steps=12,approach=7
export const firstTurn=approach+1,secondTurn=firstTurn+steps+1
export const barrel=secondTurn+steps+1
export const joinAngle=1.08,joinRise=.014,pitch=.013/(Math.PI*2)
export const samplesPerSheet=barrel+15
// The J/80 leads each sheet through three wheels and the cruiser through two.
export const sheetTurns=(cruiser:boolean)=>cruiser?2:3
export const turnStart=(i:number)=>firstTurn+i*(steps+1)
export const barrelOf=(cruiser:boolean)=>turnStart(sheetTurns(cruiser))
export const samplesOf=(cruiser:boolean)=>barrelOf(cruiser)+15
// The last ring of the adjustable sheet and the first ring of the fixed
// wraps use the same helix tangent, even when the entry angle changes.
export function joinTangent(radius:number):Point{
  return [-radius*Math.sin(joinAngle),pitch,radius*Math.cos(joinAngle)]
}
// The primary winches stand on the seats 1.27 m aft of the bulkhead line,
// abreast of the trimmer, as in the J/Boats deck plan.
export const winchZ=1.27
// The J/80 carries a metre of track on each side of the coachroof. The car
// stands almost under the clew, as on the class boats, and the block hangs
// by its head from an eye on the car. `sheetLead` is its hub when upright.
export const leadArm=.046
export const leadTrack={x:.46,fore:-1.27,aft:-.45}
export function leadEye(side:number):Point{
  return [side*leadTrack.x,1.08,-1.05]
}
export function sheetLead(cruiser:boolean,side:number):Point{
  if(cruiser)return [side*.91,1.75,-.69]
  const [x,y,z]=leadEye(side)
  return [x,y+leadArm,z]
}
// From the car the J/80 sheet runs aft along the roof and over a standing
// block at its after corner, down to the cockpit.
export function sheetDeflector(side:number):Point{
  return [side*.52,1.111,-.02]
}
export function sheetReturn(cruiser:boolean,side:number):Point{
  return cruiser?[side*1.58,1.694,1.28]:[side*.76,.842,winchZ-.148]
}
export function drum(cruiser:boolean,side:number):Point{
  return cruiser?[side*1.345,1.827,2.97]:[side*.779,.829,winchZ]
}
export function drumAngle(x:number,z:number,radius:number,ex:number,ez:number){
  const dx=ex-x,dz=ez-z
  return Math.atan2(dz,dx)+Math.acos(radius/Math.hypot(dx,dz))
}

/** One wheel and the rope that turns round it, between any two points. `reach`
 * is the radius to the centre of the rope. The axis follows both tangents. */
export function block(centre:Point,reach=runRadius){
  const hub=new T.Vector3(...centre),axis=new T.Vector3(),tangent=new T.Vector3()
  const ra=new T.Vector3(),rb=new T.Vector3(),enter=new T.Vector3(),leave=new T.Vector3()
  let arc=0
  function bend(a:T.Vector3,b:T.Vector3){
    ra.subVectors(a,hub)
    rb.subVectors(b,hub)
    const A=Math.acos(Math.min(1,reach/ra.length())),B=Math.acos(Math.min(1,reach/rb.length()))
    ra.normalize();rb.normalize()
    axis.crossVectors(rb,ra).normalize()
    arc=2*Math.PI-Math.acos(T.MathUtils.clamp(ra.dot(rb),-1,1))-A-B
    ra.applyAxisAngle(axis,A)
    rb.applyAxisAngle(axis,-B)
    enter.copy(hub).addScaledVector(ra,reach)
    leave.copy(hub).addScaledVector(rb,reach)
  }
  function write(points:T.Vector3[],start:number,count=steps){
    tangent.crossVectors(axis,ra)
    for(let i=0;i<=count;i++){
      const a=arc*i/count
      points[start+i].copy(hub).addScaledVector(ra,reach*Math.cos(a)).addScaledVector(tangent,reach*Math.sin(a))
    }
  }
  return {hub,axis,enter,leave,bend,write}
}

export function sheetRoute(cruiser:boolean,side:number){
  const car=block(sheetLead(cruiser,side)),turn=block(sheetReturn(cruiser,side))
  const guide=new T.Vector3(),end=new T.Vector3()
  const [x,y,z]=drum(cruiser,side),radius=(cruiser ? .073 : .067)+.00645
  function target(a:number,p:T.Vector3){
    p.set(x+radius*Math.cos(a),y+joinRise+(a-joinAngle)*pitch,z+radius*Math.sin(a))
  }
  const points=Array.from({length:samplesOf(cruiser)},()=>new T.Vector3())
  const last=points.length-1,wrap=barrelOf(cruiser)
  function finish(a:number){
    // The contact angle shifts as the blocks swivel. Continue the
    // first wrap up to a fixed seam on the static turns, never via a kink.
    for(let i=wrap;i<=last;i++){
      const u=(i-wrap)/(last-wrap)
      target(a+(joinAngle-a)*u,points[i])
    }
  }
  function cruise(tip:T.Vector3,angle:number,load:number){
    // The windward sheet is eased outside the mast. Retain a little sag
    // under self weight and follow the real deformed clew on both tacks.
    const f=(-1.25-tip.z)/(car.hub.z-tip.z)
    const loose=.008*(1-load)+.026*(1-side*Math.tanh(angle/6))
    guide.lerpVectors(tip,car.hub,f)
    guide.x=side*Math.max(.17,side*guide.x)
    guide.y-=4*f*(1-f)*loose
    for(let i=0;i<=approach;i++){
      const u=i/approach
      points[i].lerpVectors(tip,guide,u)
      points[i].y-=4*f*f*u*(1-u)*loose
    }

    // The exit of one sheave is the external tangent of the next.
    // Solve from fixed centres every time, also when scrubbing a replay.
    turn.enter.copy(turn.hub)
    turn.leave.copy(turn.hub)
    let a=0
    for(let i=0;i<7;i++){
      a=drumAngle(x,z,radius,turn.leave.x,turn.leave.z)
      target(a,end)
      car.bend(guide,turn.enter)
      turn.bend(car.leave,end)
    }
    car.write(points,turnStart(0))
    turn.write(points,turnStart(1))
    finish(a)
  }
  // The block of the cruiser stands by its head on the arm of its post.
  const post=bracket(true,side,false)
  const eye=cruiser?new T.Vector3(post.postX,post.y+.047,post.postZ):new T.Vector3(...leadEye(side))
  const mid=block(sheetDeflector(side))
  const pull=new T.Vector3(),away=new T.Vector3(),stand=new T.Vector3(),tilt=new T.Vector3()
  const from=new T.Vector3(),to=new T.Vector3()
  function race(tip:T.Vector3,angle:number,load:number){
    const lee=.5+.5*side*Math.tanh(angle/6)
    const loose=.008*(1-load)+.052*(1-lee)
    // A loaded block lies along the pull of its sheet. The spring under it
    // keeps it on its feet when the sheet goes slack on the windward side.
    const spring=1.2-.7*load*lee
    mid.enter.copy(mid.hub)
    turn.enter.copy(turn.hub)
    turn.leave.copy(turn.hub)
    let a=0,sag=0
    for(let i=0;i<7;i++){
      a=drumAngle(x,z,radius,turn.leave.x,turn.leave.z)
      target(a,end)
      pull.subVectors(tip,eye).normalize()
      away.subVectors(mid.enter,eye).normalize()
      stand.addVectors(pull,away).normalize()
      stand.y+=spring
      // The wheel turns in the plane of the run aft and of its own lean,
      // so it rocks from side to side about the sheet and never lies flat.
      tilt.crossVectors(away,stand).normalize()
      stand.crossVectors(tilt,away)
      car.hub.copy(eye).addScaledVector(stand,leadArm)
      sag=loose*Math.min(1.5,tip.distanceTo(car.hub))
      // The slack sheet reaches the cheeks at an angle, from the end tangent
      // of its sag. Only the part inside the block lies in its plane.
      from.copy(tip)
      from.y-=4*sag
      from.addScaledVector(tilt,tilt.dot(car.hub)-tilt.dot(from))
      to.copy(mid.enter).addScaledVector(tilt,tilt.dot(car.hub)-tilt.dot(mid.enter))
      car.bend(from,to)
      mid.bend(car.leave,turn.enter)
      turn.bend(mid.leave,end)
    }
    for(let i=0;i<=approach;i++){
      const u=i/(approach+1)
      points[i].lerpVectors(tip,car.enter,u)
      points[i].y-=4*u*(1-u)*sag
    }
    car.write(points,turnStart(0))
    mid.write(points,turnStart(1))
    turn.write(points,turnStart(2))
    finish(a)
  }
  const update=cruiser?cruise:race
  /** Wheels in the order the sheet meets them. */
  const wheels=cruiser?[car,turn]:[car,mid,turn]
  return {points,car,turn,wheels,eye,update}
}

// Brackets are kept on the clear side of each wheel, outside the moving
// parts of both sheets. The upper one of the J/80 carries the standing block
// at the corner of the roof: its lead block rides the car instead. The two winches rotate in the same direction.
export function bracket(cruiser:boolean,side:number,lower:boolean){
  const [x,y,z]=lower?sheetReturn(cruiser,side):cruiser?sheetLead(true,side):sheetDeflector(side)
  const foot=cruiser?(lower?1.58:1.648):(lower ? .765 : 1.025)
  const dx=lower&&!cruiser ? .037 : !lower&&cruiser ? -side*.061 : 0
  const dz=lower&&!cruiser ? -.018 : !lower&&cruiser ? .024 : 0
  return {x,y,z,foot,postX:x+dx,postZ:z+dz}
}
