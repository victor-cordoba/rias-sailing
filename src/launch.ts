import type {Obstacle,Sounding} from './navigation.ts'
import {solidContact} from './navigation.ts'
import type {State} from './sim.ts'

// A Voadora: la única embarcación a motor del juego, escondida bajo una lona
// en la lista de barcos. Sirve para recorrer las rías deprisa, no para navegar
// de verdad: no gasta, no se avería y una orilla solo la frena. Mientras se
// lleva, el velero sigue en la partida y presta su contorno a los choques.
const rad=Math.PI/180,knot=1852/3600
/** Los topes de la palanca, en nudos. «Volando» no tiene tope a la vista: los
    motores siguen empujando hasta cruzar la ría en un par de minutos. */
export const gears=[
  {name:'Paseo',knots:30,label:'30'},
  {name:'A fondo',knots:70,label:'70'},
  {name:'Volando',knots:400,label:'∞'}
] as const
export type Launch={
  /** Rueda, de -1 a babor a 1 a estribor, y la que ya han tomado los motores. */
  wheel:number,steer:number
  /** Palanca, de -1 atrás a 1 avante. Se queda donde se deja. */
  lever:number,gear:number
  /** Segundos desde que se embarca. */
  aboard:number
  /** Metros sobre el agua, cuánto sube o baja y el último panzazo. */
  air:number,rise:number,slap:number,blow:number
  /** El último golpe: cuánto hace y contra qué. */
  bump:number,against:''|'tierra'|'muelle'|'barco'|'límite'
}
export const gearOf=(n:unknown)=>gears[n as number]?n as number:1
export const launched=(gear=1):Launch=>({wheel:0,steer:0,lever:0,gear:gearOf(gear),aboard:0,air:0,rise:0,slap:9,blow:0,bump:Infinity,against:''})

/** Nudos que pide la palanca. Atrás, los motores apenas empujan. */
export const asked=(l:Launch)=>l.lever<0?8*l.lever:gears[l.gear].knots*l.lever
/** Grados por segundo a toda rueda: gira sobre sí misma parada y abre el giro al correr. */
export const turning=(speed:number)=>{
  const v=Math.abs(speed)
  return Math.min(12+v*7,58,(20+.38*Math.max(0,v-36))/Math.max(1,v)/rad)
}
/** Cuánto va fuera del agua: nada hasta 8 nudos, del todo a 24. */
export const planing=(speed:number)=>{
  const k=Math.min(1,Math.max(0,(Math.abs(speed)/knot-8)/16))
  return k*k*(3-2*k)
}

const ease=(a:number,b:number,dt:number,tau:number)=>a+(b-a)*(1-Math.exp(-dt/tau))
/** Un paso de la lancha. El mar y el reloj los sigue llevando sim.ts. */
export function drive(s:State,l:Launch,dt:number){
  l.aboard+=dt
  l.bump+=dt
  l.steer=ease(l.steer,l.wheel,dt,.16)
  const goal=asked(l)*knot,way=Math.abs(s.speed)
  // Cortar gas clava la popa; coger velocidad cuesta más cuanto más alto el tope.
  const slowing=Math.abs(goal)<way||goal*s.speed<0
  s.speed=ease(s.speed,goal,dt,slowing?1.1+way*.012:Math.min(3.4,1.5+gears[l.gear].knots*.011))
  if(!goal&&way<.05)s.speed=0
  // Parada, solo gira si los motores empujan.
  const push=Math.min(1,way/2+Math.abs(l.lever)*2)*(s.speed<-.3?-1:1)
  s.yaw=ease(s.yaw,l.steer*turning(s.speed)*push,dt,.22)
  s.heading=((s.heading+s.yaw*dt)%360+360)%360
  // Se tumba hacia dentro de la curva, como una moto.
  const lean=Math.atan(s.yaw*rad*s.speed/9.81)/rad
  s.heel=ease(s.heel,Math.max(-34,Math.min(34,lean*.52)),dt,.28)
  s.leeway=s.sway=s.risk=s.aback=s.jibBack=0
  const h=s.heading*rad
  s.x+=Math.sin(h)*s.speed*dt
  s.z-=Math.cos(h)*s.speed*dt
  hop(s,l,dt)
  const fade=Math.exp(-dt/.32)
  s.pitchHit*=fade
  s.rollHit*=fade
}

// Con una gravedad algo floja, para que el vuelo se disfrute.
const fall=7.2
/** De ola en ola: sale disparada, vuela, da el panzazo y vuelve a salir. */
function hop(s:State,l:Launch,dt:number){
  l.slap+=dt
  if(l.air>0||l.rise>0){
    l.rise-=fall*dt
    l.air+=l.rise*dt
    if(l.air>0)return
    l.blow=Math.min(1,-l.rise/9)
    l.air=l.rise=l.slap=0
    return
  }
  const fast=Math.abs(s.speed)-32
  if(fast<=0)return
  // Each crest is its own: the clock of the sea picks the next one.
  const luck=.5+.5*Math.sin(s.time*12.9898+s.x*.131)
  if(l.slap<.35+.75*luck)return
  l.rise=Math.min(10.5,.9+fast*.066)*(.45+.55*luck)*(.75+.25*Math.min(1,s.chop))
}

