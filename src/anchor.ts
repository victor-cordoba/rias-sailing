import {knot,rad,signed,type Input,type State} from './sim.ts'
import type {BoatId} from './fleet.ts'

// Ground tackle of the two keelboats: a plough anchor on 8 mm chain. Weights,
// windage and holding are rounded figures for the game, not a table to trust.
export type Bottom='sand'|'mud'|'rock'
export type Anchor={x:number,z:number,depth:number,bottom:Bottom,
  /** Chain paid out and chain ordered, in metres. */
  out:number,goal:number,
  /** How deep it has dug in, 0 to 1, and towards which bearing. */
  set:number,bearing:number,
  /** Newtons on the chain, metres dragged since it last held, speed of drag. */
  load:number,dragged:number,drag:number}
export const tackle={
  j80:{chain:50,area:10,mass:1500,hold:2600,bow:4,rise:1.02,screw:520},
  oceanis:{chain:60,area:22,mass:5600,hold:5200,bow:5.38,rise:1.28,screw:1100}
} as const
type Moored=keyof typeof tackle
export const anchors=(id:BoatId):id is Moored=>id==='j80'||id==='oceanis'
const chain=12
const grip={sand:1,mud:.72,rock:.2}
export const bottomNames={sand:'arena',mud:'fango',rock:'roca'}

