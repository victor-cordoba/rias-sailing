import {fleet,type BoatId} from './fleet.ts'
import {leap,type Visit} from './arroaces.ts'
import type {State} from './sim.ts'
import type {Group,PerspectiveCamera,Quaternion,Vector3} from 'three/webgpu'
import {winchZ} from './sheet-route.ts'

/** The order in which the round button of the top bar visits them. */
export const shots=['chase','aboard','helm','bow','crew','boat','rig'] as const
export type Shot=typeof shots[number]
export const nextShot=(shot:Shot):Shot=>shots[(shots.indexOf(shot)+1)%shots.length]
export const shotName=(shot:Shot,boat:BoatId)=>({chase:'Exterior',aboard:'A bordo',helm:boat==='oceanis'?'Rueda':'Caña',
  bow:'Amura',crew:'Tripulante',boat:'De cerca',rig:boat==='cat16'?'Carro':boat==='ilca'?'Escota':'Winche'})[shot]

export type Mount={eye:[number,number,number],aim:[number,number,number]}
// Hull coordinates in metres: starboard +X, up +Y, bow at -Z. The last
// figure is the way round ahead of the forestay.
const bow:Record<BoatId,Mount&{ahead:number}>={
  j80:{eye:[1.36,2.15,-2.2],aim:[.1,1.25,1.9],ahead:-4.7},
  cat16:{eye:[1.55,1.8,-2.35],aim:[1.42,1.1,.8],ahead:-3.5},
  ilca:{eye:[1.02,1.4,-1.8],aim:[.15,.62,.72],ahead:-2.8},
  oceanis:{eye:[1.95,3.3,-2.4],aim:[.25,2.1,4],ahead:-6.6}
}
/** Windward side of the boom, from -1 to 1. Zero as it crosses overhead. */
export const windward=(boom:number)=>-Math.tanh(boom/6)

type RailView={s:State,visit?:Visit,camera:PerspectiveCamera,calm:boolean,
  boat:Group,steady:Quaternion,level:number,dx:number,dz:number,orbit:number}
type Crossing={time:number,id:BoatId,blend:number,side:number,forward:number,crest:number}
const lastLeap=new WeakMap<PerspectiveCamera,Crossing>()
const ease=(x:number,lo:number,hi:number)=>{
  const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
  return t*t*(3-2*t)
}

// El salto que cruza la roda pasa por el soporte de Amura del ILCA.
// El instante central sale de las dos edades de espuma del propio salto.
// En pausa y al saltar directamente a ese fotograma se ve el mismo plano.
function crossing({s,visit,camera}:RailView){
  if(visit){
    lastLeap.delete(camera)
    if(visit.kind!=='gaspar'||!visit.play)return
    const jump=leap(s,visit,0)
    if(!jump.cross)return
    const dt=(jump.up+jump.down)*.5,blend=1-ease(Math.abs(dt),.95,2.75)
    if(!blend)return
    const top=leap({...s,time:s.time-dt},visit,0)
    const frame={time:s.time,id:s.boat,blend,side:jump.side,forward:top.f,crest:top.depth}
    lastLeap.set(camera,frame)
    return frame
  }
  // El encuentro se puede interrumpir al cambiar el viento o desactivar
  // la fauna. Recoger la cámara sin continuar siguiendo al animal.
  const last=lastLeap.get(camera)
  if(!last)return
  const elapsed=s.time-last.time
  if(last.id!==s.boat||elapsed<0||elapsed>=1.45){lastLeap.delete(camera);return}
  return {...last,blend:last.blend*(1-ease(elapsed,0,1.45))}
}

// On the windward bow, clear of the headsail, looking back at the crew. In a
// tack it goes round ahead of the forestay instead of through the cloth.
export function bowMount(boat:BoatId,boom:number):Mount{
  const {eye,aim,ahead}=bow[boat],side=windward(boom),round=1-side*side
  return {eye:[eye[0]*side,eye[1]+.25*round,eye[2]+(ahead-eye[2])*round],aim:[aim[0]*side,aim[1],aim[2]]}
}

