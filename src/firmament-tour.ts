// The sky screen without its DOM: the hours of the night, how bodies rise and
// set and what lies under a finger.
import {compass,moonAt,refraction,star,starAt,sunAt,vigo,type Spot} from './firmament.ts'

const rad=Math.PI/180,minute=60000
/** From when the sun is nine degrees under the horizon until it is again. */
const dark=-9
export type Night={from:number,to:number}
/** The night that begins on a day of the ría, given as year, month and day. */
export function nightOf(day:string):Night{
  const noon=Date.parse(day+'T12:30:00Z')
  let from=noon,to=noon+1440*minute
  while(sunAt(from).altitude>dark)from+=5*minute
  while(sunAt(to).altitude>dark)to-=5*minute
  return {from,to}
}
const zone='Europe/Madrid'
const dayFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'})
const hourFormat=new Intl.DateTimeFormat('es-ES',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
/** Day and hour in the ría, whatever the clock of the device says. */
export const dayIn=(utc:number)=>dayFormat.format(utc)
export const hourIn=(utc:number)=>hourFormat.format(utc)
/** The day whose night holds `utc`, or the one to come if the sun is up. */
export function eveningOf(utc:number){
  const before=dayIn(utc-1440*minute)
  return utc<=nightOf(before).to?before:dayIn(utc)
}
/** `utc` kept inside the night. By day, an hour and a half after dusk. */
export function within(night:Night,utc:number){
  return utc>=night.from&&utc<=night.to?utc:Math.min(night.to,night.from+90*minute)
}
const degrees=(n:number)=>n.toFixed(0)+'°'
/** Where it stands now, in the words of someone on watch. */
export function whereabouts(p:Spot){
  const seen=p.altitude+refraction(p.altitude)
  return seen<0?'Ahora está bajo el horizonte.':
    'Ahora está a '+degrees(seen)+' de altura, hacia el '+compass(p.azimuth)+' ('+degrees(Math.round(p.azimuth)%360)+').'
}
/** Bearings where a body of that declination rises and sets. */
export function horizonMarks(dec:number,lat:number=vigo[0]){
  const c=(Math.sin(dec*rad)-Math.sin(-.57*rad)*Math.sin(lat*rad))/(Math.cos(lat*rad)*Math.cos(.57*rad))
  if(c>=1)return 'always'
  if(c<=-1)return 'never'
  const rise=Math.acos(c)/rad
  return {rise,set:360-rise}
}
export function comesAndGoes(id:string,utc:number){
  const m=horizonMarks(starAt(id,utc).dec)
  return m==='always'?'En la ría no se pone nunca.':m==='never'?'':
    'Sale por el '+degrees(m.rise)+' y se pone por el '+degrees(m.set)+', siempre en los mismos puntos.'
}
/** Middle of a figure, as a direction. */
export function middle(ids:string[],at:(id:string)=>{x:number,y:number,z:number}){
  const v=[...new Set(ids)].map(at).reduce((a,p)=>({x:a.x+p.x,y:a.y+p.y,z:a.z+p.z}),{x:0,y:0,z:0}),n=Math.hypot(v.x,v.y,v.z)
  return {x:v.x/n,y:v.y/n,z:v.z/n}
}
export const aimed=(v:{x:number,y:number,z:number})=>({azimuth:(Math.atan2(v.x,-v.z)/rad+360)%360,altitude:Math.asin(Math.min(1,Math.max(-1,v.y)))/rad})
export type Dot={id:string,x:number,y:number,magnitude:number}
/** The body that a finger means: the nearest, with a bonus for the bright. */
export function picked(dots:Iterable<Dot>,x:number,y:number,reach=30){
  let best:Dot|undefined,least=Infinity
  for(const d of dots){
    const away=Math.hypot(d.x-x,d.y-y)
    if(away>reach)continue
    const cost=away+6*d.magnitude
    if(cost<least){least=cost;best=d}
  }
  return best
}
/** Distance in pixels from a point to a stroke. */
export function offLine(x:number,y:number,a:{x:number,y:number},b:{x:number,y:number}){
  const dx=b.x-a.x,dy=b.y-a.y,t=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(a.x+t*dx-x,a.y+t*dy-y)
}
/** Where the line of the two pointers meets the Pole Star. */
export const guides:Record<string,string[]>={polar:['merak','dubhe','polar'],uma:['merak','dubhe','polar'],dubhe:['merak','dubhe','polar'],merak:['merak','dubhe','polar'],
  cas:['navi','polar'],navi:['navi','polar'],alkaid:['alioth','mizar','alkaid','arturo','espiga'],arturo:['alioth','mizar','alkaid','arturo'],
  espiga:['alioth','mizar','alkaid','arturo','espiga'],alnitak:['mintaka','alnitak','sirio'],sirio:['mintaka','alnitak','sirio'],
  ori:['aldebaran','mintaka','alnitak','sirio'],aldebaran:['alnitak','mintaka','aldebaran'],
  vega:['vega','deneb','altair','vega'],deneb:['vega','deneb','altair','vega'],altair:['vega','deneb','altair','vega']}
for(const ids of Object.values(guides))ids.forEach(star)
/** What the night is called in the settings: the moon that hangs over it. */
export function nightName(utc?:number){
  if(utc===undefined)return 'Luna llena'
  const m=moonAt(utc)
  return m.altitude<0||m.phase==='Luna nueva'?'Noche sin luna':m.phase
}
export const moonWords=(utc:number)=>{
  const m=moonAt(utc)
  return m.phase+', iluminada al '+Math.round(m.lit*100)+' %.'
}
