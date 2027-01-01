// Tiempo real: la previsión de MeteoGalicia (MeteoSIX) para la hora en la que
// se juega. El servidor deja un resumen al día en `tiempo-real.json` y aquí se
// traduce a los mandos que ya tiene el juego: viento, cielo y marea. Es una
// previsión de modelo, no una medida, y sigue sin servir para navegar.
// El resumen trae un punto por zona, de Vigo a Muros, y manda el más cercano.
import {solarVector} from './solar.ts'
import {windPoint} from './settings.ts'

export const reportFile='./tiempo-real.json'
export type Hour={at:number,kmh:number,from:number,sky:string|null,air:number|null,rain:number|null,
  wave:number|null,period:number|null,water:number|null}
type Tide={at:number,height:number}[]
/** El parte de una zona: su punto en metros del juego y el puerto de su marea. */
export type Area={id:string,x:number,z:number,port:string,hours:Hour[],tide:Tide}
/** `hours` y `tide` son los de la ría de Vigo, que también es la primera zona. */
export type Report={made:number,source:string,hours:Hour[],tide:Tide,areas:Area[]}
export type Now={knots:number,from:number,sky:string|null,air:number|null,rain:number|null,wave:number|null,
  water:number|null,tide?:{height:number,rising:boolean}}
export type Light='dawn'|'noon'|'afternoon'|'sunset'|'night'|'mist'|'fog'|'storm'

const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)
const maybe=(v:unknown)=>num(v)?v as number:null

/** Las zonas del parte. `name` completa «Ahora en…» y `sea` es la zona de mar
    abierto de la que llega su mar de fondo: el juego ya le quita fuerza al
    abrigo de islas y cabos, y la ola de dentro la contaría dos veces.
    Los puntos están en servidor/tiempo-real.php. */
export const areas:Record<string,{name:string,sea:string}>={
  vigo:{name:'la ría de Vigo',sea:'cies'},
  'san-simon':{name:'la ensenada de San Simón',sea:'cies'},
  cies:{name:'las Cíes',sea:'cies'},
  baiona:{name:'la bahía de Baiona',sea:'cies'},
  pontevedra:{name:'la ría de Pontevedra',sea:'cies'},
  ons:{name:'la isla de Ons',sea:'cies'},
  arousa:{name:'la ría de Arousa',sea:'corrubedo'},
  salvora:{name:'la boca de Arousa',sea:'corrubedo'},
  corrubedo:{name:'el mar de Corrubedo',sea:'corrubedo'},
  muros:{name:'la ría de Muros y Noia',sea:'louro'},
  louro:{name:'la boca de Muros',sea:'louro'}
}
const perDegree=111195,perLon=perDegree*Math.cos(42.244*Math.PI/180)

function readHours(rows:unknown):Hour[]|undefined{
  if(!Array.isArray(rows)||!rows.length||rows.length>400)return
  const hours:Hour[]=[]
  for(const row of rows){
    if(!Array.isArray(row))return
    const [at,kmh,from,sky,air,rain,wave,period,water]=row as unknown[]
    if(!num(at)||!num(kmh)||!num(from)||(kmh as number)<0||(kmh as number)>300)return
    if(hours.length&&(at as number)<=hours[hours.length-1].at)return
    hours.push({at:at as number,kmh:kmh as number,from:((from as number)%360+360)%360,
      sky:typeof sky==='string'&&/^[A-Z_]{1,40}$/.test(sky)?sky:null,
      air:maybe(air),rain:maybe(rain),wave:maybe(wave),period:maybe(period),water:maybe(water)})
  }
  return hours
}
function readTide(rows:unknown):Tide{
  const tide:Tide=[]
  if(Array.isArray(rows)&&rows.length<=1000)for(const row of rows){
    if(!Array.isArray(row)||!num(row[0])||!num(row[1])||row[1]<-2||row[1]>8)continue
    if(tide.length&&row[0]<=tide[tide.length-1].at)continue
    tide.push({at:row[0],height:row[1]})
  }
  return tide
}
function place(point:unknown){
  if(!Array.isArray(point)||!num(point[0])||!num(point[1]))return
  return {x:(point[0]+8.728)*perLon,z:(42.244-point[1])*perDegree}
}