/** Amura conserva la mirada libre. La proa queda a 180° de la cámara normal. */
export function frameBow(view:RailView,focus:Vector3,point:Vector3,axis:Vector3){
  const {s,camera,boat,steady,level,dx,dz,orbit,calm}=view
  const {eye,aim}=bowMount(s.boat,s.boom)
  camera.position.set(...eye).applyQuaternion(boat.quaternion).add(boat.position)
  focus.set(...aim).sub(point.set(...eye)).applyQuaternion(steady)
  const pass=crossing(view)
  if(pass){
    const {blend,side,forward,crest}=pass
    // Barlovento. Ganar altura sobre la proa para despejar el foque al
    // pasar Gaspar a sotavento. En vertical hace falta más distancia.
    const wind=-Math.tanh(s.boom/15),over=1-wind*wind
    const tall=Math.min(1,Math.max(0,1/camera.aspect-.83))
    const open=calm?.80:ease(wind*side,-2.65,1.85)
    // En teléfono, recuperar la distancia extra de popa por el costado.
    // Si se mantiene atrás, la vela tapa la caída al otro lado de la proa.
    const clear=tall*(1-ease(open,.25,.88))
    const aft=1.42+2.35*open+(tall-.88*clear)*(1.44+2.42*open)+(calm?.65:0)
    const lift=2.60-2.48*open+tall*(3.3-2.72*open)
    point.set(wind*(fleet[s.boat].beam*.5+1.92-.72*open+.57*clear),
      crest+lift+over*(4.45+6.25*tall-lift),-forward+aft+over*(.52-aft))
    // Al virar, pasar por delante del estay. La botavara puede haber
    // cambiado de banda mientras el casco aún conserva la escora anterior.
    const heel=s.heel*rad,limit=Math.atan2(.76*Math.abs(point.x),point.y)
    const keep=s.boom*s.heel<0?0:Math.sign(heel)*Math.min(Math.abs(heel),limit)
    point.applyAxisAngle(axis.set(0,0,1),heel-keep)
    point.applyQuaternion(boat.quaternion).add(boat.position)
    camera.position.lerp(point,blend)

    // Antes del giro de 180° se invierten X y Z. Seguir solo una parte
    // del salto y dejar espacio para el horizonte y la caída al agua.
    const across=calm?0:.37*side/Math.sqrt(1+.15*side*side)
    point.x-=s.x+dx*forward-dz*across
    point.y=level+crest-.68-point.y
    point.z-=s.z+dz*forward+dx*across
    // Evitar la singularidad de mirar en vertical durante una virada.
    point.lerp(axis.set(-1.46*dx,-4.78,-1.46*dz),over*(.28+.24*over))
    point.y=Math.max(point.y,-Math.hypot(point.x,point.z)*(.45+.49*(1-open)+3.37*over))
    focus.normalize().lerp(point.normalize(),blend)
  }
  focus.applyAxisAngle(camera.up,-orbit).add(camera.position)
  camera.lookAt(focus)
}
/** Over the helmsman's shoulder, a step inboard so the bow stays in sight. */
export function shoulder(head:readonly number[]):[number,number,number]{
  const inboard=.46+.3*Math.min(1.2,Math.max(0,Math.abs(head[0])-.8))
  return [head[0]-inboard*Math.tanh(2.4*head[0]),head[1]+.36,head[2]+1.72]
}
const rad=Math.PI/180
/** Vertical field of the wide lens at the helm: 116° across, up to 100° tall. */
export const wideField=(aspect:number)=>Math.min(100,Math.max(68,2*Math.atan(Math.tan(58*rad)/aspect)/rad))
/** Seated amidships, under the boom, with a winch at either hand. */
export function winchMount(aspect:number):{eye:[number,number,number],pitch:number}{
  const tall=Math.max(0,Math.min(1,(1-aspect)/.45))
  return {eye:[0,1.5,winchZ+1.66+.42*tall],pitch:-.33+.07*tall}
}
/** Both winches across, 78° wide where the screen allows it. */
export const winchField=(aspect:number)=>Math.min(100,Math.max(56,2*Math.atan(Math.tan(39*rad)/aspect)/rad))
/** Behind the tiller, or beside the helmsman on the boat with two wheels. */
export function helmMount(boat:BoatId,boom:number):{eye:[number,number,number],pitch:number}{
  if(boat==='cat16')return {eye:[.5*windward(boom),1.95,3.9],pitch:-.42}
  if(boat==='ilca')return {eye:[0,1.42,2.72],pitch:-.38}
  if(boat==='oceanis')return {eye:[.6*windward(boom),2.98,5.2],pitch:-.4}
  return {eye:[.2*windward(boom),2.3,4.1],pitch:-.33}
}

