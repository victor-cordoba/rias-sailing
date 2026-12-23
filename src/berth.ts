import {knot,rad,signed,type Input,type State} from './sim.ts'
import type {WaterShape} from './hull-contact.ts'
import type {Obstacle} from './navigation.ts'
import {idle} from './engine.ts'
import {setTo} from './reef.ts'

// Pantalán de prácticas y los cuatro cabos de un atraque de costado.
export const deckLength=22,deckWidth=2.6
// Hull positions of the port cleats, x to starboard and z aft, in metres, with
// the bollard each line goes to, measured along the pontoon (aft positive).
export const plan=[
  {id:'spring',name:'Esprín de proa',cleat:[-1.22,-3.7],post:1.9},
  {id:'stern',name:'Largo de popa',cleat:[-1.55,4.35],post:7.4},
  {id:'bow',name:'Largo de proa',cleat:[-1.22,-3.7],post:-7.4},
  {id:'back',name:'Esprín de popa',cleat:[-1.55,4.35],post:-1.9}
] as const
export type Line={on:boolean,length:number,pull:number}
export type Berth={x:number,z:number,heading:number,lines:Line[],leaving:boolean}
/** Half beam, compressed fender and half pontoon: centre to centre alongside. */
export const abreast=1.78+.17+deckWidth/2

const slack=()=>plan.map(():Line=>({on:false,length:0,pull:0}))
export const pontoon=(b:Berth):WaterShape=>{
  const h=b.heading*rad,w=deckWidth/2+.17
  return {x:b.x,z:b.z,dx:Math.sin(h),dz:-Math.cos(h),reach:deckLength/2+1,
    sections:[[-deckLength/2,w,.4],[deckLength/2,w,.4]]}
}
export const fendered=(b:Berth):Obstacle=>({x:b.x,z:b.z,radius:0,soft:true,hull:pontoon(b)})
/** Boat in the pontoon's axes: metres off the berth, aft, and degrees off parallel. */
export function alongside(s:Pick<State,'x'|'z'|'heading'>,b:Berth){
  const h=b.heading*rad,dx=s.x-b.x,dz=s.z-b.z
  return {
    gap:dx*Math.cos(h)+dz*Math.sin(h)-abreast,
    aft:-dx*Math.sin(h)+dz*Math.cos(h),
    skew:signed(s.heading-b.heading)
  }
}
export function reachable(s:State,b:Berth){
  const {gap,aft,skew}=alongside(s,b)
  return gap<2.6&&gap>-.8&&Math.abs(aft)<4.5&&Math.abs(skew)<18&&Math.abs(s.speed)<.6
}
export function cleat(s:Pick<State,'x'|'z'|'heading'>,i:number){
  const h=s.heading*rad,[x,z]=plan[i].cleat
  return {x:s.x+x*Math.cos(h)-z*Math.sin(h),z:s.z+x*Math.sin(h)+z*Math.cos(h)}
}
export function bollard(b:Berth,i:number){
  const h=b.heading*rad,x=deckWidth/2-.2,z=plan[i].post
  return {x:b.x+x*Math.cos(h)-z*Math.sin(h),z:b.z+x*Math.sin(h)+z*Math.cos(h)}
}
// Length of each line with the boat lying in the middle of the berth. The bow
// and stern lines are taken in hard, the springs keep a little slack.
const home=plan.map(p=>Math.hypot(p.cleat[0]+abreast-deckWidth/2+.2,p.cleat[1]-p.post)+(Math.abs(p.post)>4?-.01:.06))
export function throwLine(s:State,b:Berth,i:number){
  const a=cleat(s,i),p=bollard(b,i),line=b.lines[i]
  line.on=true
  line.length=Math.hypot(a.x-p.x,a.z-p.z)+.12
}
// Elastic only in tension. The crew hauls or eases each line by hand until
// the boat lies in the middle of her berth.
export function holdLines(s:State,b:Berth,dt:number){
  const h=s.heading*rad,sin=Math.sin(h),cos=Math.cos(h)
  b.lines.forEach((line,i)=>{
    line.pull=0
    if(!line.on)return
    const a=cleat(s,i),p=bollard(b,i),dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz)
    line.length+=Math.max(-.16*dt,Math.min(.16*dt,home[i]-line.length))
    const over=d-line.length
    if(over<=0)return
    const fx=(dx*sin-dz*cos)/d,sx=(dx*cos+dz*sin)/d
    const [x,z]=plan[i].cleat,turn=s.yaw*rad
    // Rate at which the cleat moves along the line, away from the bollard.
    const away=-(fx*(s.speed-x*turn)+sx*(s.sway-z*turn))
    const force=Math.max(0,Math.min(3,over*3.2+away*.9))
    line.pull=Math.min(1,force/1.1)
    s.speed+=fx*force*dt
    s.sway+=sx*force*dt
    s.yaw+=(-z*sx-x*fx)*force*dt/(8.8*rad)
  })
}

