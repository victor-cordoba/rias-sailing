// What the astrolabe asks of the sky. The sums are all in firmament.ts.
import {refraction,starAt,stars,sunAt} from './firmament.ts'

export type Body='sol'|'polar'
export type Place={lat:number,lon:number}
const spot=(body:Body,utc:number,{lat,lon}:Place)=>body==='sol'?sunAt(utc,lat,lon):starAt('polar',utc,lat,lon)

/** Height as an instrument sees it, lifted a little by the air. */
export function altitude(body:Body,utc:number,at:Place){
  const h=spot(body,utc,at).altitude
  return h+refraction(h)
}
/** Degrees that the air lifts it. */
export const lifted=(body:Body,utc:number,at:Place)=>refraction(spot(body,utc,at).altitude)
export const declination=(utc:number)=>sunAt(utc).dec
/** Degrees that the Pole Star stands over the pole, or under it (negative). */
export const overPole=(utc:number,at:Place)=>spot('polar',utc,at).altitude-at.lat
/** The moment of the day of `utc` when the Sun stops climbing. */
export function noon(utc:number,at:Place){
  const day=Math.floor(utc/86400000)*86400000
  let a=day+(12-at.lon/15-.6)*3600000,b=a+1.2*3600000
  while(b-a>2000){
    const p=a+(b-a)/3,q=b-(b-a)/3
    if(altitude('sol',p,at)<altitude('sol',q,at))a=p
    else b=q
  }
  return (a+b)/2
}
/** Stars round the Pole Star, for the eye behind the alidade: degrees to the
    right and up from it, and their magnitude. */
export function around(utc:number,at:Place,reach:number){
  const p=spot('polar',utc,at),deg=180/Math.PI,flat=Math.hypot(p.x,p.z)
  const right=[-p.z/flat,0,p.x/flat],up=[-p.y*p.x/flat,flat,-p.y*p.z/flat]
  return stars.map(star=>{
    const s=starAt(star,utc,at.lat,at.lon)
    return {id:star.id,x:(s.x*right[0]+s.z*right[2])*deg,y:(s.x*up[0]+s.y*up[1]+s.z*up[2])*deg,
      magnitude:star.magnitude,ahead:s.x*p.x+s.y*p.y+s.z*p.z>0}
  }).filter(s=>s.ahead&&Math.hypot(s.x,s.y)<reach)
}
