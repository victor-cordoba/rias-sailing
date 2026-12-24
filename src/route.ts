import {rad} from './sim.ts'

type Position={x:number,z:number}
type Motion=Position&{speed:number,heading:number,leeway?:number,sway?:number}

// Straight-line estimate at the current closing speed. No routing, hazards,
// forecasts or tacking allowance. Values in SI units except the heading.
export function minutesTo(boat:Motion,goal:Position){
  const u=goal.x-boat.x,v=goal.z-boat.z
  const range=Math.hypot(u,v)
  if(range<5)return 0
  const heading=(boat.heading+(boat.leeway??0))*rad
  const side=(boat.sway??0)*(Math.cos(boat.heading*rad)*u+Math.sin(boat.heading*rad)*v)
  const closing=(boat.speed*(Math.sin(heading)*u-Math.cos(heading)*v)+side)/range
  if(closing<=.15)return null
  return Math.ceil(range/closing/60)
}

// Four metres between fixes. At sea, retain the first fix and the latest
// manoeuvres when a long voyage fills the buffer. Keep the full 13 M
// San Simón–Rodas run at the original spacing.
export function logFix(track:Position[],s:Position){
  const tail=track.at(-1)
  if(tail&&Math.hypot(tail.x-s.x,tail.z-s.z)<4)return
  if(track.length>=8192){
    for(let i=1;i<2048;i++)track[i]=track[2*i]
    track.splice(2048,2048)
  }
  track.push({x:s.x,z:s.z})
}

// A passage of up to twelve marks placed by hand on the chart.
export const maxMarks=12,arrival=45
export type Passage={marks:Position[],done:number}
export const emptyPassage=():Passage=>({marks:[],done:0})
/** Distance along the marks still ahead, in metres. */
export function passageLength(from:Position,marks:readonly Position[]){
  let total=0,last=from
  for(const m of marks){
    total+=Math.hypot(m.x-last.x,m.z-last.z)
    last=m
  }
  return total
}
/** Drops a mark once it is close, or already abeam on the way to the next. */
export function advance(p:Passage,s:Position){
  if(p.marks.length+p.done<2||!p.marks.length)return false
  const [a,b]=p.marks,range=Math.hypot(a.x-s.x,a.z-s.z)
  const beyond=!!b&&range<90&&(s.x-a.x)*(b.x-a.x)+(s.z-a.z)*(b.z-a.z)>0
  if(range>arrival&&!beyond)return false
  p.marks.shift()
  p.done++
  return true
}
/** Whether a straight leg stays in open water. Samples closer than a pier. */
export function clearLeg(a:Position,b:Position,open:(p:Position)=>boolean){
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/12))
  for(let i=1;i<n;i++)if(!open({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}))return false
  return true
}
/** Saved marks: a short list of finite positions, or nothing. */
export function readMarks(value:unknown):Position[]{
  if(!Array.isArray(value)||value.length>maxMarks)return []
  const marks=value.map(v=>({x:Number(v?.x),z:Number(v?.z)}))
  return marks.every(m=>Number.isFinite(m.x)&&Number.isFinite(m.z))?marks:[]
}
export function passageWords(p:Passage,s:Motion){
  const [a]=p.marks
  if(!a)return
  const total=p.marks.length+p.done,left=passageLength(s,p.marks)
  let off=Math.atan2(a.x-s.x,-(a.z-s.z))/rad-s.heading
  off=((off+540)%360+360)%360-180
  const minutes=s.speed>.3?Math.ceil(left/s.speed/60):null
  const long=(m:number)=>m<185.2?Math.round(m)+' m':(m/1852).toFixed(2).replace('.',',')+' M'
  return {
    title:'Punto '+(p.done+1)+' de '+total+' · '+long(Math.hypot(a.x-s.x,a.z-s.z)),
    hint:Math.abs(Math.round(off))+'° '+(off<0?'babor':'estribor')+' · Quedan '+long(left)+
      (minutes===null?'':minutes<60?' · '+minutes+' min':' · '+Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0'))
  }
}