export const berthStart=(wind:number)=>{
  const heading=(wind+22)%360,h=heading*rad,back=46,off=13
  const berth:Berth={heading,lines:slack(),leaving:false,
    x:back*Math.sin(h)-off*Math.cos(h),z:-back*Math.cos(h)-off*Math.sin(h)}
  return {boat:'oceanis' as const,heading,speed:2.2*knot,boom:0,rig:setTo('down'),engine:{...idle(),lever:.18,power:.18},berth}
}

export type Grade={knots:number,skew:number,knocks:number,seconds:number}
export function gradeWords(g:Grade){
  if(g.knocks)return 'Tocaste el pantalán con fuerza. Entra más despacio y da atrás antes'
  if(g.knots>1.2)return 'Llegaste a '+g.knots.toFixed(1).replace('.',',')+' nudos. Mejor por debajo de 1'
  return '✓ Atraque limpio'
}
/** Come alongside, make fast and leave on the spring. */
export function docking(){
  const score={mode:'dock' as const,best:100,done:false,hint:'',task:'',step:1}
  let phase:'approach'|'lines'|'fast'|'swing'|'away'|'done'='approach',next=0,since=0,first=-1
  let grade:Grade|undefined,knocks=0
  const say=(hint:string,task:string)=>{score.hint=hint;score.task=task}
  function update(s:State,_c:Input){
    const b=s.berth,e=s.engine
    if(!b||!e||phase==='done')return
    if(first<0)first=s.time
    const {gap,aft,skew}=alongside(s,b),knots=Math.abs(s.speed)/knot
    if(phase==='approach'){
      // Aim the bow at the near end, with a few degrees in hand for the wind.
      const to=Math.atan2(gap-1,Math.max(4,aft-9))/rad+3,off=Math.max(0,gap).toFixed(gap<3?1:0).replace('.',',')+' m'
      const past=aft<-4||gap<-1,wide=gap>4.5&&aft<9
      say('1 · Acércate · A '+off,reachable(s,b)?'Pulsa Dar cabos'
        :past||wide?(skew>12?'Rueda a babor y atrás para volver a entrar':'Da atrás para volver a entrar')
        :aft>11?(knots>2.9?'Reduce: basta con 2 nudos'
          :Math.abs(skew+to)<5?'Buen rumbo. Mantén la rueda'
          :'Proa '+Math.max(5,Math.round(to/5)*5)+'° a babor del pantalán: '+(skew<-to?'estribor':'babor'))
        :skew<-11?'Ponte paralelo: rueda a estribor'
        :skew>8?'Ponte paralelo: rueda a babor'
        :knots>1.1&&s.speed>0?'Da atrás para frenar'
        :aft>4.5?'Avante muy despacio'
        :gap>2.6?'Rueda a babor y un toque avante':'Punto muerto: casi parado para dar cabos')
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
      say('3 · Amarrado',gradeWords(grade!)+'. Para salir, pulsa Largar cabos')
      if(b.leaving)phase='swing'
      return
    }
    if(phase==='swing'){
      say('4 · Sal con el esprín',!b.lines[0].on?'Atrás para separarte'
        :Math.abs(skew)>=22?'Punto muerto y pulsa Largar esprín'
        :e.lever<=0?'Avante despacio: el esprín aguanta':'Rueda a babor: la popa se abre')
      if(!b.lines[0].on)phase='away'
      return
    }
    say('4 · Sal con el esprín','Atrás hasta separarte del pantalán')
    if(gap>5||aft>17){
      phase='done'
      score.done=true
      say('Atraque y salida completos',gradeWords(grade!))
    }
  }
  return {score,update,knock(){if(phase==='approach'||phase==='lines')knocks++},get phase(){return phase},get grade(){return grade}}
}
/** The one button of the lesson: what it does now, or nothing. */
export function lineOrder(s:State):{label:string,run:()=>void}|undefined{
  const b=s.berth
  if(!b)return
  const on=b.lines.filter(l=>l.on).length
  if(b.leaving)return b.lines[0].on?{label:'Largar esprín',run(){b.lines[0].on=false}}:undefined
  if(on===4)return {label:'Largar cabos',run(){b.leaving=true;b.lines.forEach((l,i)=>{l.on=!i})}}
  if(!on&&reachable(s,b))return {label:'Dar cabos',run(){throwLine(s,b,0)}}
}
