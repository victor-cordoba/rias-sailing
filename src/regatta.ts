import {shapeOf} from './hull-contact.ts'
import {coach} from './assistance.ts'
import {fleet} from './fleet.ts'
import type {Obstacle} from './navigation.ts'
import {rad,signed,start,step,wrap,type State} from './sim.ts'

type Point={x:number,z:number}
type Pose=Pick<State,'x'|'z'|'heading'>
export const breeze={from:15,wind:14},countdown=10
export const regattaStep=1/60
export const startLine={x:670,z:-325},alpha={x:340,z:-490},bravo={x:410,z:-240}
export const course=[startLine,alpha,bravo,startLine]
export const heading=(a:Point,b:Point)=>wrap(Math.atan2(b.x-a.x,a.z-b.z)/rad)
export const separation=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export const initialHeading=heading(startLine,alpha)
const half=36
function direction(a:number){return {x:Math.sin(a*rad),z:-Math.cos(a*rad)}}
function through(p:Point,n:Point){return (p.x-startLine.x)*n.x+(p.z-startLine.z)*n.z}
const normal=direction(initialHeading),right={x:-normal.z,z:normal.x}
function station(along:number,side:number){
  return {x:startLine.x+normal.x*along+right.x*side,z:startLine.z+normal.z*along+right.z*side}
}
export const pins=[station(0,-half),station(0,half),alpha,bravo]
export const startBoat=(lane=0)=>({...start(),...station(-42,lane),heading:initialHeading})
function gate(i:number){
  const inCourse=heading(course[i-1],course[i]),outCourse=heading(course[i],course[i+1])
  return direction(inCourse+signed(outCourse-inCourse)/2)
}
const axes=[normal,gate(1),gate(2),{x:-normal.x,z:-normal.z}]
export function markGate(leg:number,distance:number){
  return {x:course[leg].x-axes[leg].z*distance,z:course[leg].z+axes[leg].x*distance}
}
function along(p:Point,leg:number){
  const m=course[leg],n=axes[leg]
  return (p.x-m.x)*n.x+(p.z-m.z)*n.z
}
// Score a swept bow crossing in one direction only. A and B must be
// rounded outside the buoy, through a 41 m sector leaving it to port.
function bow(s:Pose){
  const d=direction(s.heading)
  return {x:s.x+4*d.x,z:s.z+4*d.z}
}
export function crossing(prev:Point,next:Point,leg:number){
  const u=along(prev,leg),v=along(next,leg)
  if(u>=0||v<0)return
  const f=-u/(v-u),m=course[leg],n=axes[leg]
  const side=(prev.z+(next.z-prev.z)*f-m.z)*n.x-(prev.x+(next.x-prev.x)*f-m.x)*n.z
  const valid=leg===0||leg===3?Math.abs(side)<=half:side>=4&&side<=45
  return {f,side,valid}
}
export function progress(){
  return {leg:0,finish:Infinity,recall:false,missed:false,rounding:0}
}
type Progress=ReturnType<typeof progress>
export function score(p:Progress,prev:Pose,s:State){
  if(p.leg>=4)return
  if(p.rounding){
    const a=course[p.rounding],b=course[p.rounding+1]
    if(separation(s,a)>50||signed(heading(s,b)-heading(s,a))>=90)p.rounding=0
  }
  const next=bow(s)
  if(along(next,p.leg)<0){p.missed=p.recall=false;return}
  const pass=crossing(bow(prev),next,p.leg)
  if(!pass)return
  const time=s.time-(1-pass.f)*regattaStep-countdown
  if(!p.leg&&time< -1e-7){p.recall=true;return}
  if(!pass.valid){p.missed=true;return}
  if(p.leg===1||p.leg===2)p.rounding=p.leg
  p.leg++
  p.missed=p.recall=false
  if(p.leg===4)p.finish=time
}

const crews=[
  {name:'Sálvora',color:0xda5137,lane:-18,radius:10},
  {name:'Ons',color:0x167d85,lane:12,radius:22},
  {name:'Arousa',color:0xf2b536,lane:24,radius:28}
]
function opponent(team:typeof crews[number]){
  return {...team,s:startBoat(team.lane),c:{...breeze,sheet:33,tiller:0},p:progress(),steerTo:0}
}
export type Rival=ReturnType<typeof opponent>
function advance(r:Rival){
  const {s,c,p,radius}=r
  const prev={x:s.x,z:s.z,heading:s.heading}
  let wanted=initialHeading
  if(r.steerTo===0&&p.leg>0)r.steerTo=1
  if(r.steerTo===1||r.steerTo===2){
    const a=course[r.steerTo],b=course[r.steerTo+1],d=separation(s,a)
    if(p.leg>r.steerTo&&d<radius*2&&signed(heading(s,b)-heading(s,a))>=90)r.steerTo++
  }
  if(r.steerTo===1||r.steerTo===2){
    const a=course[r.steerTo]
    wanted=heading(s,a)+Math.asin(Math.min(1,radius/separation(s,a)))/rad
  }else if(r.steerTo===3){
    wanted=p.leg<4?heading(s,startLine):heading(s,station(-66,r.lane*1.35))
    if(p.leg===4&&through(s,normal)<-49)r.steerTo=4
  }else if(r.steerTo===4)wanted=80
  c.tiller=-Math.max(-1,Math.min(1,signed(wanted-s.heading)/22))
  c.sheet=r.steerTo===4?88:coach(s,c).sheet
  step(s,c,regattaStep)
  score(p,prev,s)
  return prev
}