/** Chain that hangs clear of the bottom under a given pull. */
export const hanging=(height:number,load:number)=>Math.sqrt(height*height+2*height*load/chain)
/** Distance from the anchor to the bow, and angle at which the chain lifts. */
export function catenary(height:number,out:number,load:number){
  const pull=Math.max(20,load),free=hanging(height,pull)
  if(out<=height)return {reach:0,lift:90}
  const taut=Math.sqrt(out*out-height*height)
  const reach=out>=free?Math.min(taut,out-free+pull/chain*Math.acosh(1+height*chain/pull)):taut
  const lift=out>=free?0:Math.max(0,Math.atan(height/taut-chain*taut/(2*pull))/rad)
  return {reach,lift}
}
export function roller(s:Pick<State,'x'|'z'|'heading'|'boat'>){
  const h=s.heading*rad,bow=anchors(s.boat)?tackle[s.boat].bow:4
  return {x:s.x+Math.sin(h)*bow,z:s.z-Math.cos(h)*bow}
}
export type Ground={depth:number,bottom:Bottom}
/** Why the anchor cannot go down here and now, or nothing. */
export function refusal(s:State,ground:Ground){
  if(!anchors(s.boat))return 'Este barco no lleva ancla'
  if(s.rig.main>.02||s.rig.jib>.02)return 'Arría las velas para fondear'
  if(Math.hypot(s.speed,s.sway)>1.2*knot)return 'Para el barco para fondear'
  const most=Math.floor(tackle[s.boat].chain/2.5-tackle[s.boat].rise)
  if(ground.depth>most)return 'Fondo '+Math.round(ground.depth)+' m · Máximo '+most
}
export function letGo(s:State,ground:Ground){
  const {x,z}=roller(s)
  s.anchor={x,z,...ground,out:0,goal:Math.ceil(ground.depth+2),set:.2,bearing:0,load:0,dragged:0,drag:0}
}
/** Next order for the windlass. Below the depth, the anchor comes home. */
export function windlass(s:State,metres:number){
  const a=s.anchor
  if(!a||!anchors(s.boat))return
  const goal=Math.round((a.goal+metres)/5)*5
  a.goal=metres<0&&goal<a.depth+tackle[s.boat].rise?0:Math.min(tackle[s.boat].chain,goal)
}
export function rideAnchor(s:State,c:Input,dt:number){
  const a=s.anchor
  if(!a)return
  if(!anchors(s.boat)){s.anchor=undefined;return}
  const kit=tackle[s.boat],height=a.depth+kit.rise
  // The windlass hauls at half a metre a second and slower under load.
  const rate=a.goal>a.out?1.5:.55/(1+a.load/1500)
  a.out+=Math.max(-rate*dt,Math.min(rate*dt,a.goal-a.out))
  if(!a.goal&&a.out<.05){s.anchor=undefined;return}
  const bow=roller(s),dx=a.x-bow.x,dz=a.z-bow.z,range=Math.hypot(dx,dz)
  const off=signed(c.from-s.heading)*rad
  const wind=.68*kit.area*(c.wind*knot)**2*(1+1.4*Math.sin(off)**2)*(1+1.5*(s.rig.main+s.rig.jib))
  // A hull without way is blown down until the chain stops it.
  const push=wind/kit.mass*dt
  s.speed-=Math.cos(off)*push*.3
  s.sway-=Math.sin(off)*push*1.2
  const h=s.heading*rad,ux=range>.01?dx/range:Math.sin(h),uz=range>.01?dz/range:-Math.cos(h)
  const ahead=ux*Math.sin(h)-uz*Math.cos(h),abeam=ux*Math.cos(h)+uz*Math.sin(h)
  // Astern the screw loads the chain. Ahead, towards the anchor, it eases it.
  const thrust=-(s.engine?.power??0)*ahead*kit.screw
  const load=Math.max(0,wind+(thrust<0?2.4:1)*thrust)
  const {reach,lift}=catenary(height,a.out,load)
  const up=a.out<height*1.08
  if(up){
    // Up and down: the anchor breaks out and hangs from the bow.
    a.set=0
    if(!a.goal){
      a.x-=dx*Math.min(1,dt*2);a.z-=dz*Math.min(1,dt*2)
      a.load=0
      return
    }
  }
  const taut=Math.max(0,Math.min(1,(range-reach+1.5)/1.5))
  a.load+=(load*taut-a.load)*(1-Math.exp(-dt/.8))
  // Buried, it resists along the bottom. Lifted by a short chain, it ploughs.
  const angle=Math.max(.1,1-lift/24),toward=Math.atan2(-dx,dz)/rad
  if(a.load>80){
    const swing=signed(toward-a.bearing)
    if(Math.abs(swing)>70&&a.set>.3)a.set=Math.max(.3,a.set-dt*.12)
    a.bearing+=swing*(1-Math.exp(-dt/14))
  }
  const resist=kit.hold*grip[a.bottom]*(.14+.86*a.set)*angle
  const beyond=a.load-resist
  const creep=beyond>0&&range>.5?Math.min(.9,beyond/1800+.05):0
  a.x-=ux*creep*dt;a.z-=uz*creep*dt
  a.dragged=creep?a.dragged+creep*dt:Math.max(0,a.dragged-dt*.15)
  // Eased for the crew: a single jerk is not worth an alarm.
  a.drag+=(creep-a.drag)*(1-Math.exp(-dt/4))
  if(!creep&&a.drag<.004)a.drag=0
  // It digs in with a steady, horizontal pull, sooner if it creeps a little.
  const bite=Math.min(1,a.load/(kit.hold*.35))*angle
  a.set=Math.min(a.bottom==='rock'?.35:1,a.set+dt*bite*(creep?.13:.03))
  if(creep>.6)a.set=Math.max(0,a.set-dt*.1)
  // The chain leads from the bow, so a loaded one swings it round to the wind.
  s.yaw+=kit.bow*abeam*a.load*taut/kit.mass*.55*dt/(8.8*rad)
  s.yaw*=Math.exp(-dt*taut*Math.min(1.6,.35+a.load/kit.mass))
  const over=range-reach
  if(over<=0)return
  const turn=s.yaw*rad
  const away=-(ahead*s.speed+abeam*(s.sway+kit.bow*turn))
  const force=Math.max(0,Math.min(1.6,over*.5+away*1.1))
  s.speed+=ahead*force*dt
  s.sway+=abeam*force*dt
  s.yaw+=kit.bow*abeam*force*dt/(8.8*rad)
}
/** Circle around the anchor that the whole boat can sweep. */
export function swinging(s:State){
  const a=s.anchor
  if(!a||!anchors(s.boat)||a.out<=a.depth)return
  const kit=tackle[s.boat]
  return Math.sqrt(Math.max(0,a.out**2-(a.depth+kit.rise)**2))+2*kit.bow
}
/** Chain advised for the depth and the wind, in steps of five metres. */
export function advised(s:State,c:Input){
  const a=s.anchor!,kit=tackle[s.boat as Moored],height=a.depth+kit.rise
  const need=Math.max(4*height,1.1*hanging(height,.68*kit.area*(c.wind*knot)**2*1.25))
  return Math.min(kit.chain,Math.ceil(need/5)*5)
}
export function anchorWords(s:State,c:Input){
  const a=s.anchor
  if(!a||!anchors(s.boat))return
  const m=(v:number)=>Math.round(v)+' m',want=advised(s,c),fixed='Cadena '+m(a.out)+' · Fondo '+m(a.depth)+', '+bottomNames[a.bottom]
  if(!a.goal)return {title:'Levando el ancla',hint:'Quedan '+m(a.out)}
  const astern=(s.engine?.lever??0)<-.05
  if(a.drag>.02&&a.dragged>(astern&&a.set<.9&&a.drag<.3?14:2.5))return {title:'¡El ancla garrea!',
    hint:a.bottom==='rock'?'La roca no agarra: leva y busca arena':astern?'Motor en punto muerto'
      :a.goal<want?'Larga cadena hasta '+m(want)
      :a.goal===tackle[s.boat].chain?'Demasiado viento: avante despacio para aliviarla':'Avante despacio, o leva y vuelve a fondear'}
  if(a.goal<want)return {title:fixed,hint:'Larga cadena hasta '+m(want)}
  if(a.out<a.goal-1)return {title:fixed,hint:'Largando hasta '+m(a.goal)}
  if(a.set<.45&&a.bottom!=='rock')return {title:fixed,hint:astern?'Clavando el ancla: '+Math.round(a.set/.45*100)+' %':'Da atrás despacio para clavarla'}
  if(astern||(s.engine?.lever??0)>.05)return {title:'Ancla clavada',hint:'Motor en punto muerto'}
  return {title:a.bottom==='rock'?'Fondeado en roca: agarra mal':'Fondeado · '+m(a.out)+' de cadena',hint:'Giras en un círculo de '+m(swinging(s)??0)}
}
export type Kept=Pick<Anchor,'x'|'z'|'depth'|'bottom'|'out'|'goal'|'set'|'bearing'>
export function keepAnchor(a:Anchor|undefined):Kept|undefined{
  return a?.goal?{x:a.x,z:a.z,depth:a.depth,bottom:a.bottom,out:a.out,goal:a.goal,set:a.set,bearing:a.bearing}:undefined
}
/** An anchor from a saved voyage, or nothing if a figure makes no sense. */
export function readAnchor(value:unknown,boat:BoatId):Anchor|undefined{
  const v=value as Kept|undefined
  if(!v||!anchors(boat)||!Object.hasOwn(grip,v.bottom))return
  if(![v.x,v.z,v.depth,v.out,v.goal,v.set,v.bearing].every(n=>typeof n==='number'&&Number.isFinite(n)))return
  if(v.depth<0||v.depth>60||v.out<0||v.out>60||v.goal<=0||v.goal>60||v.set<0||v.set>1)return
  return {x:v.x,z:v.z,depth:v.depth,bottom:v.bottom,out:v.out,goal:v.goal,set:v.set,bearing:v.bearing,load:0,dragged:0,drag:0}
}
