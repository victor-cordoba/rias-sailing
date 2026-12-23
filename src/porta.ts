import type {batch} from './deck.ts'

// End of the southern path in the PNOA 1-4 "faro" crop (280,346).
// Siting is approximate. The resampled 8 m grid gives 54 m here.
// The silhouette and gallery are scenic. No surveyed focal height,
// signal colour, flash pattern or usable aid to navigation is implied.
const focus=6.28
export const lightPorta={x:-15200,z:3528,y:53.4+focus}

export function buildPorta(site:ReturnType<typeof batch>,height:(x:number,z:number)=>number){
  const {x,z}=lightPorta,h=height(x,z)
  if(!(h>2))return
  const {loft,box,disc}=site
  const lime=0xf3eee1,stone=0x928a7c,iron=0x455456
  // Pairs are height and radius in metres from the local ground.
  function turn(color:number,...profile:[number,number][]){
    loft(profile.map(([rise,r])=>Array.from({length:16},(_,i):[number,number,number]=>{
      const angle=i*Math.PI/8
      return [x+r*Math.cos(angle),h+rise,z+r*Math.sin(angle)]
    })),color)
  }
  // The footing cuts into the sloping dry triangle, leaving a level sill.
  turn(0x766f64,[-1.45,3.38],[.38,3.16],[.47,3.08])
  turn(0xb6ab96,[.47,3.08],[.56,3.08],[.61,3],[.61,1.72])
  turn(stone,[.61,1.79],[1.03,1.79],[1.19,1.58])
  turn(lime,[1.19,1.58],[1.27,1.56],[4.74,1.29],[4.94,1.32])
  turn(0x968f84,[4.94,1.32],[5.29,1.96],[5.34,2.04])
  turn(lime,[5.34,2.04],[5.54,2.04],[5.59,1.97],[5.59,.72])
  // Entrance faces the path on the north side. A narrow seaward opening
  // and stone drip reveal the taper when viewed from the channel.
  box(x,h+1.83,z-1.52,.86,1.86,.24,iron)
  box(x,h+2.81,z-1.49,1.07,.13,.37,stone)
  box(x,h+3.66,z+1.37,.43,.79,.115,iron)
  box(x,h+3.22,z+1.42,.61,.09,.21,stone)
  // Slender square uprights plus continuous rails keep the horizon open.
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,u=Math.cos(a),v=Math.sin(a)
    box(x+1.88*u,h+6.055,z+1.88*v,.07,.96,.07,0xbac3bf)
    if(i%2===0)box(x+.695*u,h+focus,z+.695*v,.073,.91,.073,iron)
  }
  for(const y of [6.01,6.52]){
    turn(0xd7d8ce,[y-.033,1.858],[y-.033,1.917],[y+.033,1.917],
      [y+.033,1.858],[y-.033,1.858])
  }
  turn(iron,[5.59,.81],[5.81,.81],[5.87,.69])
  turn(0x809fa0,[5.87,.69],[6.69,.69])
  turn(iron,[6.69,.69],[6.73,.85],[6.81,.85],[7.14,.32],[7.17,.13])
  disc(x,h+7.16,z,.14,.18,iron)
  site.finish()
}
