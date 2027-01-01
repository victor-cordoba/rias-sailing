import {shapeOf} from './hull-contact.ts'
import {coach} from './assistance.ts'
import {fleet} from './fleet.ts'
import {crossingTraffic} from './guide.ts'
import {felt,funnel,puffs,shelter} from './lee.ts'
import {keepKite,readKite} from './kite-kept.ts'
import type {Kite} from './kite-trim.ts'
import type {Obstacle} from './navigation.ts'
import {beatAngle} from './polar.ts'
import {apparent,rad,signed,start,step,wrap,type State} from './sim.ts'

type Point={x:number,z:number}
type Pose=Pick<State,'x'|'z'|'heading'>
export const breeze={from:15,wind:14},countdown=10
export const regattaStep=1/60

// A reproducible, simulated wind for all four boats, in meteorological
// degrees FROM and knots. The starting sequence keeps its original values.
export function raceWind(time:number){
  const t=Math.max(0,time-countdown)
  const f=Math.min(1,t/9),gain=f*f*(3-2*f)
  const shift=1.65*Math.sin(.075*t)+.81*Math.sin(.162*t+.31)
  const gust=.46*Math.sin(.137*t)+.31*Math.sin(.278*t-.64)**3
  return {from:breeze.from+gain*shift,wind:breeze.wind+gain*gust}
}
/** Wind of the race at one place. Each crew sails in what the land leaves there. */
export type Air=(p:Point,time:number)=>typeof breeze
const openAir:Air=(_,time)=>raceWind(time)
// Cover of the land for the mean wind of the race, every 50 m and kept, so
// that four boats cost little and the same place always gives the same wind.
// It comes in with the shifts, after the gun: the start keeps its wind.
export function raceAir(land:(x:number,z:number)=>number,on=()=>true):Air{
  const cell=50,seen=new Map<string,readonly [number,number]>()
  const at=(i:number,j:number)=>{
    const key=i+','+j
    let v=seen.get(key)
    if(!v)seen.set(key,v=[shelter(land,i*cell,j*cell,breeze.from),funnel(land,i*cell,j*cell,breeze.from)])
    return v
  }
  return (p,time)=>{
    const open=raceWind(time),gain=Math.min(1,Math.max(0,time-countdown)/9)
    if(!gain||!on())return open
    const i=Math.floor(p.x/cell),j=Math.floor(p.z/cell),u=p.x/cell-i,v=p.z/cell-j
    const [a,b,c,d]=[at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1)]
    const mid=(k:0|1)=>gain*((a[k]*(1-u)+b[k]*u)*(1-v)+(c[k]*(1-u)+d[k]*u)*v)
    return felt(open.wind,open.from,puffs(mid(0),mid(1),p.x,p.z,time))
  }
}

// An upwind leg, then two broad reaches with a gybe between them. The
// line lies square to the mean wind, and is crossed downwind to finish.
export const startLine={x:670,z:-325},alpha={x:768,z:-692},bravo={x:535,z:-558}
export const course=[startLine,alpha,bravo,startLine]
export const heading=(a:Point,b:Point)=>wrap(Math.atan2(b.x-a.x,a.z-b.z)/rad)
export const separation=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
// Two degrees below the best angle, easier to hold. The leeway that keeps
// the track a little lower still decides when a mark can be laid.
export const closeHauled=beatAngle('j80',breeze.wind)+2
const layline=closeHauled+4
export const initialHeading=wrap(breeze.from-closeHauled)
/** Course to steer for a bearing. Beats, and tacks once the mark is laid. */
export function windward(s:Pick<State,'heading'>,aim:number,from:number,tack=false){
  const bearing=signed(aim-from),side=signed(s.heading-from)>0?1:-1
  // Bearing seen from this tack: positive while the mark is still ahead.
  const seen=bearing*side
  if(seen>=closeHauled||!tack&&seen<=-layline-2)return aim
  return wrap(from+(tack?-side:side)*closeHauled)
}
const half=36
function direction(a:number){return {x:Math.sin(a*rad),z:-Math.cos(a*rad)}}
function through(p:Point,n:Point){return (p.x-startLine.x)*n.x+(p.z-startLine.z)*n.z}
const normal=direction(heading(startLine,alpha)),right={x:-normal.z,z:normal.x}
function station(along:number,side:number){
  return {x:startLine.x+normal.x*along+right.x*side,z:startLine.z+normal.z*along+right.z*side}
}
export const pins=[station(0,-half),station(0,half),alpha,bravo]
// Close-hauled on starboard, on a track that meets the line at this lane.
export const startBoat=(lane=0,setback=25)=>({...start(),
  ...station(-setback,lane+setback*Math.tan(layline*rad)),heading:initialHeading,boom:-13})
