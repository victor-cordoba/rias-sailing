import {course,breeze,type Regatta} from './regatta.ts'
import {signed,wrap,type Input,type State} from './sim.ts'

// Los últimos minutos navegados, diez muestras por segundo. La repetición los
// vuelve a colocar en el barco: no recalcula nada, así que siempre es igual.
const plain=['x','z','speed','yaw','heel','boom','leeway','sway','time','chop','rippleX','rippleZ','jibBack',
  'pitchHit','rollHit','crewSide','wire','board','hike'] as const
const angles=['heading','chopFrom'] as const
const trims=['tiller','sheet','wind'] as const
const rivalKeys=['x','z','speed','heel','boom','jibBack','time'] as const
const own=plain.length+angles.length+trims.length+1+7,each=rivalKeys.length+5
export const every=6

export function logbook(minutes=6,crews=3){
  const size=own+crews*each,room=minutes*600
  const data=new Float64Array(size*room),hands:State['hiker'][]=[]
  let head=0,count=0,ticks=0,boat:State['boat']|undefined,fleet=false
  const slot=(i:number)=>(head-count+i+room*2)%room*size
  function clear(){count=ticks=0;hands.length=0}
  function write(s:State,c:Input,race?:Pick<Regatta,'rivals'>){
    if(s.capsize||s.grounded)return
    if(ticks++%every)return
    if(count){
      const last=slot(count-1)
      const jump=Math.hypot(data[last]-s.x,data[last+1]-s.z)>25||s.time<data[last+8]
      if(jump||boat!==s.boat||fleet!==!!race){clear();ticks=1}
    }
    boat=s.boat
    fleet=!!race
    let n=head*size
    for(const k of plain)data[n++]=s[k]
    for(const k of angles)data[n++]=s[k]
    for(const k of trims)data[n++]=c[k]
    data[n++]=c.from
    data[n++]=s.kite.hoist;data[n++]=s.kite.fill;data[n++]=s.kite.side
    data[n++]=s.rig.main;data[n++]=s.rig.jib
    data[n++]=s.deck?.port??-1;data[n++]=s.deck?.starboard??-1
    race?.rivals.forEach(r=>{
      for(const k of rivalKeys)data[n++]=r.s[k]
      data[n++]=r.s.heading
      data[n++]=r.c.tiller
      data[n++]=r.s.kite.hoist;data[n++]=r.s.kite.fill;data[n++]=r.s.kite.side
    })
    hands[head]=s.hiker
    head=(head+1)%room
    count=Math.min(room,count+1)
  }
  /** Seconds since the first sample kept. Writes over the given state. */
  function read(at:number,s:State,c:Input,race?:Pick<Regatta,'rivals'>){
    if(!count)return
    const f=Math.max(0,Math.min(count-1,at*60/every)),i=Math.min(count-2,Math.floor(f)),u=count<2?0:f-i
    let a=slot(Math.max(0,i)),b=slot(Math.max(0,Math.min(count-1,i+1)))
    const line=()=>{const v=data[a]+(data[b]-data[a])*u;a++;b++;return v}
    const arc=()=>{const v=wrap(data[a]+signed(data[b]-data[a])*u);a++;b++;return v}
    const hand=hands[slot(Math.round(f))/size]
    for(const k of plain)s[k]=line()
    for(const k of angles)s[k]=arc()
    for(const k of trims)c[k]=line()
    c.from=arc()
    s.kite={...s.kite,hoist:line(),fill:line(),side:line()}
    s.rig={...s.rig,main:line(),jib:line()}
    const port=line(),starboard=line()
    s.deck=port<0?undefined:{port,starboard}
    s.hiker=hand
    s.capsize=undefined
    s.grounded=false
    s.aground=undefined
    s.kicked=0
    s.aback=s.risk=0
    race?.rivals.forEach(r=>{
      for(const k of rivalKeys)r.s[k]=line()
      r.s.heading=arc()
      r.c.tiller=line()
      // A new object: the race still holds the sail to go back to.
      r.s.kite={...r.s.kite,hoist:line(),fill:line(),side:line()}
    })
  }
  return {write,read,clear,get length(){return Math.max(0,count-1)*every/60}}
}
export type Logbook=ReturnType<typeof logbook>

// Barco fantasma: la mejor regata terminada en este dispositivo. El viento de
// la regata es siempre el mismo, así que dos intentos se pueden comparar.
export const ghostKey='ria-fantasma',beat=.25
const fields=5
export type Ghost={version:1,course:string,finish:number,track:number[]}
export const courseName=()=>[...course.flatMap(p=>[p.x,p.z]),breeze.from,breeze.wind].map(Math.round).join('_')
export function trail(){
  let track:number[]=[],whole=false
  return {
    clear(){track=[];whole=false},
    write(s:State){
      const i=track.length/fields
      if(!i)whole=s.time<beat
      if(!whole||s.time<i*beat-1e-6)return
      track.push(Math.round(s.x*100),Math.round(s.z*100),Math.round(wrap(s.heading)*10),Math.round(s.heel*10),Math.round(s.boom*10))
    },
    /** Only a race sailed in one go, from the first second, can be a ghost. */
    finished(finish:number):Ghost|undefined{
      return whole&&track.length>fields?{version:1,course:courseName(),finish,track:track.slice()}:undefined
    }
  }
}
export function readGhost(text:string|null):Ghost|undefined{
  if(!text)return
  try{
    const g=JSON.parse(text) as Ghost
    if(g.version!==1||g.course!==courseName()||!(g.finish>30&&g.finish<3600))return
    if(!Array.isArray(g.track)||g.track.length%fields||g.track.length>fields*4*3700||g.track.length<fields*2||!g.track.every(Number.isFinite))return
    return g
  }catch{return}
}
export function ghostAt({track}:Ghost,time:number){
  const last=track.length/fields-1,f=Math.max(0,time/beat)
  if(f>last+20)return
  const i=Math.min(last-1,Math.floor(f)),u=Math.min(1,f-i),a=i*fields,b=a+fields
  const mix=(k:number,scale:number)=>(track[a+k]+(track[b+k]-track[a+k])*u)/scale
  return {x:mix(0,100),z:mix(1,100),heading:wrap(track[a+2]/10+signed((track[b+2]-track[a+2])/10)*u),heel:mix(3,10),boom:mix(4,10)}
}
export type GhostPose=NonNullable<ReturnType<typeof ghostAt>>
export function compare(finish:number,best?:Ghost){
  if(!best)return 'Primera marca guardada. La próxima vez navegará contigo como barco fantasma'
  const gap=finish-best.finish,text=Math.abs(gap).toFixed(1).replace('.',',')+' s'
  return gap<0?'¡Nueva mejor marca, por '+text+'!':'A '+text+' de tu mejor marca'
}
