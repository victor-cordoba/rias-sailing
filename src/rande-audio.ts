import {approach,roadDistance} from './approach.ts'
import {rande} from './navigation.ts'
import {roadLength,roadTraffic,roadY,trafficX} from './rande-traffic.ts'
import {sound} from './storm.ts'
import {galicia} from './world.ts'

export type RandeListener={x:number,z:number,y?:number,waterLevel?:number,interior?:boolean,submerged?:boolean}
const rad=Math.PI/180,sa=Math.sin(rande.bearing*rad),ca=Math.cos(rande.bearing*rad)
const half=roadLength/2
const lanes=Array.from(new Set(roadTraffic.map(car=>car.z)),z=>roadTraffic.filter(car=>car.z===z))
function fade(x:number){
  return x<=0?0:x>=1?1:x*x*(3-2*x)
}

// Aproximación acústica del tablero recreado. El oído sigue a la cámara,
// incluido un giro de cabeza independiente del rumbo del casco.
export function randeField(time:number,sight:number,ear?:RandeListener){
  if(!galicia||!ear)return
  const dx=ear.x-rande.x,dz=ear.z-rande.z,y=ear.y??2,waterLevel=ear.waterLevel??0
  if(Math.abs(dx)>600||Math.abs(dz)>1150)return
  if(!Number.isFinite(dx+dz+y+time+sight+waterLevel))return
  const u=sa*dx-ca*dz,v=ca*dx+sa*dz,off=roadDistance(u,v)
  if(Math.hypot(off,Math.max(0,Math.abs(u)-half),y-roadY)>360)return
  const angle=(rande.bearing-sight)*rad,rightX=Math.sin(angle),rightZ=Math.cos(angle)
  // Cotas de rande-detail. La zona de reflexión funde la losa del vano
  // con las dos alas exteriores y los cajones de los accesos.
  const box=fade((Math.abs(u)-335)/24)*fade((off-.8)/2)*fade((10-off)/2)
  const inner=.85+(3.64-.85)*box
  const drop=inner+(2-inner)*fade((off-8)/10)
  const ceiling=roadY-drop+approach(u,0).rise,clearance=ceiling-y
  const cover=fade((44-off)/32)*fade(clearance/8)*fade((half-Math.abs(u))/40)
  const transmission=ear.submerged ? .1 : ear.interior ? .48 : 1
  // Sumar potencias por carril limita el coste a seis voces y evita saltos
  // de posición cuando cambia el vehículo más cercano.
  const voices=lanes.map(lane=>{
    let power=0,side=0,lorry=0,velocity=0,engine=0
    for(const {start,z,speed,truck} of lane){
      const now=trafficX(start,speed,time)
      if(Math.abs(now-u)>430)continue
      const pos=approach(now,z)
      const lag=Math.hypot(pos.x-u,pos.z-v,roadY+pos.rise-y)/sound
      const x=trafficX(start,speed,time-lag),q=approach(x,z)
      const a=q.x-u,b=q.z-v,h=roadY+q.rise-y,d=Math.hypot(a,b,h)
      if(d>=340)continue
      const gain=46/Math.max(30,d)*(truck?2.1:1)*fade((340-d)/210)*fade((half-Math.abs(x))/55)
      const p=gain*gain,scale=p/Math.max(d,1)
      power+=p
      side+=(a*rightX+b*rightZ)*scale
      velocity+=speed*(a*Math.cos(q.yaw)-b*Math.sin(q.yaw)+h*Math.tan(q.pitch))*scale
      if(truck){
        lorry+=p
        engine+=p*(.945+.084*Math.sin(start)+.026*(Math.abs(speed)-19))
      }
    }
    const total=power||1
    return {level:Math.sqrt(power)*transmission,pan:side/total,truck:lorry/total,
      engine:lorry?engine/lorry:1,doppler:sound/(sound+velocity/total)}
  })
  // Ida y vuelta al intradós y segundo rebote entre agua y tablero.
  const delay=2*Math.min(65,Math.max(1,clearance))/sound
  const water=2*Math.min(65,Math.max(1,ceiling-waterLevel))/sound
  return {voices,cover,transmission,delay,water}
}
type Field=NonNullable<ReturnType<typeof randeField>>

// Ruido mono propio, con puntos de lectura y velocidades distintos en cada
// carril. La semilla fija permite comparar dos tomas que solo cambian de oído.
function rolling(ctx:BaseAudioContext){
  // 4,1 s a 12 kHz. El filtro de rodadura más abierto se centra en 1,12 kHz.
  const buffer=ctx.createBuffer(1,49200,12000)
  const data=buffer.getChannelData(0)
  let seed=1978
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed/4294967296-.5
  }
  return buffer
}