// Upwind the ladder of the wind counts, not the straight line to the mark.
function remaining(s:Point,leg:number){
  const far=separation(s,course[leg])
  return leg===1?Math.max(far*.7,separation(startLine,alpha)-through(s,normal)):far
}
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
// Tack on the way out to the left, still well short of the first mark.
function early(s:Pose,from:number,corner:number){
  return signed(s.heading-from)<0&&(s.x-startLine.x)*right.x+(s.z-startLine.z)*right.z<corner
    &&through(s,normal)<separation(startLine,alpha)*.7
}
// Turning left through the wind stops the boat in the path of whoever sails
// a parallel course on that side, or meets a crew already on the new tack.
function blocked(s:Pose,others:readonly Pose[],yields:boolean){
  const d=direction(s.heading)
  return others.some(o=>{
    const x=o.x-s.x,z=o.z-s.z,ahead=x*d.x+z*d.z,side=x*-d.z+z*d.x
    if(Math.hypot(x,z)>36)return false
    return Math.abs(signed(o.heading-s.heading))<35?side<0&&(yields||ahead> -14):ahead> -6&&ahead<22&&side> -20&&side<12
  })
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
  return {leg:0,finish:Infinity,recall:false,missed:false,rounding:0,penalty:0}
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
  if(p.leg===4)p.finish=time+p.penalty
}

// Stagger the run-up, never the gun. The inside boat judges the line
// about two seconds earlier, still with its bow behind it at t=10 s.
const crews=[
  {name:'Sálvora',color:0xda5137,lane:-18,radius:10,setback:24,corner:-105,slack:3},
  {name:'Ons',color:0x167d85,lane:12,radius:22,setback:27,corner:-42,slack:6},
  {name:'Arousa',color:0xf2b536,lane:25,radius:28,setback:27,corner:-8,slack:8.5}
]
function opponent(team:typeof crews[number]){
  return {...team,s:startBoat(team.lane,team.setback),c:{...breeze,sheet:13,tiller:0},p:progress(),steerTo:0,room:0,hold:0,dodge:0,wronged:-Infinity,shout:false}
}
export type Rival=ReturnType<typeof opponent>

function yieldFor(r:Rival,side:number,duration:number){
  if(r.room<.05)r.dodge=side<0?1:-1
  r.hold=Math.max(r.hold,r.s.time+duration)
}

/** Who keeps clear: port tack, then the boat astern, then the windward one. */
export function keepsClear(a:Pose,b:Pose,from:number){
  const side=signed(from-a.heading)>0?1:-1,theirs=signed(from-b.heading)>0?1:-1
  if(side!==theirs)return side<0
  // Seen along the mean course, so that both crews reach the same answer.
  const h=(a.heading+signed(b.heading-a.heading)/2)*rad,x=b.x-a.x,z=b.z-a.z
  const ahead=x*Math.sin(h)-z*Math.cos(h),beam=x*Math.cos(h)+z*Math.sin(h)
  if(Math.abs(ahead)>8)return ahead>0
  // Wind over this side: a boat on the other side lies to leeward.
  return beam*side<0
}
export const foulTime=5,foulPause=20

