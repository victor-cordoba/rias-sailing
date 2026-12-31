import {starAt,stars} from './firmament.ts'

// The stars of the drawn sky, already turned to the date, hour and place.
export type Star={id:string,x:number,y:number,z:number,magnitude:number,colour:number}
export function starsAt(utc:number,lat:number,lon:number):Star[]{
  return stars.map(s=>{
    const {x,y,z}=starAt(s,utc,lat,lon)
    return {id:s.id,x,y,z,magnitude:s.magnitude,colour:s.colour}
  })
}
/** How a magnitude is drawn: light at the centre and size in pixels. Five
    magnitudes are a hundred times the light, and light times area keeps just
    that. Mostly light: a bright planet is still a point, not a small moon. */
export function glint(magnitude:number){
  const m=magnitude-5
  return {light:.32*10**(-.28*m),size:4.3*10**(-.06*m)}
}
