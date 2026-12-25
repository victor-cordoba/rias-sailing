import type {batch} from './deck.ts'

type Parts=ReturnType<typeof batch>
type Point=[number,number,number]

// Original self-tailer study in metres. Two square drive profiles rotated
// through 45 degrees leave eight points. The dark floor sits below the rim.
// `dark` is a black anodised top, with only the drive socket left bright.
export function winchHead(metal:Parts,x:number,level:number,z:number,r:number,dark=false){
  const satin=dark?0x1d2125:0x88969a,inox=0xbcc8cc,iron=dark?0x14181b:0x47565e
  // Use the same angular samples at both ends of every ring. The section
  // rises on the outside and descends inside the drive, winding inwards.
  function ring(radius:number,h:number,star=false){
    return Array.from({length:48},(_,i):Point=>{
      const a=i*Math.PI/24
      const flank=(6-Math.min(i%6,6-i%6))*Math.PI/24
      const d=star?radius/Math.cos(flank):radius
      return [x+d*Math.cos(a),level+h,z+d*Math.sin(a)]
    })
  }
  metal.loft([ring(r-.009,.0067),ring(r-.009,.010),ring(r-.011,.012),
    ring(r-.018,.015),ring(.032,.015),ring(.031,.014)],satin)
  metal.loft([ring(.031,.014),ring(.026,.014),ring(.025,.015)],iron)
  metal.loft([ring(.025,.015),ring(.024,.018),ring(.022,.019),
    ring(.0101,.019,true),ring(.0087,.0175,true)],inox)
  metal.loft([ring(.0087,.0175,true),ring(.0087,.0073,true)],iron)
  metal.disc(x,level+.007,z,.013,.0005,0x121c21)
  // One engraved index on the crown shows the drum going round.
  metal.box(x+r-.021,level+.0152,z,.013,.0012,.0034,0xd3dbde)
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/3
    metal.screw(x+.038*Math.cos(a),level+.015,z+.038*Math.sin(a),.0031)
  }
}
