import {knot,rad,signed,type Input,type State} from './sim.ts'
import type {WaterShape} from './hull-contact.ts'
import type {Obstacle} from './navigation.ts'
import {idle} from './engine.ts'
import {setTo} from './reef.ts'

// Pantalán de prácticas y los cabos de un atraque: de costado por cualquiera
// de las dos bandas, o de popa con dos amarras y la guía del muerto a proa.
export const deckLength=22,deckWidth=2.6
/** Which side of the boat lies on the pontoon, or her stern. */
export type Way='port'|'starboard'|'stern'
// Hull positions of the cleats, x to starboard and z aft, in metres, and the
// bollard of each line in the axes of the berth: u to starboard of her
// heading and v aft. The plan alongside is drawn for the port side.
type Rope={id:string,name:string,cleat:readonly [number,number],post:readonly [number,number],deep?:boolean}
// Cleats and bollards of each keelboat, as distances from the centreline and
// from amidships.
const hulls={
  oceanis:{half:1.78,end:4.98,bow:[1.22,3.7],quarter:[1.55,4.35],corner:[1.5,4.6],stem:4.8,spring:1.9,long:7.4,fan:1.9},
  j80:{half:1.255,end:4,bow:[.5,3],quarter:[.98,3.5],corner:[.9,3.7],stem:3.7,spring:1.5,long:6.1,fan:1.4}
} as const
export type Keelboat=keyof typeof hulls
/** Half beam, compressed fender and half pontoon: centre to centre alongside. */
export const beside=(boat:Keelboat)=>hulls[boat].half+.17+deckWidth/2
/** Stern to: centre of the boat ahead of the middle of the pontoon, with the transom half a metre off. */
const ahead=(boat:Keelboat)=>deckWidth/2+.55+hulls[boat].end
export const abreast=beside('oceanis'),astern=ahead('oceanis')
function portSide(boat:Keelboat){
  const {bow,quarter,spring,long}=hulls[boat],edge=deckWidth/2-.2
  return [
    {id:'spring',name:'Esprín de proa',cleat:[-bow[0],-bow[1]],post:[edge,spring]},
    {id:'stern',name:'Largo de popa',cleat:[-quarter[0],quarter[1]],post:[edge,long]},
    {id:'bow',name:'Largo de proa',cleat:[-bow[0],-bow[1]],post:[edge,-long]},
    {id:'back',name:'Esprín de popa',cleat:[-quarter[0],quarter[1]],post:[edge,-spring]}
  ] as const satisfies readonly Rope[]
}
// The bow line runs down to a sinker on the bottom, well ahead of the stem.
function sternSide(boat:Keelboat){
  const {corner,stem,fan}=hulls[boat]
  return [
    {id:'weather',name:'Amarra de popa de babor',cleat:[-corner[0],corner[1]],post:[-fan,-deckWidth/2+.2]},
    {id:'lee',name:'Amarra de popa de estribor',cleat:[corner[0],corner[1]],post:[fan,-deckWidth/2+.2]},
    {id:'sinker',name:'Guía del muerto, a proa',cleat:[0,-stem],post:[0,-ahead(boat)-stem-9],deep:true}
  ] as const satisfies readonly Rope[]
}
export const plan=portSide('oceanis')
const mirror=(ropes:readonly Rope[])=>ropes.map(p=>({...p,cleat:[-p.cleat[0],p.cleat[1]] as const,post:[-p.post[0],p.post[1]] as const}))
const gear=(boat:Keelboat):Record<Way,readonly Rope[]>=>({port:portSide(boat),starboard:mirror(portSide(boat)),stern:sternSide(boat)})
const rigs={oceanis:gear('oceanis'),j80:gear('j80')}
export const ropes=(way:Way,boat:Keelboat='oceanis')=>rigs[boat][way]
export type Line={on:boolean,length:number,pull:number}
export type Berth={x:number,z:number,heading:number,lines:Line[],leaving:boolean,way:Way,
  /** Whose cleats and beam the berth is laid out for. Without it, the Oceanis. */
  boat?:Keelboat,
  /** Name of the harbour when she lies on a pontoon of the coast, which then needs no deck of its own. */
  port?:string}

