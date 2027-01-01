import {alongside,beside,docking,fendered,harbourBerth,heads,settle,type Berth,type Harbour,type Way} from './berth.ts'
import {idle,motored} from './engine.ts'
import type {Obstacle} from './navigation.ts'
import {knot,rad,signed,type Input,type State} from './sim.ts'
import {far} from './world.ts'

// Amarrar durante la navegación libre, en los mismos amarres de visitantes de
// la lección. El barco lleva puesto `berth` solo mientras maniobra ante uno.
const places=Object.keys(heads) as Harbour[]
/** Metres from which the crew points out a berth, with the sails down. */
const sight=500
type Mark={x:number,z:number}
// The way in from open water, outermost mark first, and the breakwaters that
// stand in between as [x, z, x, z]. Read off the obstacles of port.ts.
const ways:Record<Harbour,{marks:readonly Mark[],walls:readonly (readonly [number,number,number,number])[]}>={
  vigo:{marks:[{x:332,z:95},{x:328,z:145},{x:412,z:166}],walls:[[350,112,358,140],[350,112,600,240],[400,176,316,192]]},
  baiona:{marks:[{x:-9370,z:13230},{x:-9385,z:13335}],walls:[[-9760,13230,-9420,13292]]}
}
const crosses=(a:Mark,b:Mark,[cx,cz,dx,dz]:readonly [number,number,number,number])=>{
  const side=(px:number,pz:number,qx:number,qz:number,x:number,z:number)=>(qx-px)*(z-pz)-(qz-pz)*(x-px)
  return side(a.x,a.z,b.x,b.z,cx,cz)*side(a.x,a.z,b.x,b.z,dx,dz)<0&&side(cx,cz,dx,dz,a.x,a.z)*side(cx,cz,dx,dz,b.x,b.z)<0
}
/** Next point to make for on the way to the mouth of a berth, and what is left by water. */
function wayIn(from:Mark,place:Harbour,mouth:Mark){
  const {marks,walls}=ways[place],route=[...marks,mouth]
  let i=route.length-1
  while(i>0&&walls.some(w=>crosses(from,route[i],w)))i--
  let left=Math.hypot(route[i].x-from.x,route[i].z-from.z)
  const leg=left
  for(let j=i+1;j<route.length;j++)left+=Math.hypot(route[j].x-route[j-1].x,route[j].z-route[j-1].z)
  return {mark:route[i],leg,left,last:i===route.length-1}
}

export const moored=(s:State)=>!!s.berth?.lines.some(l=>l.on)
/** Engine on, sails down and nothing else in hand. */
const ready=(s:State)=>motored(s.boat)&&s.rig.plan==='down'&&s.rig.main<.05&&s.rig.jib<.05&&
  !s.anchor&&!s.overboard&&!s.capsize&&!s.grounded&&Math.abs(s.speed)<4.5*knot

// Water in front of the berth from which the instructions can bring her in.
// Once inside, she has to go `slack` metres further out to lose it.
function within(s:State,b:Berth,slack=0){
  const {gap,aft,skew}=alongside(s,b)
  if(b.way==='stern')return slack?gap>-2&&gap<36&&Math.abs(aft)<7+gap*.12&&Math.abs(skew)<85:
    gap>12&&gap<30&&Math.abs(aft)<3+gap*.08&&skew>-30&&skew<22&&s.speed<.8
  return slack?aft>-4-slack&&aft<48+slack&&gap>-1.2&&gap<6+slack+Math.max(0,aft-9)*.6&&Math.abs(skew)<85:
    aft>16&&aft<48&&gap>1&&gap<5+(aft-9)*.55&&skew>-60&&skew<8
}
function find(s:State):Berth|undefined{
  if(far||!motored(s.boat))return
  for(const place of places){
    if(Math.hypot(s.x-heads[place].x,s.z-heads[place].z)>250)continue
    for(const way of heads[place].ways){
      const b=harbourBerth(place,way,s.boat)
      if(within(s,b))return b
    }
  }
}
// The instructions of the lesson speak of a wheel. A tiller goes the other way.
const other=(hand:string)=>hand==='babor'?'estribor':'babor'
export const helmWords=(text:string)=>text
  .replace(/\b(r)ueda( a (babor|estribor))?/gi,(_,r,to,hand)=>(r==='R'?'C':'c')+'aña'+(to?' a '+other(hand):''))
  .replace(/: (babor|estribor)$/,(_,hand)=>': caña a '+other(hand))

