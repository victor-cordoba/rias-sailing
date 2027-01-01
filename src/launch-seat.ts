import type {State} from './sim.ts'

type Attitude={position:{y:number},rotation:{x:number,y:number,z:number}}
type Motion=Pick<State,'x'|'z'|'time'|'heel'|'rollHit'|'pitchHit'|'launch'>
type Sea=(x:number,z:number)=>number

// A Voadora hereda la inercia del J/80. Sus fuerabordas van más a popa
// que la última sección que flota en seaway. Tomamos el agua a ambos
// lados de los soportes, entre el espejo (3,95 m) y los ejes (4,49 m).
const aft=4.1,side=.85,rad=Math.PI/180
const limited=(x:number,range:number)=>Math.max(-range,Math.min(range,x))
export function launchSeat(){
  let then=NaN,x=0,z=0,lift=0,bank=0
  return (boat:Attitude,s:Motion,level:number,plane:number,surface:Sea)=>{
    if(!s.launch||plane>=1||s.launch.air>0){
      then=NaN
      return
    }
    const dt=s.time-then
    const jump=!(dt>=0&&dt<1)||Math.hypot(s.x-x,s.z-z)>4+12*dt
    then=s.time;x=s.x;z=s.z
    const rot=boat.rotation,cos=Math.cos(rot.y),sin=Math.sin(rot.y)
    const cx=s.x+aft*sin,cz=s.z+aft*cos
    // scene entrega a la espuma surface = tide.surface + level. La
    // posición del barco y tide.surface ya incluyen la altura de marea.
    const port=surface(cx-side*cos,cz+side*sin)-level
    const starboard=surface(cx+side*cos,cz-side*sin)-level
    // Comparar solo la respuesta a la ola conserva el giro y los golpes.
    const stern=boat.position.y-aft*Math.sin(rot.x-s.pitchHit)
    const slope=Math.atan((starboard-port)/(2*side))
    const roll=rot.z+s.heel*rad-s.rollHit
    // La reserva de recorrido admite una cresta de aleta. Amortiguar la
    // diferencia deja que una ola grande descubra una cola. Límites del
    // modelo visual en metros y radianes, estimados con viento de 12 y 24 kn.
    const relax=jump?1:-Math.expm1(-dt/.08)
    lift+=(.82*limited((port+starboard)*.5-stern,1.25)-lift)*relax
    bank+=(.58*limited(slope-roll,.36)-bank)*relax
    // Repartir el apoyo entre altura y cabeceo. Desaparece al planear.
    const weight=(1-plane)**2
    boat.position.y+=weight*.4*lift
    rot.x-=weight*.6*lift/aft
    rot.z+=weight*bank
  }
}