const slack=(way:Way)=>ropes(way).map(():Line=>({on:false,length:0,pull:0}))
export const pontoon=(b:Berth):WaterShape=>{
  const h=b.heading*rad,w=deckWidth/2+.17,across=b.way==='stern'
  return {x:b.x,z:b.z,dx:across?Math.cos(h):Math.sin(h),dz:across?Math.sin(h):-Math.cos(h),reach:deckLength/2+1,
    sections:[[-deckLength/2,w,.4],[deckLength/2,w,.4]]}
}
export const fendered=(b:Berth):Obstacle=>({x:b.x,z:b.z,radius:0,soft:true,hull:pontoon(b)})
const hullOf=(b:Pick<Berth,'boat'>)=>b.boat??'oceanis'
const rigOf=(b:Pick<Berth,'way'|'boat'>)=>ropes(b.way,hullOf(b))
const side=(b:Pick<Berth,'way'>)=>b.way==='starboard'?-1:1
/** Boat in the pontoon's axes: metres off the berth, aft, and degrees off parallel.
 * Alongside to starboard the picture is mirrored, so a positive skew always
 * opens the stern. Stern to, `gap` is what is left to back and `aft` the
 * offset to starboard of the middle of the berth. */
export function alongside(s:Pick<State,'x'|'z'|'heading'>,b:Berth){
  const h=b.heading*rad,dx=s.x-b.x,dz=s.z-b.z
  const u=dx*Math.cos(h)+dz*Math.sin(h),v=-dx*Math.sin(h)+dz*Math.cos(h),turn=signed(s.heading-b.heading)
  return b.way==='stern'?{gap:-v-ahead(hullOf(b)),aft:u,skew:turn}:{gap:side(b)*u-beside(hullOf(b)),aft:v,skew:side(b)*turn}
}
export function reachable(s:State,b:Berth){
  const {gap,aft,skew}=alongside(s,b)
  if(b.way==='stern')return gap<1.5&&gap>-.5&&Math.abs(aft)<1.1&&Math.abs(skew)<16&&Math.abs(s.speed)<.5
  return gap<2.6&&gap>-.8&&Math.abs(aft)<4.5&&Math.abs(skew)<18&&Math.abs(s.speed)<.6
}
export function cleat(s:Pick<State,'x'|'z'|'heading'>,b:Pick<Berth,'way'|'boat'>,i:number){
  const h=s.heading*rad,[x,z]=rigOf(b)[i].cleat
  return {x:s.x+x*Math.cos(h)-z*Math.sin(h),z:s.z+x*Math.sin(h)+z*Math.cos(h)}
}
export function bollard(b:Berth,i:number){
  const h=b.heading*rad,[x,z]=rigOf(b)[i].post
  return {x:b.x+x*Math.cos(h)-z*Math.sin(h),z:b.z+x*Math.sin(h)+z*Math.cos(h)}
}
// Length of each line with the boat lying in the middle of the berth. The bow
// and stern lines are taken in hard, the springs keep a little slack.
const laid=(boat:Keelboat)=>{
  const port=ropes('port',boat).map(p=>Math.hypot(p.cleat[0]+beside(boat)-p.post[0],p.cleat[1]-p.post[1])+(Math.abs(p.post[1])>4?-.01:.06))
  return {port,starboard:port,stern:ropes('stern',boat).map(p=>Math.hypot(p.cleat[0]-p.post[0],p.cleat[1]-ahead(boat)-p.post[1])+(p.deep?-.05:.02))}
}
const home={oceanis:laid('oceanis'),j80:laid('j80')}
export function throwLine(s:State,b:Berth,i:number){
  const a=cleat(s,b,i),p=bollard(b,i),line=b.lines[i]
  line.on=true
  line.length=Math.hypot(a.x-p.x,a.z-p.z)+.12
}
/** Every line on at its final length, for a boat found already made fast. */
export function settle(b:Berth){
  b.lines.forEach((l,i)=>Object.assign(l,{on:true,length:home[hullOf(b)][b.way][i]}))
}
// Elastic only in tension. The crew hauls or eases each line by hand until
// the boat lies in the middle of her berth.
export function holdLines(s:State,b:Berth,dt:number){
  const h=s.heading*rad,sin=Math.sin(h),cos=Math.cos(h),rig=rigOf(b),lengths=home[hullOf(b)][b.way]
  b.lines.forEach((line,i)=>{
    line.pull=0
    if(!line.on)return
    const a=cleat(s,b,i),p=bollard(b,i),dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz)
    line.length+=Math.max(-.16*dt,Math.min(.16*dt,lengths[i]-line.length))
    const over=d-line.length
    if(over<=0)return
    const fx=(dx*sin-dz*cos)/d,sx=(dx*cos+dz*sin)/d
    const [x,z]=rig[i].cleat,turn=s.yaw*rad
    // Rate at which the cleat moves along the line, away from the bollard.
    const away=-(fx*(s.speed-x*turn)+sx*(s.sway-z*turn))
    const force=Math.max(0,Math.min(3,over*3.2+away*.9))
    line.pull=Math.min(1,force/1.1)
    s.speed+=fx*force*dt
    s.sway+=sx*force*dt
    s.yaw+=(-z*sx-x*fx)*force*dt/(8.8*rad)
  })
}

