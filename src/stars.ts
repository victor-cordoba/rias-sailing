import {starAt,stars} from './firmament.ts'

// The stars of the drawn sky, already turned to the date, hour and place.
export type Star={id:string,x:number,y:number,z:number,magnitude:number,colour:number}
export function starsAt(utc:number,lat:number,lon:number):Star[]{
  return stars.map(s=>{
    const {x,y,z}=starAt(s,utc,lat,lon)
    return {id:s.id,x,y,z,magnitude:s.magnitude,colour:s.colour}
  })
}
