import {sailMembrane} from './sail-membrane.ts'

export type Grid={setXYZ:(i:number,x:number,y:number,z:number)=>void}
export const sailColumns=25,sailRows=37
export const shapeMembrane=sailMembrane(sailColumns,sailRows)
export const shapeJ80=shapeMembrane

// Chords turn around the inclined luff, in the sail's own frame. The
// three corners remain on the rig. The sheet load is dimensionless and
// this deformation is illustrative, not an aerodynamic force solution.
export function shapeCloth(grid:Grid,height:number,length:number,rake:number,
  boom:number,load:number,time:number,clewRise=0,columns=sailColumns,rows=sailRows,roach?:number){
  const luff=Math.hypot(height,rake),y=height/luff,z=rake/luff
  const side=Math.tanh(boom/6),slack=1-load
  const fullness=side*(.063+.07*load)
  for(let j=0;j<rows;j++){
    const v=1-j/(rows-1),chord=length*(1-v)*(1+(roach??(rake?-.055:.215))*v)
    // At the spar the foot stays inside its track. Allow the draft to
    // develop above the boom. The jib has a free foot and an inclined luff.
    const f=Math.min(1,v/.22),edge=rake&&(roach??0)<.5?1:.08+.92*f*f*(3-2*f)
    const angle=side*v*(.09+.23*slack)
    const ca=Math.cos(angle),sa=Math.sin(angle)
    const flutter=slack*slack*.034*Math.sin(time*13-v*9)
    const crease=side*(.0024+.009*slack)*Math.sin(21*v*Math.PI)
    const leech=slack*slack*.033*v*(1-v)*Math.sin(time*16-v*11)
    for(let i=0;i<columns;i++){
      const u=i/(columns-1),aft=chord*u
      // Fuller forward than aft, with a travelling ripple as the cloth unloads.
      const camber=edge*chord*4*u*(1-u)*(fullness*(1.23-.46*u)+flutter*u)
      const ripple=edge*crease*u*(1-u)*Math.cos(7*u+v*1.5)+leech*u**4
      const rise=clewRise*u*(1-v),reach=y*aft-z*rise
      const cross=reach*sa+camber*ca+ripple
      const offset=camber*sa+reach*(1-ca)
      grid.setXYZ(j*columns+i,cross,height*v+z*offset+rise,rake*v+aft-y*offset)
    }
  }
}