export function harbourStay(){
  let berth:Berth|undefined,drill:ReturnType<typeof docking>|undefined,pier:Obstacle|undefined
  // After casting off she is not offered a berth again until she is clear of this one.
  let left:{x:number,z:number}|undefined
  function take(s:State,b:Berth|undefined){
    s.berth=berth=b
    drill=b&&docking(b.lines.every(l=>l.on))
    pier=b&&fendered(b)
    if(b)s.engine??=idle()
  }
  return {
    /** One step of free sailing. Returns the soft edge of the pontoon in use. */
    update(s:State,c:Input){
      if(s.berth!==berth)take(s,s.berth)
      if(berth&&!moored(s)){
        const {gap,aft}=alongside(s,berth),out=berth.leaving&&(drill?.score.done||Math.hypot(gap,aft)>40)
        if(out||berth.boat!==s.boat||!ready(s)||!berth.leaving&&!within(s,berth,6)){
          left=berth.leaving?{x:berth.x,z:berth.z}:undefined
          take(s,undefined)
        }
      }
      if(!berth&&ready(s)){
        if(left&&Math.hypot(s.x-left.x,s.z-left.z)>60)left=undefined
        const near=left?undefined:find(s)
        if(near)take(s,near)
      }
      drill?.update(s,c)
      return pier
    },
    /** Free sailing is over, or the boat has been put somewhere else. */
    clear(s:State){
      if(s.berth===berth)s.berth=undefined
      berth=drill=pier=left=undefined
    },
    knock(){drill?.knock()},
    get busy(){return !!drill&&drill.phase!=='fast'},
    /** What the crew says, or nothing when there is no berth at hand. */
    words(s:State):{title:string,hint:string}|undefined{
      if(berth&&drill){
        const {hint,task}=drill.score,say=s.boat==='j80'?helmWords(task):task
        return {title:drill.phase==='fast'?'Amarrado en '+berth.port:hint,hint:say}
      }
      if(far||left||!ready(s))return
      let best:{leg:number,left:number,last:boolean,turn:number,name:string}|undefined
      for(const place of places){
        // The mouth of the alongside berth: from there the instructions begin.
        const b=harbourBerth(place,'port',s.boat==='j80'?'j80':'oceanis'),{off,back}=heads[place],h=b.heading*rad
        const mouth={x:b.x+off*Math.cos(h)-back*Math.sin(h),z:b.z+off*Math.sin(h)+back*Math.cos(h)}
        const {mark,leg,left:water,last}=wayIn(s,place,mouth)
        if(water>sight||water>(best?.left??Infinity))continue
        // At the mouth she turns in towards a point just off the face of the pontoon.
        const near=last&&leg<16,u=beside(b.boat!)+4,goal=near?{x:b.x+u*Math.cos(h)-16*Math.sin(h),z:b.z+u*Math.sin(h)+16*Math.cos(h)}:mark
        const to=near&&alongside(s,b).aft<20?b.heading:Math.atan2(goal.x-s.x,s.z-goal.z)/rad
        best={leg,left:water,last,turn:signed(to-s.heading),name:b.port!}
      }
      if(!best)return
      const turn=Math.round(Math.abs(best.turn)/5)*5,hand=best.turn<0?'babor':'estribor'
      const course=turn<10?'por la proa':turn>150?'por la popa. Da la vuelta':turn+'° a '+hand,m=Math.max(10,Math.round(best.leg/10)*10)+' m, '
      return {title:'Amarre libre · '+best.name,hint:best.leg>=16&&turn>150?(best.last?'A ':'Bocana a ')+m+course
        :!best.last?'Bocana a '+m+course
        :best.leg<16?'Pon la proa al pantalán: '+(turn<10?'avante despacio':course)+'. O entra de popa'
        :'A '+m+course+'. Ve despacio'}
    }
  }
}

/** What the voyage keeps of a boat made fast: the harbour and how she lies. */
export type Stay={place:Harbour,way:Way}
export function keepStay(s:State):Stay|undefined{
  const b=s.berth,place=places.find(p=>heads[p].name===b?.port)
  return b&&place&&!b.leaving&&b.lines.every(l=>l.on)?{place,way:b.way}:undefined
}
/** The berth again with every line on, or nothing if the note or the boat's place do not fit. */
export function readStay(v:unknown,s:State):Berth|undefined{
  const {place,way}=(v??{}) as Partial<Stay>
  if(far||!place||!places.includes(place)||!(heads[place].ways as readonly unknown[]).includes(way)||!motored(s.boat)||s.rig.plan!=='down')return
  const b=harbourBerth(place,way!,s.boat),{gap,aft,skew}=alongside(s,b)
  if(Math.abs(gap)>1.5||Math.abs(aft)>2||Math.abs(skew)>15)return
  settle(b)
  return b
}