// Predict the closest approach in a boat-aligned ellipse. Hold a decision
// through the turn instead of changing side every time the bows cross.
function giveRoom(r:Rival,player:State,from:number,human=false){
  const {s}=r
  const x=player.x-s.x,z=player.z-s.z
  if(x*x+z*z>42*42)return
  const a=s.heading*rad,dx=Math.sin(a),dz=-Math.cos(a)
  const along=x*dx+z*dz,side=z*dx-x*dz
  const angle=(player.heading+player.leeway-s.heading)*rad
  const ca=Math.cos(angle),sa=Math.sin(angle)
  const da=player.speed*ca-player.sway*sa-s.speed
  const ds=player.speed*sa+player.sway*ca
  // Do not run into the transom of a boat slowing down at a mark.
  if(along>4&&along<16&&Math.abs(side)<4.5&&da< -.1)return yieldFor(r,side,1.5)
  // A straight-line extrapolation across a buoy predicts a collision
  // even in two concentric lanes. Shorten the horizon through the turn.
  const rounding=separation(s,alpha)<36||separation(s,bravo)<36
  // A player cutting in can already be on our tangent while still astern.
  // Leave a gap early enough to turn on the proper side of the buoy.
  if(!rounding&&(r.steerTo===1||r.steerTo===2)&&r.p.leg===r.steerTo){
    const m=course[r.steerTo],dist=separation(s,m),h=player.heading*rad
    const projected=(player.x-m.x)*Math.cos(h)+(player.z-m.z)*Math.sin(h)
    if(dist<160&&Math.abs(projected-r.radius)<5.9&&along>(r.steerTo===1?-3:-10)&&along<19&&ca>.94)
      return yieldFor(r,side,4.5)
  }
  const beam=(rounding?3.28:4.56)+2.1*Math.abs(sa)
  const wa=1/(10*10),ws=1/(beam*beam)
  const closing=-(along*da*wa+side*ds*ws)
  const time=Math.max(0,Math.min(rounding?1.1:13,closing/(da*da*wa+ds*ds*ws+.00001)))
  const risk=(along+time*da)**2*wa+(side+time*ds)**2*ws
  if(risk>=1||along<0&&closing<=0&&risk>.55||along< -5||along>13&&da>=0)return
  // On starboard, hold course for a port-tack boat ducking the stern.
  if(r.steerTo===1&&sa>.7&&time>2.5)return
  // With right of way, hold the course and let the other boat go astern.
  // Only turn away when it is plainly not going to.
  if(!rounding&&r.steerTo<3&&!keepsClear(s,player,from)){
    if(time>2.2)return
    if(human&&along>0&&s.time>countdown&&s.time>r.wronged+foulPause){
      r.wronged=s.time
      r.shout=true
    }
  }
  yieldFor(r,side,3)
}
// Both reaches lie 135 degrees off the wind. The spinnaker goes up once
// the boat is round A and settled on her course, stays up through the gybe
// at B and comes down on the line. A crew that has to luff takes it in.
export function flown(r:Pick<Rival,'steerTo'|'p'|'s'>,twa:number){
  if(r.steerTo<2||r.p.leg<2||r.p.leg>3)return false
  return twa>(r.s.kite.up?88:112)
}
function advance(r:Rival,wind:typeof breeze,others:readonly State[],all:readonly State[],human?:State){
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
    // The finish is crossed in reverse. Keep separate lanes on both
    // sides of the line, especially for a close pair off mark B.
    wanted=p.leg<4?heading(s,station(0,-r.lane*.66)):heading(s,station(-66,-r.lane*1.35))
    if(p.leg===4&&through(s,normal)<-49)r.steerTo=4
  }else if(r.steerTo===4)wanted=80
  // Each crew picks a side of the course for its first tack.
  if(r.steerTo===1){
    wanted=windward(s,wanted,wind.from,early(s,wind.from,r.corner))
    if(signed(s.heading-wind.from)>closeHauled-6&&signed(wanted-wind.from)<0&&blocked(s,others,true))
      wanted=wrap(wind.from+closeHauled)
  }else if(!r.steerTo)wanted=wrap(wind.from-closeHauled)
  Object.assign(c,wind)
  if(r.steerTo<4)for(const other of all)if(other!==s)giveRoom(r,other,wind.from,other===human)
  // Ease back to racing trim more gradually than we spill drive. No
  // position or velocity overrides, all boats use the same J/80 physics.
  const yielding=s.time<r.hold
  r.room+=((yielding?1:0)-r.room)*(yielding ? .018 : .009)
  const phase=r.lane*.131
  const error=.49*Math.sin(s.time*.219+phase)+.22*Math.sin(s.time*.48+2*phase)
  const trim=.23*Math.sin(s.time*.152+phase)+.12*Math.sin(s.time*.243-phase)
  wanted+=error+(r.steerTo===1?8:3.6)*r.dodge*r.room
  // The windward boat keeps clear: luff along with a boat close to leeward.
  if(r.steerTo===1&&signed(s.heading-wind.from)<0)for(const o of others){
    const h=s.heading*rad,x=o.x-s.x,z=o.z-s.z
    const along=x*Math.sin(h)-z*Math.cos(h),side=x*Math.cos(h)+z*Math.sin(h)
    if(side>0||side< -9||Math.abs(along)>9||Math.abs(signed(o.heading-s.heading))>40)continue
    const up=Math.min(-27,signed(o.heading+6-wind.from))
    if(signed(wanted-wind.from)<up)wanted=wrap(wind.from+up)
  }
  c.tiller=-Math.max(-1,Math.min(1,signed(wanted-s.heading)/22))
  c.sheet=r.steerTo===4?88:Math.max(4,coach(s,c).sheet+trim-(p.leg===1?r.slack:.5*r.slack)-23*r.room)
  s.kite.up=flown(r,Math.abs(signed(wind.from-s.heading)))
  step(s,c,regattaStep)
  score(p,prev,s)
  return prev
}