/** Lo que llega de la red se comprueba entero: un parte raro se descarta.
    Uno sin zonas, como los de antes, vale con la ría de Vigo para todo. */
export function readReport(data:unknown):Report|undefined{
  const d=data as {version?:unknown,made?:unknown,source?:unknown,point?:unknown,hours?:unknown,tide?:unknown,
    zones?:unknown,tides?:unknown}|null
  if(!d||d.version!==1||!num(d.made))return
  const hours=readHours(d.hours)
  if(!hours)return
  const tide=readTide(d.tide)
  const found:Area[]=[{id:'vigo',...(place(d.point)??{x:0,z:0}),port:'Vigo',hours,tide}]
  if(d.zones!==undefined){
    if(!Array.isArray(d.zones)||d.zones.length>40)return
    const ports=(d.tides&&typeof d.tides==='object'?d.tides:{}) as Record<string,unknown>
    const tides=new Map<string,Tide>([['Vigo',tide]])
    for(const zone of d.zones as {id?:unknown,point?:unknown,port?:unknown,hours?:unknown}[]){
      const at=place(zone?.point),rows=readHours(zone?.hours)
      if(!at||!rows)return
      const {id,port}=zone
      // Una zona que este juego aún no conoce no estorba a las demás.
      if(typeof id!=='string'||!Object.hasOwn(areas,id)||found.some(a=>a.id===id))continue
      const harbour=typeof port==='string'&&/^[\p{L} ]{1,30}$/u.test(port)&&Object.hasOwn(ports,port)?port:'Vigo'
      if(!tides.has(harbour))tides.set(harbour,readTide(ports[harbour]))
      found.push({id,...at,port:harbour,hours:rows,tide:tides.get(harbour)!})
    }
  }
  return {made:d.made as number,source:typeof d.source==='string'?d.source.slice(0,60):'MeteoGalicia',hours,tide,areas:found}
}

/** La zona cuyo punto queda más cerca. En la linde se queda la de antes hasta
    que la otra le saca un kilómetro, para no ir y venir con cada bordo. */
export function areaAt(report:Report,x:number,z:number,last?:string):Area{
  const far=(a:Area)=>Math.hypot(a.x-x,a.z-z)
  const near=report.areas.reduce((a,b)=>far(b)<far(a)?b:a),before=report.areas.find(a=>a.id===last)
  return before&&far(before)<far(near)+1000?before:near
}
/** Altura de ola en el mar abierto de esa zona, que es la que entra de fondo. */
export function seaFor(report:Report,area:Area,ms:number){
  const open=report.areas.find(a=>a.id===areas[area.id].sea)
  return (open&&nowIn(open,ms)?.wave)??nowIn(area,ms)?.wave??null
}

/** Un paso del viento hacia el del parte: un nudo y cinco grados, por el lado corto. */
export function easeWind(now:{wind:number,from:number},want:{wind:number,from:number}){
  const turn=((want.from-now.from)%360+540)%360-180
  return {wind:now.wind+Math.sign(want.wind-now.wind)*Math.min(1,Math.abs(want.wind-now.wind)),
    from:((now.from+Math.sign(turn)*Math.min(5,Math.abs(turn)))%360+360)%360}
}

/** La hora del parte más cercana a ahora, o nada si el parte ya no la cubre. */
export function nowIn(report:{hours:Hour[],tide:Tide},ms:number):Now|undefined{
  const t=ms/1000
  let best:Hour|undefined
  for(const hour of report.hours)if(!best||Math.abs(hour.at-t)<Math.abs(best.at-t))best=hour
  if(!best||Math.abs(best.at-t)>3600)return
  let tide:Now['tide']
  const next=report.tide.findIndex(point=>point.at>t)
  if(next>0){
    const a=report.tide[next-1],b=report.tide[next]
    if(b.at-a.at<=3600)tide={height:a.height+(b.height-a.height)*(t-a.at)/(b.at-a.at),rising:b.height>a.height}
  }
  return {knots:best.kmh/1.852,from:best.from,sky:best.sky,air:best.air,rain:best.rain,wave:best.wave,water:best.water,tide}
}

