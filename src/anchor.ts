import {knot,rad,signed,type Input,type State} from './sim.ts'
import type {BoatId} from './fleet.ts'

// Ground tackle of the two keelboats: a plough anchor on 8 mm chain, or on a
// few metres of chain and rope, and a lighter second anchor on rope. Weights,
// windage and holding are rounded figures for the game, not a table to trust.
export type Bottom='sand'|'mud'|'rock'
export type Rode='chain'|'rope'
export type Anchor={x:number,z:number,depth:number,bottom:Bottom,rode?:Rode,
  /** The lighter anchor laid afterwards, always on rope. */
  second?:Anchor,
  /** Chain paid out and chain ordered, in metres. */
  out:number,goal:number,
  /** How deep it has dug in, 0 to 1, and towards which bearing. */
  set:number,bearing:number,
  /** Newtons on the chain, metres dragged since it last held, speed of drag. */
  load:number,dragged:number,drag:number}
export const tackle={
  j80:{chain:50,lead:6,rope:60,area:10,mass:1500,hold:2600,bow:4,rise:1.02,screw:520},
  oceanis:{chain:60,lead:10,rope:80,area:22,mass:5600,hold:5200,bow:5.38,rise:1.28,screw:1100}
} as const
/** Share of the main anchor's holding that the second one gives. */
export const kedge=.6
type Moored=keyof typeof tackle
export const anchors=(id:BoatId):id is Moored=>id==='j80'||id==='oceanis'
type Kit=typeof tackle[Moored]
const chain=12,cord=.9
/** Newtons per metre of what is paid out: rope weighs next to nothing. */
export const heft=(rode:Rode|undefined,out:number,kit:{lead:number})=>
  rode==='rope'?(chain*Math.min(out,kit.lead)+cord*Math.max(0,out-kit.lead))/Math.max(out,1):chain
/** Longest rode aboard for this anchor. */
export const longest=(a:Pick<Anchor,'rode'>,kit:Kit)=>a.rode==='rope'?kit.rope:kit.chain
export const rodeNames={chain:'cadena',rope:'cabo'}
const grip={sand:1,mud:.72,rock:.2}
export const bottomNames={sand:'arena',mud:'fango',rock:'roca'}

/** Chain that hangs clear of the bottom under a given pull. */
export const hanging=(height:number,load:number,weight=chain)=>Math.sqrt(height*height+2*height*load/weight)
/** Distance from the anchor to the bow, and angle at which the chain lifts. */
export function catenary(height:number,out:number,load:number,weight=chain){
  const pull=Math.max(20,load),free=hanging(height,pull,weight)
  if(out<=height)return {reach:0,lift:90}
  const taut=Math.sqrt(out*out-height*height)
  const reach=out>=free?Math.min(taut,out-free+pull/weight*Math.acosh(1+height*weight/pull)):taut
  const lift=out>=free?0:Math.max(0,Math.atan(height/taut-weight*taut/(2*pull))/rad)
  return {reach,lift}
}
export function roller(s:Pick<State,'x'|'z'|'heading'|'boat'>){
  const h=s.heading*rad,bow=anchors(s.boat)?tackle[s.boat].bow:4
  return {x:s.x+Math.sin(h)*bow,z:s.z-Math.cos(h)*bow}
}
export type Ground={depth:number,bottom:Bottom}
/** Why the anchor cannot go down here and now, or nothing. */
export function refusal(s:State,ground:Ground,rode:Rode='chain'){
  if(!anchors(s.boat))return 'Este barco no lleva ancla'
  if(s.rig.main>.02||s.rig.jib>.02)return 'Arría las velas para fondear'
  if(Math.hypot(s.speed,s.sway)>1.2*knot)return 'Para el barco para fondear'
  return tooDeep(tackle[s.boat],ground,rode)
}
// Rope asks for more scope than chain, so it reaches less deep for its length.
function tooDeep(kit:Kit,ground:Ground,rode:Rode){
  const most=Math.floor(rode==='rope'?kit.rope/4-kit.rise:kit.chain/2.5-kit.rise)
  if(ground.depth>most)return 'Fondo '+Math.round(ground.depth)+' m · Máximo '+most
}
const fresh=(x:number,z:number,ground:Ground,rode:Rode,goal:number):Anchor=>
  ({x,z,...ground,rode,out:0,goal,set:.2,bearing:0,load:0,dragged:0,drag:0})
