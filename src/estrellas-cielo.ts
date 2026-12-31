// The one door between the star lessons and the firmament of the game.
import {seenMagnitude,star,starAt,stars} from './firmament.ts'
import type {Sky} from './estrellas.ts'
// What is told apart from a moving boat, with the faint ones of the Plough
// and of the W inside.
const clear=stars.filter(s=>s.magnitude<3.45)
export const sky:Sky={
  at:(id,utc)=>starAt(id,utc),
  bright:utc=>clear.flatMap(s=>{
    const {x,y,z,altitude}=starAt(s,utc)
    // Near the horizon the air puts out all but the brightest.
    return y>0&&seenMagnitude(s.magnitude,altitude)<5?[{x,y,z,id:s.id,name:star(s.id)?.name??'',magnitude:s.magnitude}]:[]
  })
}