export function lineUp(){
  const player=progress(),rivals=crews.map(opponent)
  const {arm,radius}=fleet.j80
  const contacts:Obstacle[]=pins.map(({x,z})=>({x,z,radius:.65}))
  for(const r of rivals){
    const hull=shapeOf(r.s)
    for(let k=-1;k<=1;k++)contacts.push({x:r.s.x+arm*k*hull.dx,z:r.s.z+arm*k*hull.dz,radius,vx:0,vz:0,hull})
  }
  function tick(){
    let i=pins.length
    for(const r of rivals){
      const s=r.s,prev=advance(r),axis=direction(s.heading),back=direction(prev.heading)
      const hull=contacts[i].hull!
      hull.x=s.x
      hull.z=s.z
      hull.dx=axis.x
      hull.dz=axis.z
      hull.heel=s.heel*rad
      hull.turn=s.yaw*rad
      hull.vx=(s.x-prev.x)/regattaStep
      hull.vz=(s.z-prev.z)/regattaStep
      for(let j=-1;j<=1;j++){
        const disc=contacts[i++],d=arm*j
        disc.x=s.x+axis.x*d
        disc.z=s.z+axis.z*d
        disc.vx=(disc.x-prev.x-back.x*d)/regattaStep
        disc.vz=(disc.z-prev.z-back.z*d)/regattaStep
      }
    }
  }
  function rank(s:State){
    let position=1
    for(const r of rivals){
      if(r.p.leg>player.leg){position++;continue}
      if(r.p.leg!==player.leg)continue
      if(player.leg===4?r.p.finish<player.finish:
        separation(r.s,course[player.leg])<separation(s,course[player.leg]))position++
    }
    return position
  }
  return {player,rivals,contacts,tick,rank}
}
export type Regatta=ReturnType<typeof lineUp>

export function watchTime(seconds:number){
  const t=Math.floor(seconds)
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}

export function signals(race:Regatta,s:State){
  const {player:p}=race,leg=p.leg,t=Math.round((s.time-countdown)*60)/60
  const place=race.rank(s)+'º/4'
  if(leg===4)return {title:'Meta · '+place+' · '+watchTime(p.finish),hint:'Capitán → Reiniciar salida',target:startLine,card:'Meta'}
  const guide=p.rounding||leg
  const name=['Salida','Boya A','Boya B','Meta'][guide]
  const round=guide===1||guide===2
  const mark=course[guide],d=separation(s,mark)
  let target={...startLine}
  if(round){
    // Approach on a tangent. Aiming at the centre of the scoring gate
    // converges with the inside lane long before reaching the actual buoy.
    const aim=heading(s,mark)+Math.asin(Math.min(1,16/d))/rad
    const ray=direction(aim),ahead=Math.max(7,Math.sqrt(Math.max(0,d*d-16*16)))
    target={x:s.x+ray.x*ahead,z:s.z+ray.z*ahead}
  }
  if(p.missed||p.recall){
    // The bow must get back to the approach side before another pass.
    target=markGate(leg,leg===1||leg===2?16:0)
    target.x-=18*axes[leg].x
    target.z-=18*axes[leg].z
  }
  const delta=signed(heading(s,target)-s.heading)
  const turn=Math.abs(delta)<3?'Recto':(delta<0?'← ':'→ ')+Math.round(Math.abs(delta))+'°'
  const distance=Math.round(d)+' m'
  let title=place+' · '+name+' · '+watchTime(Math.max(0,t))
  let hint=turn+' · '+distance+(round?' · Baliza a babor':'')
  if(t<0){
    title='Salida en '+Math.ceil(-t)+' s · J/80'
    hint='Cruza entre las boyas rojas'
  }else if(leg===0&&t<4)title='¡Salida! · '+distance
  if(p.recall||p.missed){
    title=p.recall?'Salida anticipada':'Paso fuera de puerta'
    hint='Vuelve atrás · '+turn+' · '+Math.round(separation(s,target))+' m'
  }
  return {title,hint,target,card:name}
}