// The state of a race put away halfway. Everything else is rebuilt.
const sea=['x','z','heading','speed','yaw','heel','boom','leeway','sway','time','chop','chopFrom'] as const
const crew=['steerTo','room','hold','dodge'] as const
type Tally=Omit<Progress,'finish'>&{finish:number|null}
export type RaceLog={player:Tally,rivals:{s:Record<typeof sea[number],number>,p:Tally,crew:Record<typeof crew[number],number>,kite?:Kite}[]}
const numbers=<K extends string>(from:Record<K,number>,keys:readonly K[])=>
  Object.fromEntries(keys.map(k=>[k,from[k]])) as Record<K,number>
const tally=(p:Progress):Tally=>({...p,finish:Number.isFinite(p.finish)?p.finish:null})
const recount=(p:Tally):Progress=>({leg:p.leg,finish:p.finish??Infinity,recall:!!p.recall,missed:!!p.missed,rounding:p.rounding,penalty:p.penalty>0?p.penalty:0})
export function raceLog(race:Pick<Regatta,'player'|'rivals'>):RaceLog{
  return {player:tally(race.player),
    rivals:race.rivals.map(r=>({s:numbers(r.s,sea),p:tally(r.p),crew:numbers(r,crew),kite:keepKite(r.s.kite)}))}
}
export function validLog(log:unknown):log is RaceLog{
  const v=log as RaceLog
  const whole=(p:Tally)=>[0,1,2,3,4].includes(p.leg)&&[0,1,2].includes(p.rounding)&&(p.leg===4)===(typeof p.finish==='number')
  return !!v&&whole(v.player)&&v.player.leg<4&&v.rivals.length===crews.length&&v.rivals.every(r=>whole(r.p)
    &&sea.every(k=>Number.isFinite(r.s[k]))&&crew.every(k=>Number.isFinite(r.crew[k])))
}

export function lineUp(log?:RaceLog,air=openAir){
  const player=log?recount(log.player):progress(),rivals=crews.map(opponent)
  log?.rivals.forEach((old,i)=>{
    Object.assign(rivals[i].s,old.s)
    Object.assign(rivals[i],old.crew)
    rivals[i].p=recount(old.p)
    // Races saved before the sail was kept: a crew on a reach has it set.
    const {s,c}=rivals[i],kite=readKite(old.kite)
    if(kite)s.kite=kite
    else if(flown(rivals[i],180))s.kite={up:true,hoist:1,fill:1,side:-Math.sign(apparent(s,{...c,...air(s,s.time)}).angle)||1}
  })
  const {arm,radius}=fleet.j80
  const contacts:Obstacle[]=pins.map(({x,z})=>({x,z,radius:.65}))
  for(const r of rivals){
    const hull=shapeOf(r.s)
    for(let k=-1;k<=1;k++)contacts.push({x:r.s.x+arm*k*hull.dx,z:r.s.z+arm*k*hull.dz,radius,vx:0,vz:0,hull})
  }
  let foul:{name:string,time:number}|undefined
  function tick(boat?:State){
    let i=pins.length
    // Crews further down the list also keep clear of the ones above.
    const ahead=boat?[boat]:[],all=[...ahead,...rivals.map(r=>r.s)]
    for(const r of rivals){
      const s=r.s,prev=advance(r,air(s,s.time),ahead,all,boat),axis=direction(s.heading),back=direction(prev.heading)
      ahead.push(s)
      if(r.shout){
        r.shout=false
        if(player.leg<4){
          player.penalty+=foulTime
          foul={name:r.name,time:s.time}
        }
      }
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
        remaining(r.s,player.leg)<remaining(s,player.leg))position++
    }
    return position
  }
  return {player,rivals,contacts,air,tick,rank,get foul(){return foul}}
}
export type Regatta=ReturnType<typeof lineUp>

