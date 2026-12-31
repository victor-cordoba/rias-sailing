// The one door between the star lessons and the firmament of the game.
import {star,starAt,stars} from './firmament.ts'
import type {Sky} from './estrellas.ts'
// What is told apart from a moving boat, with the faint ones of the Plough
// and of the W inside.
const clear=stars.filter(s=>s.magnitude<3.45)
export const sky:Sky={
  at:(id,utc)=>starAt(id,utc),
  bright:utc=>clear.flatMap(s=>{
    const {x,y,z}=starAt(s,utc)
    return y>0?[{x,y,z,id:s.id,name:star(s.id)?.name??'',magnitude:s.magnitude}]:[]
  })
}
