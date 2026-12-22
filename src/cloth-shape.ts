type Grid={setXYZ:(i:number,x:number,y:number,z:number)=>void}
export const sailColumns=25,sailRows=37

// Chords turn around the inclined luff, in the sail's own frame. The
// three corners remain on the rig. The sheet load is dimensionless and
// this deformation is illustrative, not an aerodynamic force solution.
export function shapeCloth(grid:Grid,height:number,length:number,rake:number,
  boom:number,load:number,time:number,clewRise=0){
  const luff=Math.hypot(height,rake),y=height/luff,z=rake/luff
  const side=Math.tanh(boom/6),slack=1-load
  const fullness=side*(.063+.07*load)
  for(let j=0;j<sailRows;j++){
    const v=1-j/(sailRows-1),chord=length*(1-v)*(1+(rake?-.055:.215)*v)
    const angle=side*v*(.09+.23*slack)
    const ca=Math.cos(angle),sa=Math.sin(angle)
    const flutter=slack*slack*.034*Math.sin(time*13-v*9)
    const crease=side*(.0024+.009*slack)*Math.sin(21*v*Math.PI)
    const leech=slack*slack*.033*v*(1-v)*Math.sin(time*16-v*11)
    for(let i=0;i<sailColumns;i++){
      const u=i/(sailColumns-1),aft=chord*u
      // Fuller forward than aft, with a travelling ripple as the cloth unloads.
      const camber=chord*4*u*(1-u)*(fullness*(1.23-.46*u)+flutter*u)
      const ripple=crease*u*(1-u)*Math.cos(7*u+v*1.5)+leech*u**4
      const cross=y*aft*sa+camber*ca+ripple
      const offset=camber*sa+y*aft*(1-ca)
      grid.setXYZ(j*sailColumns+i,cross,height*v+z*offset+clewRise*u*(1-v),rake*v+aft-y*offset)
    }
  }
}