type Pose={x:number,z:number,heading:number}
const dry=(land:Sounding,x:number,z:number)=>{const h=land(x,z);return Number.isFinite(h)?h:12}
/** Una orilla o un muelle. De refilón resbala por ellos; de frente, se para.
    Devuelve la velocidad con la que llegó, o nada si había agua. */
export function fend(s:State,l:Launch,before:Pose,land:Sounding,objects:Obstacle[]){
  const t=solidContact(s,land,objects)
  if(!t)return
  let nx:number,nz:number
  if(t.overlap){nx=t.overlap.normalX;nz=t.overlap.normalZ}
  else if(t.object){nx=t.x-t.object.x;nz=t.z-t.object.z}
  else{nx=dry(land,t.x-4,t.z)-dry(land,t.x+4,t.z);nz=dry(land,t.x,t.z-4)-dry(land,t.x,t.z+4)}
  const sin=Math.sin(s.heading*rad),cos=Math.cos(s.heading*rad)
  const size=Math.hypot(nx,nz)
  if(size<1e-6){nx=-sin*Math.sign(s.speed||1);nz=cos*Math.sign(s.speed||1)}
  else{nx/=size;nz/=size}
  const into=-(nx*sin-nz*cos)*s.speed,way=Math.abs(s.speed)
  const fresh=l.bump>.6
  l.against=t.reason==='Límite de la zona'?'límite':t.reason==='Encallado'?'tierra':t.object?.vx!==undefined?'barco':'muelle'
  // Back to the last pose in open water, then along the wall if there is room.
  const dx=s.x-before.x,dz=s.z-before.z,cut=Math.min(0,dx*nx+dz*nz)
  const free=(x:number,z:number,heading:number)=>!solidContact({...s,x,z,heading},land,objects)
  const lift=(t.overlap?.depth??0)+.05
  const hard=into>.6*way&&way>.5
  const slide={x:before.x+dx-nx*cut+nx*lift,z:before.z+dz-nz*cut+nz*lift}
  s.x=before.x
  s.z=before.z
  s.heading=before.heading
  if(!hard&&free(slide.x,slide.z,before.heading)){
    s.x=slide.x
    s.z=slide.z
  }else if(t.overlap&&free(before.x+nx*lift,before.z+nz*lift,before.heading)){
    s.x=before.x+nx*lift
    s.z=before.z+nz*lift
  }
  if(hard){
    s.speed=-Math.sign(s.speed)*Math.min(2.2,.5+into*.06)
    l.lever=0
    // Against the shore at full tilt she jumps, as in the arcades.
    if(!l.air)l.rise=Math.min(5,into*.045)
  }else{
    // The bow falls off along the shore instead of digging in.
    const side=Math.sign((nx*cos+nz*sin)*(s.speed<0?-1:1))||1,turn=before.heading+side*1.6
    if(free(s.x,s.z,turn))s.heading=(turn+360)%360
    s.speed*=.965
  }
  s.yaw*=.5
  if(into>.8&&fresh)s.pitchHit=-Math.min(.09,into*.006)
  l.bump=0
  return fresh?Math.max(0,into):0
}

/** Lo que se dice en pantalla: al embarcar, cómo se lleva; luego, solo los golpes. */
export function launchWords(l:Launch){
  if(l.bump<2.6){
    if(l.against==='límite')return {title:'Hasta aquí llega el mapa',hint:'Da la vuelta con la rueda'}
    if(l.against==='tierra')return {title:'¡Tierra!',hint:l.lever?'Aparta la proa de la orilla':'Palanca atrás y busca agua'}
    return {title:l.against==='barco'?'¡Cuidado con ese barco!':'¡Muelle!',hint:l.lever?'Aparta la proa':'Palanca atrás y da la vuelta'}
  }
  if(l.aboard<7)return {title:'A Voadora · Solo a motor',hint:'Sube la palanca para correr y gira con la rueda'}
  if(l.aboard<14&&l.gear<2)return {title:'¿Más deprisa?',hint:'Pon «Volando»: sin límite, de ola en ola'}
}

/** Cámara de fuera: detrás de la popa, más lejos y con más campo cuanto más corre. */
export function launchChase(s:State,aspect:number){
  const way=Math.abs(s.speed)/36,fast=Math.min(1,way),over=Math.min(1,Math.max(0,way-1)/3.5),l=s.launch
  const air=l?.air??0,jolt=l?.34*l.blow*Math.exp(-6*l.slap)*Math.sin(27*l.slap):0
  return {reach:Math.max(12.5,8.6/aspect)*(1+.06*fast+.14*over)+.3*air,height:4.3-1.5*over+.3*air+jolt,aim:1.75+.1*over+.34*air+jolt*.5,wide:7*fast+10*over,
    lag:Math.max(-.3,Math.min(.3,s.yaw*rad*.42))}
}
/** Planeando, la proa va en el aire y la espuma nace a media eslora. */
export function shiftAft(s:State):State{
  const back=2.3*planing(s.speed),h=s.heading*rad
  return {...s,speed:(s.launch?.air??0)>.35?0:s.speed,x:s.x-back*Math.sin(h),z:s.z+back*Math.cos(h)}
}
