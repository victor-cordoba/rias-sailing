import {deepestShot} from './submarina-luz.ts'

// Each shot stores a position in metres, two angles in degrees and a lens.
// The coordinate frame is explicit. A pan through north never takes the long way.
export const formats=['16:9','9:16','4:5','1:1','21:9'] as const
export type Format=typeof formats[number]
export type Rig='vista'|'seguir'|'libre'
export type Anchor={x:number,z:number,heading:number}
export type Pose={x:number,y:number,z:number,yaw:number,tilt:number,mm:number,ev:number}
export type Take={rig:Rig,marks:Pose[],seconds:number,format:Format}
export const limit=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export const turn=(deg:number)=>((deg+180)%360+360)%360-180
const rad=Math.PI/180
export const ratioOf=(format:Format)=>{
  const [w,h]=format.split(':').map(Number)
  return w/h
}

// 36 mm along the greater dimension, even when the phone is upright.
// FOV in the UI is the angle along that edge. Three needs the vertical angle.
export const fieldOf=(mm:number,aspect=1)=>2*Math.atan(18/(mm*Math.max(1,aspect)))/rad
export const focalOf=(field:number,aspect=1)=>18/(Math.tan(field*rad/2)*Math.max(1,aspect))
export function fit(width:number,height:number,format:Format){
  const aspect=ratioOf(format)
  return {width:Math.max(1,Math.round(Math.min(width,height*aspect))),
    height:Math.max(1,Math.round(Math.min(height,width/aspect)))}
}
// Whole pixels and exact multiples of the format. A 21:9 still is 3822 × 1638.
export function stillSize(format:Format,mobile:boolean,limitPixels=mobile?4_194_304:8_294_400){
  const [w,h]=format.split(':').map(Number)
  const n=Math.max(1,Math.floor(Math.min(Math.sqrt(limitPixels/(w*h)),(mobile?2560:3840)/Math.max(w,h))))
  return {width:n*w,height:n*h}
}

export function onCourse(p:Pose,boat:Anchor):Pose{
  const h=boat.heading*rad,cos=Math.cos(h),sin=Math.sin(h)
  return {...p,x:boat.x+cos*p.x-sin*p.z,z:boat.z+sin*p.x+cos*p.z,yaw:turn(boat.heading+p.yaw)}
}
export function relative(p:Pose,boat:Anchor):Pose{
  const h=boat.heading*rad,cos=Math.cos(h),sin=Math.sin(h)
  const x=p.x-boat.x,z=p.z-boat.z
  return {...p,x:cos*x+sin*z,z:-sin*x+cos*z,yaw:turn(p.yaw-boat.heading)}
}
export function truck(p:Pose,forward:number,across:number,lift:number){
  const h=p.yaw*rad,c=Math.cos(h),s=Math.sin(h)
  return {...p,x:p.x+s*forward+c*across,z:p.z-c*forward+s*across,y:limit(p.y+lift,deepestShot,225)}
}
export const atHelm=():Pose=>({x:0,y:0,z:0,yaw:0,tilt:0,mm:18,ev:0})
export function chase(beam=13,astern=19,height=7):Pose{
  return {x:beam,y:height,z:astern,yaw:Math.atan2(-beam,astern)/rad,
    tilt:Math.atan2(2.6-height,Math.hypot(beam,astern))/rad,mm:34,ev:0}
}

// Forward of the keel, offset to port. The optical axis aims just
// below the waterline rather than at the normal deck target.
export function belowBow():Pose{
  const p=chase(-3.8,-4.4,-1.25)
  return {...p,tilt:8,mm:17}
}

// A monotonic cubic per component. Ease at the two ends, a shared tangent at
// every internal mark. No overshoot into the sea when the director levels off.
function cubic(a:number,b:number,c:number,d:number,t:number){
  const slope=(u:number,v:number)=>u*v<=0?0:2*u*v/(u+v)
  const u=slope(b-a,c-b),v=slope(c-b,d-c)
  return b+t*(u+t*(3*(c-b)-2*u-v+t*(u+v-2*(c-b))))
}
export function positionAt(marks:readonly Pose[],part:number):Pose{
  if(!marks.length)throw new RangeError('Falta el primer plano')
  if(marks.length===1||part<=0)return {...marks[0]}
  if(part>=1)return {...marks[marks.length-1]}
  const n=part*(marks.length-1),i=Math.floor(n),t=n-i
  const b=marks[i],c=marks[i+1],a=marks[i-1]??b,d=marks[i+2]??c
  const interp=(key:keyof Pose)=>cubic(a[key],b[key],c[key],d[key],t)
  const span=turn(c.yaw-b.yaw)
  return {x:interp('x'),y:interp('y'),z:interp('z'),
    yaw:turn(b.yaw+cubic(turn(a.yaw-b.yaw),0,span,span+turn(d.yaw-c.yaw),t)),
    tilt:interp('tilt'),ev:interp('ev'),
    mm:Math.exp(cubic(Math.log(a.mm),Math.log(b.mm),Math.log(c.mm),Math.log(d.mm),t))}
}

export const maxMarks=24
// No stored camera may inject simulation state or cross maps.
export function readTake(raw:string):Take|undefined{
  try{
    const {rig,marks,seconds,format}=JSON.parse(raw)
    if(!['vista','seguir','libre'].includes(rig)||!formats.includes(format)||
      !Number.isFinite(seconds)||seconds<2||seconds>90||!Array.isArray(marks)||!marks.length||marks.length>maxMarks)return
    const clean:Pose[]=[]
    for(const {x,y,z,yaw,tilt,mm,ev} of marks){
      if(![x,y,z,yaw,tilt,mm,ev].every(Number.isFinite)||Math.abs(x)>1e5||Math.abs(z)>1e5||
        y<(rig==='vista'?0:deepestShot)||y>225||Math.abs(tilt)>89||Math.abs(ev)>2||mm<7.99||mm>180.01)return
      clean.push({x,y,z,yaw:turn(yaw),tilt,ev,mm})
    }
    return {rig,marks:clean,seconds,format}
  }catch{return}
}