// Visitors' berths at the heads of two pontoons of the coast, kept free of
// moored boats by `reserved` in marina.ts. Origin, angle and length are those
// of the pontoon in port.ts: it runs `length` metres from its root, and
// `along` is the distance from the root to the middle of the berth.
type Head={name:string,x:number,z:number,angle:number,along:number,slot:number,ways:readonly Way[],back:number,off:number}
export const heads={
  vigo:{name:'Vigo · Náutico',x:482,z:279,angle:-.065,along:62,slot:49.8,ways:['port','stern'],back:30,off:9},
  baiona:{name:'Baiona · Monte Real',x:-9819,z:13547,angle:Math.atan2(-30,130),along:116,slot:107,ways:['port','starboard','stern'],back:40,off:13}
} as const satisfies Record<string,Head>
export type Harbour=keyof typeof heads
export type Place='school'|Harbour
export const offered=(place:Place,way:Way)=>place==='school'||(heads[place].ways as readonly Way[]).includes(way)
/** The berth on the coast. The boat always arrives from the head of the pontoon:
 * port side to on its west face, starboard side to on the east one. */
export function harbourBerth(place:Harbour,way:Way,boat:Keelboat='oceanis'):Berth{
  const p=heads[place],out=-p.angle/rad,west=way==='starboard'?-1:1
  // 10 cm clear of the real edge, so the fenders touch before the hull does.
  const u=-west*.1,d=way==='stern'?p.slot:p.along,c=Math.cos(p.angle),s=Math.sin(p.angle)
  return {x:p.x+u*c-d*s,z:p.z-u*s-d*c,heading:(way==='stern'?out+270:out+180)%360,lines:slack(way),leaving:false,way,boat,port:p.name}
}
export const berthStart=(wind:number,way:Way='port',place:Place='school')=>{
  const real=place!=='school',k=way==='starboard'?-1:1
  const berth:Berth=real?harbourBerth(place,way):{heading:(wind+(way==='stern'?205:22*k)+360)%360,lines:slack(way),leaving:false,way,x:0,z:0}
  const h=berth.heading*rad,sin=Math.sin(h),cos=Math.cos(h)
  // Alongside she comes in from astern of the berth and well off it. Stern to
  // she lies stopped off the berth, a little to one side and not quite square.
  const [u,v,turn]=way==='stern'?[2.4,-ahead('oceanis')-28,7]:[k*(real?heads[place].off:13),real?heads[place].back:46,0]
  const x=berth.x+u*cos-v*sin,z=berth.z+u*sin+v*cos
  if(!real){berth.x-=x;berth.z-=z}
  return {boat:'oceanis' as const,x:real?x:0,z:real?z:0,heading:(berth.heading+turn)%360,speed:way==='stern'?0:2.2*knot,boom:0,rig:setTo('down'),
    engine:way==='stern'?idle():{...idle(),lever:.18,power:.18},berth}
}