export function watchTime(seconds:number){
  const t=Math.floor(seconds)
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}

export function signals(race:Regatta,s:State){
  const {player:p}=race,leg=p.leg,t=Math.round((s.time-countdown)*60)/60
  const place=race.rank(s)+'º/4'
  if(leg===4)return {title:'Meta · '+place+' · '+watchTime(p.finish),hint:'',target:startLine,mark:startLine,card:'Meta',beating:false}
  const guide=p.rounding||leg
  const name=['Salida','Boya A','Boya B','Meta'][guide]
  const round=guide===1||guide===2
  const mark=course[guide],d=separation(s,mark)
  let target={...startLine},beating=''
  if(round){
    // Approach on a tangent. Aiming at the centre of the scoring gate
    // converges with the inside lane long before reaching the actual buoy.
    const aim=heading(s,mark)+Math.asin(Math.min(1,16/d))/rad
    const ray=direction(aim),ahead=Math.max(7,Math.sqrt(Math.max(0,d*d-16*16)))
    target={x:s.x+ray.x*ahead,z:s.z+ray.z*ahead}
    if(guide===1&&!p.rounding){
      const from=race.air(s,s.time).from,port=signed(s.heading-from)>0
      let steer=windward(s,aim,from,early(s,from,-60))
      const tack=signed(steer-from)>0!==port&&d>30
      const crowd=tack&&blocked(s,race.rivals.map(r=>r.s),false)
      const other=crossingTraffic(s,race.contacts,{lookout:12,clear:5})
      // Port tack gives way under the stern. Wait for clear water to tack.
      if(port&&(other||crowd))steer=wrap(from+(other?Math.min(115,signed(s.heading-from)+30):closeHauled))
      else if(other&&!tack)steer=wrap(steer-other*16)
      if(steer!==aim){
        const h=direction(steer)
        target={x:s.x+h.x*60,z:s.z+h.z*60}
        beating=other?'Deja paso':'Ceñida'
      }
      if(signed(steer-from)>0!==port&&d>30)beating='Vira'
    }
  }
  if(p.missed||p.recall){
    // The bow must get back to the approach side before another pass.
    target=markGate(leg,leg===1||leg===2?16:0)
    target.x-=18*axes[leg].x
    target.z-=18*axes[leg].z
  }
  const delta=signed(heading(s,target)-s.heading)
  const turn=Math.abs(delta)<3?'Recto':Math.round(Math.abs(delta))+'° '+(delta<0?'Bab.':'Estr.')
  const distance=Math.round(d)+' m'
  let title=place+' · '+name+' · '+watchTime(Math.max(0,t))
  // On the two reaches, once round the buoy and with the wind abaft the beam.
  const hoist=leg>1&&!p.rounding&&!s.kite.up&&d>70&&Math.abs(signed(race.air(s,s.time).from-s.heading))>95
  let hint=turn+' · '+distance+(beating?' · '+beating:hoist?' · Iza el spinnaker':round?' · Baliza a babor':'')
  if(t<0){
    title='Salida en '+Math.ceil(-t)+' s · J/80'
    hint='Cruza entre las boyas rojas'
  }else if(leg===0&&t<4)title='¡Salida! · '+distance
  if(p.recall||p.missed){
    title=p.recall?'Salida anticipada':'Paso fuera de puerta'
    hint='Vuelve atrás · '+turn+' · '+Math.round(separation(s,target))+' m'
  }
  const {foul}=race
  if(foul&&s.time-foul.time<5){
    title='Falta a '+foul.name+' · +'+foulTime+' s'
    hint='Tenía preferencia. Suma '+p.penalty+' s'
  }
  // The buoy itself, or the way back when it has to be passed again.
  return {title,hint,target,mark:p.missed||p.recall?target:mark,card:name,beating:!!beating}
}