// Seis cilindros a cuatro tiempos. A 1500 rpm son 75 encendidos/s.
// Cada impulso excita el bloque y el escape. La ligera irregularidad de
// fase y carga evita el zumbido fijo de un oscilador.
function diesel(ctx:BaseAudioContext){
  const buffer=ctx.createBuffer(1,180*160,12000),data=buffer.getChannelData(0)
  const pulse=new Float32Array(450),tau=2*Math.PI
  for(let i=0;i<pulse.length;i++){
    const t=i/buffer.sampleRate,phase=t*tau
    pulse[i]=.55*(Math.exp(-120*t)*(Math.sin(151*phase)+.26*Math.sin(326*phase))
      +.47*Math.exp(-82*t)*Math.sin(72*phase))
  }
  for(let i=0;i<180;i++){
    const f=i*tau/180
    const at=Math.round(160*i+12+9*Math.sin(f*4)+3*Math.sin(f*43))
    const load=.84+.14*Math.cos(i*tau/6)+.13*Math.sin(f*61)+.14*Math.sin(f*5)
    for(let k=0;k<pulse.length;k++)data[(at+k)%data.length]+=load*pulse[k]
  }
  const mean=data.reduce((s,v)=>s+v,0)/data.length
  for(let i=0;i<data.length;i++)data[i]-=mean
  return buffer
}

function connect(ctx:BaseAudioContext,hull:AudioNode,out:AudioNode,first:Field){
  const bus=ctx.createGain(),noise=rolling(ctx),pulses=diesel(ctx)
  bus.connect(out)
  const voices=first.voices.map((_,i)=>{
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner()
    source.buffer=noise
    source.loop=true
    source.playbackRate.value=.83+.059*i
    function band(q:number){
      const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
      filter.type='bandpass'
      filter.Q.value=q
      gain.gain.value=0
      source.connect(filter).connect(gain).connect(pan)
      return {hz:filter.frequency,level:gain.gain}
    }
    const chassis=band(1.6),tyre=band(.75)
    let motor:{source:AudioBufferSourceNode,level:AudioParam}|undefined
    if(lanes[i].some(v=>v.truck)){
      const engine=ctx.createBufferSource(),gain=ctx.createGain()
      engine.buffer=pulses
      engine.loop=true
      gain.gain.value=0
      engine.connect(gain).connect(pan)
      engine.start(ctx.currentTime,.31*i)
      motor={source:engine,level:gain.gain}
    }
    pan.connect(bus)
    source.start(ctx.currentTime,.63*i)
    return {source,pan:pan.pan,chassis,tyre,motor}
  })
  // Solo devuelven sonido las fuentes próximas al barco. Sin realimentación.
  const echoes=[.24,.085].map((share,i)=>{
    const delay=ctx.createDelay(i ? .8 : .4),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    delay.delayTime.value=first.delay+i*first.water
    filter.type='lowpass'
    filter.frequency.value=i?780:1650
    gain.gain.value=0
    hull.connect(delay).connect(filter).connect(gain).connect(bus)
    return {delay,share,level:gain.gain}
  })
  function set({voices:cars,transmission,cover,delay,water}:Field){
    const t=ctx.currentTime
    cars.forEach(({level,pan,doppler,truck,engine},i)=>{
      const v=voices[i]
      v.pan.setTargetAtTime(pan,t,.045)
      v.source.playbackRate.setTargetAtTime((.83+.059*i)*doppler,t,.075)
      v.chassis.hz.setTargetAtTime((158-64*truck)*doppler,t,.08)
      v.chassis.level.setTargetAtTime(level*(.33+.23*truck+.11*cover),t,.06)
      if(v.motor){
        v.motor.source.playbackRate.setTargetAtTime(engine*doppler,t,.08)
        v.motor.level.setTargetAtTime(level*truck*(.043+.033*cover)*fade((level-.2)/1.5),t,.08)
      }
      // Bajo las vigas queda el grave de la estructura y se apaga la rodadura.
      v.tyre.hz.setTargetAtTime((1120-700*cover)*doppler*transmission,t,.08)
      v.tyre.level.setTargetAtTime(level*(.19-.09*cover),t,.06)
    })
    echoes.forEach((echo,i)=>{
      echo.delay.delayTime.setTargetAtTime(delay+i*water,t,.1)
      echo.level.setTargetAtTime(echo.share*cover*transmission,t,.09)
    })
  }
  function stop(){
    bus.disconnect()
    for(const {delay} of echoes)hull.disconnect(delay)
    for(const {source,motor} of voices){
      source.stop()
      motor?.source.stop()
    }
  }
  return {set,stop}
}

export function randeAudio(ctx:BaseAudioContext,hull:AudioNode,out:AudioNode){
  let passage:ReturnType<typeof connect>|undefined
  function stop(){
    passage?.stop()
    passage=undefined
  }
  function update(time:number,sight:number,ear?:RandeListener){
    const field=randeField(time,sight,ear)
    if(!field)return stop()
    passage??=connect(ctx,hull,out,field)
    passage.set(field)
  }
  return {update,stop}
}