// Aboard the 34.1 the post stays manned when the sails come down. Use
// the actual collar, not the boom or a second estimate of the crossing.
// Keep the operator's gaze independent of the character's idle glances.
export function wheelEyes(collar:readonly number[],aspect:number,yaw=0,tilt=0,height=1.61){
  const tall=Math.max(0,Math.min(1,(1.6-aspect)/1.1))
  const pitch=-(28+2*tall)*rad
  // A glance aft turns about the neck. Bending to look down brings the
  // eyes forward of the chest, never through it or the wheel.
  const dip=Math.max(0,Math.min(1,-tilt/.83)),bend=dip*dip*(3-2*dip)
  // A low eye must clear the shoulders even on a glance abeam. A high
  // eye needs a little more reach to look past the collar towards the feet.
  const low=Math.max(0,(1.61-height)/.10),high=Math.max(0,height-1.61)
  const down=.33+.60*high+.043*tall
  // Looking straight down along a shoulder takes up to another 37.5 mm
  // to see past the raised sleeve of the hand on the low side of the rim.
  // When the collar leans outboard of the hub, look past the raised
  // shoulder. The extra reach follows the gaze and fades at the centre.
  const over=Math.min(1,Math.max(0,(Math.abs(collar[0])-.99)/.06))
  const lean=over*over*(3-2*over)
  const clear=(1-low)*((.017+.010*tall)*lean+bend*(.026*lean+.46*high))
  const abeam=(.185+.125*low)*(1-bend)+(down+.25*high)*bend+clear+.009*tall*(1-low)
  const ahead=(.15+.078*low)*(1-bend)+down*bend+clear
  const eye:[number,number,number]=[collar[0]+abeam*Math.sin(yaw),
    collar[1]+.085+(height-1.61),collar[2]-.015-ahead*Math.cos(yaw)]
  return {eye,near:.07,pitch,fov:98+8*tall}
}

export type Sway={pitch:number,roll:number,yaw:number}
/** Share of the quick rocking that the eye takes out: none up to 13 knots, half from 22. */
export const steadied=(chop:number)=>.5*Math.min(1,Math.max(0,(chop-1.1)/.7))
// A head aboard does not rock with the deck: the neck keeps it nearer the
// horizon. In a breeze the views tied to the hull follow the slow part of her
// motion and only a share of the quick part. Heel, blows and the place of the
// eye stay with the hull. Returns what to add to her pitch, roll and yaw.
export function steadyEye(lag=.7){
  let time=NaN,calm:Sway={pitch:0,roll:0,yaw:0}
  return (ride:Sway|undefined,now:number,chop:number):Sway=>{
    if(!ride)return {pitch:0,roll:0,yaw:0}
    const dt=now-time
    // A new game, a jump on the chart or a replay starts from her own pose.
    if(!(dt>=0&&dt<1))calm={pitch:ride.pitch,roll:ride.roll,yaw:ride.yaw}
    else{
      const k=1-Math.exp(-dt/lag)
      calm.pitch+=(ride.pitch-calm.pitch)*k;calm.roll+=(ride.roll-calm.roll)*k;calm.yaw+=(ride.yaw-calm.yaw)*k
    }
    time=now
    const share=steadied(chop)
    return {pitch:(calm.pitch-ride.pitch)*share,roll:(calm.roll-ride.roll)*share,yaw:(calm.yaw-ride.yaw)*share}
  }
}