export type Grade={knots:number,skew:number,knocks:number,seconds:number}
export function gradeWords(g:Grade){
  if(g.knocks)return 'Tocaste el pantalán con fuerza. Entra más despacio y da atrás antes'
  if(g.knots>1.2)return 'Llegaste a '+g.knots.toFixed(1).replace('.',',')+' nudos. Mejor por debajo de 1'
  return '✓ Atraque limpio'
}
/** Come alongside, make fast and leave on the spring; or back into the berth and leave ahead. */
export function docking(settled=false){
  const score={mode:'dock' as const,best:100,done:false,hint:'',task:'',step:1}
  let phase:'approach'|'lines'|'fast'|'swing'|'away'|'done'=settled?'fast':'approach',next=0,since=0,first=-1
  let grade:Grade|undefined,knocks=0,drift=0,before=0,then=-1,again=false
  const say=(hint:string,task:string)=>{score.hint=hint;score.task=task}
  // Nothing to grade when the voyage was resumed already moored.
  const words=()=>grade?gradeWords(grade):'Cabos firmes'
  function sternTo(s:State,b:Berth,e:NonNullable<State['engine']>){
    const {gap,aft,skew}=alongside(s,b),knots=Math.abs(s.speed)/knot,rig=rigOf(b)
    if(phase==='approach'){
      // Going astern the stern follows the wheel. Steer on where she will
      // be in a few seconds, so that wind on the beam is met with angle.
      if(then>=0)drift=drift*.9+.1*(aft-before)/Math.max(1e-3,s.time-then)
      const now=aft+4*drift,hard=Math.abs(now)>1.1||Math.abs(skew)>24?'toda la rueda':'rueda'
      before=aft
      then=s.time
      const off=Math.max(0,gap).toFixed(gap<3?1:0).replace('.',',')+' m'
      const wheel=skew>24||now<-.25&&skew>-24?hard+' a estribor':skew<-24||now>.25?hard+' a babor':'rueda al medio'
      // Between real neighbours there is no room to straighten up at the last moment.
      if(b.port&&gap<11&&(Math.abs(aft)>1.9||Math.abs(skew)>14)||gap<3.5&&(Math.abs(aft)>1.5||Math.abs(skew)>20)||gap<-.6)again=true
      else if(gap>22&&Math.abs(aft)<2.5&&Math.abs(skew)<10)again=false
      // Ahead the bow leads: point it back at the line of the berth.
      const lead=Math.max(-25,Math.min(25,-aft*6))
      say('1 · Entra de popa · A '+off,reachable(s,b)?'Pulsa Dar cabos'
        :again?'Avante para volver a enfilar y '+(skew<lead-4?'toda la rueda a estribor':skew>lead+4?'toda la rueda a babor':'rueda al medio')
        :gap<2.2?(s.speed<-.15?'Avante un toque para parar y '+wheel:s.speed>.12?'Atrás un toque':'Punto muerto: espera parado')
        :gap<7?(knots>1.15&&s.speed<0?'Punto muerto y '+wheel:'Atrás muy despacio y '+wheel)
        :knots>1.7&&s.speed<0?'Punto muerto y '+wheel:'Atrás despacio y '+wheel)
      if(b.lines[0].on){
        phase='lines'
        next=1
        since=s.time
        grade={knots,skew,knocks,seconds:s.time-first}
      }
      return
    }
    if(phase==='lines'||phase==='fast'){
      if(b.leaving){phase='away';return}
      if(phase==='lines'){
        if(next<rig.length&&s.time-since>1.7){throwLine(s,b,next++);since=s.time}
        say('2 · Amarra',e.lever?'Motor en punto muerto':next<rig.length?rig[next].name:'Cobrando los cabos')
        if(next===rig.length&&!e.lever&&knots<.25&&Math.abs(gap)<.5&&Math.abs(aft)<.8&&Math.abs(skew)<8&&s.time-since>2.5)phase='fast'
      }else say('3 · Amarrado',words()+'. Para salir, pulsa Largar cabos')
      return
    }
    // Out between the neighbours with way on, the bow held on the line.
    const lead=Math.max(-20,Math.min(20,-aft*8))
    say('4 · Sal avante','Avante sin miedo y '+(skew<lead-4?'rueda a estribor':skew>lead+4?'rueda a babor':'rueda al medio'))
    if(gap>14){
      phase='done'
      score.done=true
      say('Atraque de popa y salida completos',words())
    }
  }
  function update(s:State,_c:Input){
    const b=s.berth,e=s.engine
    if(!b||!e||phase==='done')return
    if(first<0)first=s.time
    if(b.way==='stern')return sternTo(s,b,e)
    const {gap,aft,skew}=alongside(s,b),knots=Math.abs(s.speed)/knot
    // The pontoon is on this hand, and the wheel that opens the stern too.
    const [near,far]=b.way==='starboard'?['estribor','babor']:['babor','estribor']
    if(phase==='approach'){
      // Aim the bow at the near end, with a few degrees in hand for the wind.
      const to=Math.atan2(gap-1,Math.max(4,aft-9))/rad+3,off=Math.max(0,gap).toFixed(gap<3?1:0).replace('.',',')+' m'
      const past=aft<-4||gap<-1,wide=gap>4.5&&aft<9
      say('1 · Acércate · A '+off,reachable(s,b)?'Pulsa Dar cabos'
        :past||wide?(skew>12?'Rueda a '+near+' y atrás para volver a entrar':'Da atrás para volver a entrar')
        :aft>11?(knots>(aft<22?2.2:2.9)?'Reduce: basta con 2 nudos'
          :Math.abs(skew+to)<5?'Buen rumbo. Mantén la rueda'
          :'Proa '+Math.max(5,Math.round(to/5)*5)+'° a '+near+' del pantalán: '+(skew<-to?far:near))
        :skew<-11?'Ponte paralelo: rueda a '+far
        :skew>8?'Ponte paralelo: rueda a '+near
        :knots>1.1&&s.speed>0?'Da atrás para frenar'
        :aft>4.5?'Avante muy despacio'
        :gap>2.6?'Rueda a '+near+' y un toque avante':'Punto muerto: casi parado para dar cabos')
      if(b.lines[0].on){
        phase='lines'
        next=1
        since=s.time
        grade={knots,skew,knocks,seconds:s.time-first}
      }
      return
    }
    if(phase==='lines'&&b.leaving)phase='swing'
    if(phase==='lines'){
      if(next<4&&s.time-since>1.7){throwLine(s,b,next++);since=s.time}
      say('2 · Amarra',e.lever?'Motor en punto muerto':next<4?plan[next].name:'Cobrando los cabos')
      if(next===4&&!e.lever&&knots<.25&&gap<.9&&Math.abs(aft)<1.1&&Math.abs(skew)<9&&s.time-since>2.5)phase='fast'
      return
    }
    if(phase==='fast'){
      say('3 · Amarrado',words()+'. Para salir, pulsa Largar cabos')
      if(b.leaving)phase='swing'
      return
    }
    if(phase==='swing'){
      say('4 · Sal con el esprín',!b.lines[0].on?'Atrás para separarte'
        :Math.abs(skew)>=22?'Punto muerto y pulsa Largar esprín'
        :e.lever<=0?'Avante despacio: el esprín aguanta':'Rueda a '+near+': la popa se abre')
      if(!b.lines[0].on)phase='away'
      return
    }
    say('4 · Sal con el esprín','Atrás hasta separarte del pantalán')
    if(gap>5||aft>17){
      phase='done'
      score.done=true
      say('Atraque y salida completos',words())
    }
  }
  return {score,update,knock(){if(phase==='approach'||phase==='lines')knocks++},get phase(){return phase},get grade(){return grade}}
}
/** The one button of the lesson: what it does now, or nothing. */
export function lineOrder(s:State):{label:string,run:()=>void}|undefined{
  const b=s.berth
  if(!b)return
  const on=b.lines.filter(l=>l.on).length
  if(b.way==='stern'){
    if(on===b.lines.length)return {label:'Largar cabos',run(){b.leaving=true;b.lines.forEach(l=>{l.on=false})}}
    return !on&&!b.leaving&&reachable(s,b)?{label:'Dar cabos',run(){throwLine(s,b,0)}}:undefined
  }
  if(b.leaving)return b.lines[0].on?{label:'Largar esprín',run(){b.lines[0].on=false}}:undefined
  if(on===4)return {label:'Largar cabos',run(){b.leaving=true;b.lines.forEach((l,i)=>{l.on=!i})}}
  if(!on&&reachable(s,b))return {label:'Dar cabos',run(){throwLine(s,b,0)}}
}