export function letGo(s:State,ground:Ground,rode:Rode='chain'){
  const {x,z}=roller(s)
  s.anchor=fresh(x,z,ground,rode,Math.ceil(ground.depth+2))
}
const held=(a:Anchor)=>(a.set>=.45||a.bottom==='rock')&&a.drag<.02&&a.out>=a.goal-1
// Where the first rode will stop the bow once she falls back to the wind.
function rest(a:Anchor,kit:Kit,c:Pick<Input,'from'|'wind'>){
  const reach=catenary(a.depth+kit.rise,a.out,.68*kit.area*(c.wind*knot)**2,heft(a.rode,a.out,kit)).reach
  return {x:a.x-Math.sin(c.from*rad)*reach,z:a.z+Math.cos(c.from*rad)*reach,reach}
}
/** Degrees that the two rodes must open, seen from the boat at rest. */
export const spread=25
/** Why the second anchor cannot go down here and now. Nothing to say if it is not its moment. */
export function secondRefusal(s:State,c:Pick<Input,'from'|'wind'>,ground:Ground){
  const a=s.anchor
  if(!a||!anchors(s.boat)||a.second||!a.goal)return
  if(!held(a))return 'Clava antes la primera'
  const kit=tackle[s.boat],bow=roller(s),lie=rest(a,kit,c)
  const far=Math.hypot(bow.x-lie.x,bow.z-lie.z)
  if(far<.6*lie.reach)return 'Avanza hacia el viento'
  const open=Math.abs(signed((Math.atan2(bow.x-lie.x,lie.z-bow.z)-Math.atan2(a.x-lie.x,lie.z-a.z))/rad))
  if(open<spread)return 'Ábrete a un lado de la primera'
  return tooDeep(kit,ground,'rope')
}
/** Lays the second anchor under the bow, with rope for where the wind will leave the boat. */
export function laySecond(s:State,c:Pick<Input,'from'|'wind'>,ground:Ground){
  const a=s.anchor
  if(!a||!anchors(s.boat)||a.second)return
  const kit=tackle[s.boat],{x,z}=roller(s),height=ground.depth+kit.rise,lie=rest(a,kit,c)
  const need=Math.hypot(Math.hypot(lie.x-x,lie.z-z)-.5,height)
  a.second=fresh(x,z,ground,'rope',Math.max(Math.ceil(ground.depth+2),Math.min(kit.rope,need)))
}
/** Next order for the windlass. Below the depth, the anchor comes home. */
export function windlass(s:State,metres:number){
  const a=s.anchor
  if(!a||!anchors(s.boat))return
  const kit=tackle[s.boat],b=a.second
  // With two down, the light one comes home first and both are veered together.
  if(b&&metres<0){b.goal=0;return}
  if(b?.goal)b.goal=Math.min(kit.rope,b.goal+metres)
  const goal=Math.round((a.goal+metres)/5)*5
  a.goal=metres<0&&goal<a.depth+kit.rise?0:Math.min(longest(a,kit),goal)
}
// The windlass hauls at half a metre a second and slower under load.
function pay(a:Anchor,dt:number){
  const rate=a.goal>a.out?1.5:.55/(1+a.load/1500)
  a.out+=Math.max(-rate*dt,Math.min(rate*dt,a.goal-a.out))
  return !!a.goal||a.out>=.05
}
export function rideAnchor(s:State,c:Input,dt:number){
  let a=s.anchor
  if(!a)return
  if(!anchors(s.boat)){s.anchor=undefined;return}
  const kit=tackle[s.boat]
  if(a.second&&!pay(a.second,dt))a.second=undefined
  if(!pay(a,dt)){
    a=s.anchor=a.second
    if(!a)return
  }
  const off=signed(c.from-s.heading)*rad
  const wind=.68*kit.area*(c.wind*knot)**2*(1+1.4*Math.sin(off)**2)*(1+1.5*(s.rig.main+s.rig.jib))
  // A hull without way is blown down until the chain stops it.
  const push=wind/kit.mass*dt
  s.speed-=Math.cos(off)*push*.3
  s.sway-=Math.sin(off)*push*1.2
  const bow=roller(s),h=s.heading*rad
  const lines=(a.second?[a,a.second]:[a]).map(r=>{
    const dx=r.x-bow.x,dz=r.z-bow.z,range=Math.hypot(dx,dz)
    const ux=range>.01?dx/range:Math.sin(h),uz=range>.01?dz/range:-Math.cos(h)
    const ahead=ux*Math.sin(h)-uz*Math.cos(h),abeam=ux*Math.cos(h)+uz*Math.sin(h)
    // Astern the screw loads the chain. Ahead, towards the anchor, it eases it.
    const thrust=-(s.engine?.power??0)*ahead*kit.screw
    const load=Math.max(0,wind+(thrust<0?2.4:1)*thrust),height=r.depth+kit.rise
    const {reach,lift}=catenary(height,r.out,load,heft(r.rode,r.out,kit))
    return {r,dx,dz,range,ux,uz,ahead,abeam,load,height,reach,lift,taut:Math.max(0,Math.min(1,(range-reach+1.5)/1.5))}
  })
  // Two taut rodes share the pull.
  const all=Math.max(1,lines.reduce((sum,l)=>sum+l.taut,0))
  for(const {r,dx,dz,range,ux,uz,ahead,abeam,load,height,reach,lift,taut} of lines){
    const light=r===a.second
    if(r.out<height*1.08){
      // Up and down: the anchor breaks out and hangs from the bow.
      r.set=0
      if(!r.goal){
        r.x-=dx*Math.min(1,dt*2);r.z-=dz*Math.min(1,dt*2)
        r.load=0
        continue
      }
    }
    // Backing down on the first anchor can leave the second rode slack: the
    // crew takes it in until it pulls, or it would never dig in.
    if(light&&r.goal&&r.set<.45&&r.out>=r.goal-1&&!taut&&(s.engine?.lever??0)<-.05&&lines[0].taut>.5&&Math.hypot(s.speed,s.sway)<.08)r.goal=Math.max(Math.min(r.goal,3*height),r.goal-.5*dt)
    r.load+=(load*taut/all-r.load)*(1-Math.exp(-dt/.8))
    // Buried, it resists along the bottom. Lifted by a short chain, it ploughs.
    const angle=Math.max(.1,1-lift/24),toward=Math.atan2(-dx,dz)/rad
    if(r.load>80){
      const swing=signed(toward-r.bearing)
      if(Math.abs(swing)>70&&r.set>.3)r.set=Math.max(.3,r.set-dt*.12)
      r.bearing+=swing*(1-Math.exp(-dt/14))
    }
    const hold=kit.hold*(light?kedge:1)
    const resist=hold*grip[r.bottom]*(.14+.86*r.set)*angle
    const beyond=r.load-resist
    const creep=beyond>0&&range>.5?Math.min(.9,beyond/1800+.05):0
    r.x-=ux*creep*dt;r.z-=uz*creep*dt
    r.dragged=creep?r.dragged+creep*dt:Math.max(0,r.dragged-dt*.15)
    // Eased for the crew: a single jerk is not worth an alarm.
    r.drag+=(creep-r.drag)*(1-Math.exp(-dt/4))
    if(!creep&&r.drag<.004)r.drag=0
    // It digs in with a steady, horizontal pull, sooner if it creeps a little.
    const bite=Math.min(1,r.load/(hold*.35))*angle
    r.set=Math.min(r.bottom==='rock'?.35:1,r.set+dt*bite*(creep?.13:.03))
    if(creep>.6)r.set=Math.max(0,r.set-dt*.1)
    // The chain leads from the bow, so a loaded one swings it round to the wind.
    s.yaw+=kit.bow*abeam*r.load*taut/kit.mass*.55*dt/(8.8*rad)
    s.yaw*=Math.exp(-dt*taut*Math.min(1.6,.35+r.load/kit.mass))
    const over=range-reach
    if(over<=0)continue
    const turn=s.yaw*rad
    const away=-(ahead*s.speed+abeam*(s.sway+kit.bow*turn))
    // Rope gives before it stops the boat.
    const force=Math.max(0,Math.min(1.6,over*(r.rode==='rope'?.34:.5)+away*1.1))
    s.speed+=ahead*force*dt
    s.sway+=abeam*force*dt
    s.yaw+=kit.bow*abeam*force*dt/(8.8*rad)
  }
}
/** Circle around an anchor that the whole boat can sweep. */
export function swinging(s:State,a=s.anchor){
  if(!a||!anchors(s.boat)||a.out<=a.depth)return
  const kit=tackle[s.boat]
  return Math.sqrt(Math.max(0,a.out**2-(a.depth+kit.rise)**2))+2*kit.bow
}
/** Rode advised for the depth and the wind, in steps of five metres. */
export function advised(s:State,c:Input,a=s.anchor!){
  const kit=tackle[s.boat as Moored],height=a.depth+kit.rise,most=longest(a,kit)
  const load=.68*kit.area*(c.wind*knot)**2*1.25
  if(a.rode==='rope'){
    // Rope never lies on the bottom: enough of it to pull almost flat.
    for(let out=Math.ceil(5*height/5)*5;out<most;out+=5)if(catenary(height,out,load,heft('rope',out,kit)).lift<5)return out
    return most
  }
  return Math.min(most,Math.ceil(Math.max(4*height,1.1*hanging(height,load))/5)*5)
}
const dragging=(a:Anchor,astern:boolean)=>a.drag>.02&&a.dragged>(astern&&a.set<.9&&a.drag<.3?14:2.5)
/** The anchor is losing ground and the crew should hear about it. */
export const adrift=(s:State)=>!!s.anchor&&(dragging(s.anchor,false)||!!s.anchor.second&&dragging(s.anchor.second,false))
export function anchorWords(s:State,c:Input){
  const a=s.anchor
  if(!a||!anchors(s.boat))return
  const kit=tackle[s.boat],b=a.second,rope=a.rode==='rope',name=rope?'cabo':'cadena'
  const m=(v:number)=>Math.round(v)+' m',want=advised(s,c),fixed=(rope?'Cabo ':'Cadena ')+m(a.out)+' · Fondo '+m(a.depth)+', '+bottomNames[a.bottom]
  if(!a.goal)return {title:'Levando el ancla',hint:'Quedan '+m(a.out)}
  const astern=(s.engine?.lever??0)<-.05
  if(dragging(a,astern))return {title:'¡El ancla garrea!',
    hint:a.bottom==='rock'?'La roca no agarra: leva y busca arena':astern?'Motor en punto muerto'
      :a.goal<want?'Larga '+name+' hasta '+m(want)
      :a.goal===longest(a,kit)?'Demasiado viento: avante despacio para aliviarla':'Avante despacio, o leva y vuelve a fondear'}
  if(b&&!b.goal)return {title:'Levando la segunda ancla',hint:'Quedan '+m(b.out)}
  if(b&&dragging(b,astern))return {title:'¡La segunda ancla garrea!',hint:b.goal<kit.rope?'Larga cabo, o levántala':'Levántala y vuelve a tenderla'}
  if(a.goal<want)return {title:fixed,hint:'Larga '+name+' hasta '+m(want)}
  if(a.out<a.goal-1)return {title:fixed,hint:'Largando hasta '+m(a.goal)}
  if(a.set<.45&&a.bottom!=='rock')return {title:fixed,hint:astern?'Clavando el ancla: '+Math.round(a.set/.45*100)+' %':'Da atrás despacio para clavarla'}
  if(b&&b.out>=b.goal-1&&b.set<.45&&b.bottom!=='rock')return {title:'Segunda ancla · Cabo '+m(b.out),hint:astern?'Clavando la segunda: '+Math.round(b.set/.45*100)+' %':'Da atrás despacio para clavarla'}
  if(astern||(s.engine?.lever??0)>.05)return {title:b?'Fondeado a dos anclas':'Ancla clavada',hint:'Motor en punto muerto'}
  if(b)return {title:'Fondeado a dos anclas',hint:b.out<b.goal-1?'Largando el cabo de la segunda':'Se reparten el tiro y borneas menos'}
  return {title:a.bottom==='rock'?'Fondeado en roca: agarra mal':'Fondeado · '+m(a.out)+' de '+name,hint:'Giras en un círculo de '+m(swinging(s)??0)}
}
type Plain=Pick<Anchor,'x'|'z'|'depth'|'bottom'|'out'|'goal'|'set'|'bearing'>&{rode?:Rode}
export type Kept=Plain&{second?:Plain}
const plain=(a:Anchor):Plain=>({x:a.x,z:a.z,depth:a.depth,bottom:a.bottom,out:a.out,goal:a.goal,set:a.set,bearing:a.bearing,...a.rode==='rope'&&{rode:'rope' as const}})
export function keepAnchor(a:Anchor|undefined):Kept|undefined{
  return a?.goal?{...plain(a),...a.second?.goal&&{second:plain(a.second)}}:undefined
}
function sound(v:Plain|undefined):Anchor|undefined{
  if(!v||!Object.hasOwn(grip,v.bottom)||v.rode!==undefined&&!Object.hasOwn(rodeNames,v.rode))return
  if(![v.x,v.z,v.depth,v.out,v.goal,v.set,v.bearing].every(n=>typeof n==='number'&&Number.isFinite(n)))return
  if(v.depth<0||v.depth>60||v.out<0||v.out>80||v.goal<=0||v.goal>80||v.set<0||v.set>1)return
  return {x:v.x,z:v.z,depth:v.depth,bottom:v.bottom,rode:v.rode??'chain',out:v.out,goal:v.goal,set:v.set,bearing:v.bearing,load:0,dragged:0,drag:0}
}
/** An anchor from a saved voyage, or nothing if a figure makes no sense. */
export function readAnchor(value:unknown,boat:BoatId):Anchor|undefined{
  const v=value as Kept|undefined,a=anchors(boat)?sound(v):undefined
  if(!a)return
  // A second anchor always hangs from rope; a strange one is left behind.
  const b=sound(v!.second)
  return b?{...a,second:{...b,rode:'rope'}}:a
}