const vigo=[42.244,-8.728] as const
/** El cielo del juego que más se parece: la hora la pone el sol, y la niebla,
    la tormenta o un día cerrado la tapan. El juego no tiene cielo de lluvia
    sin rayos, así que la lluvia va como día cubierto. */
export function lightFor(sky:string|null,ms:number):Light{
  const state=sky??''
  if(/STORM/.test(state))return 'storm'
  if(/FOG/.test(state))return 'fog'
  const sun=solarVector(ms,...vigo).y,later=solarVector(ms+600000,...vigo).y
  if(sun<-.07)return 'night'
  if(/MIST|OVERCAST|RAIN|SHOWER|DRIZZLE|SNOW/.test(state))return 'mist'
  if(sun<.14)return later>sun?'dawn':'sunset'
  // Con el sol aún subiendo o recién pasado el mediodía, luz de mediodía.
  return solarVector(ms-5400000,...vigo).y>sun?'afternoon':'noon'
}

export const strongest=25
const tideSteps=[0,.4,.8,1.2]
/** Los valores para los mandos de Ajustes. La marea de Vigo va de unos 0,4 a
    4 m sobre el cero de la carta y el juego solo sube 1,2 m sobre su orilla:
    se reparte en proporción y se queda con el escalón más cercano. */
export function controlsFor(now:Now,ms:number){
  const knots=Math.round(now.knots)
  const level=now.tide?Math.min(1.2,Math.max(0,(now.tide.height-.4)/3.6*1.2)):undefined
  return {wind:Math.min(strongest,knots),capped:knots>strongest,from:Math.round(now.from/5)*5%360,light:lightFor(now.sky,ms),
    tide:level===undefined?undefined:String(tideSteps.reduce((a,b)=>Math.abs(b-level)<Math.abs(a-level)?b:a))}
}

const skies:Record<string,string>={SUNNY:'Despejado',HIGH_CLOUDS:'Nubes altas',PARTLY_CLOUDY:'Poco nuboso',MID_CLOUDS:'Nubes medias',
  CLOUDY:'Nuboso',MOSTLY_CLOUDY:'Muy nuboso',OVERCAST:'Cubierto',OVERCAST_AND_SHOWERS:'Cubierto con chubascos',
  WEAK_SHOWERS:'Chubascos débiles',SHOWERS:'Chubascos',WEAK_RAIN:'Lluvia débil',RAIN:'Lluvia',DRIZZLE:'Llovizna',
  STORMS:'Tormenta',STORM_THEN_CLOUDY:'Tormenta',MIST:'Bruma',FOG:'Niebla',FOG_BANK:'Bancos de niebla',
  SNOW:'Nieve',INTERMITENT_SNOW:'Nieve a ratos',MELTED_SNOW:'Aguanieve',RAIN_HAIL:'Lluvia y granizo'}
const comma=(v:number,digits:number)=>v.toFixed(digits).replace('.',',')

/** Una línea para Ajustes con lo que dice el parte de esta hora. */
export function wordsFor(now:Now,port='Vigo'){
  const knots=Math.round(now.knots)
  const parts=[knots<1?'Calma':'Viento del '+windPoint(now.from)+', '+knots+(knots===1?' nudo':' nudos')]
  if(now.sky&&skies[now.sky])parts.push(skies[now.sky])
  if(now.air!==null)parts.push(Math.round(now.air)+' °C')
  if(now.water!==null)parts.push('agua a '+Math.round(now.water)+' °C')
  if(now.wave!==null)parts.push('olas de '+comma(now.wave,1)+' m')
  if(now.tide)parts.push('marea '+(now.tide.rising?'subiendo':'bajando')+', '+comma(now.tide.height,1)+' m en '+port)
  return parts.join(' · ')
}
