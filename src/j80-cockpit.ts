import type {batch} from './deck.ts'
import {station} from './lines-plan.ts'

// The sole and the seats have distinct heights. The opening is cut into
// the hull itself. The upper return overlaps its edge under both seats.
// `door` is half the width of the way below and `sill` the top of its step.
// The deck is open from `well` aft, under the coachroof first.
// The class boat has a 3.7 m cockpit that runs to a low wall at the transom.
export const cockpit={front:.10,aft:3.8,half:.656,sole:.407,sill:.53,door:.285,well:-.8}
// The mainsheet traveller crosses the sole just ahead of the tiller. `drop`
// lowers the old seat-height fittings on to its moulded bridge.
export const traveller={z:2.2,drop:-.2755}
type Parts=ReturnType<typeof batch>
type Point=[number,number,number]
export function cockpitTub(deck:Parts,metal:Parts){
  const ivory=0xf0f0e9,rubber=0x343432,alloy=0x596978
  const {sole,sill,door}=cockpit,middle=(cockpit.front+cockpit.aft)/2,extra=(cockpit.aft-cockpit.front)/2-.628
  // Sweep from the outer lip down to the horizontal land. Starting on
  // the starboard aft radius makes the visible normals face into the tub.
  // The ring begins and ends at the jambs of the companionway: open above
  // the sill, closed under it.
  const ring=([x,y]:number[]):Point[]=>{
    const r=.055,front=middle-x-extra
    // The lip follows the sheer, which climbs towards the transom.
    const lip=Math.max(0,(y-sill)/(.657-sill))
    return [[door,y,front],...Array.from({length:28},(_,i):Point=>{
      const k=(Math.floor(i/7)+3)%4,a=(k+(i%7)/6)*Math.PI/2
      const z=middle+(k<2?1:-1)*(x+extra-r)+r*Math.sin(a)
      return [(k===0||k===3?1:-1)*(x-r)+r*Math.cos(a),y+lip*(station(z).sheer-.66),z]
    }),[-door,y,front]]
  }
  deck.loft([[.668,.657],[.664,.663],[.649,.669],[.641,.667],[.635,.661],
    [.629,.642],[.625,sill]].map(ring),ivory,undefined,true)
  deck.loft([[.625,sill],[.621,sole+.036],[.619,sole+.015],[.614,sole+.005],[.606,sole],
    [.599,sole-.003],[.57,sole-.012]].map(ring),ivory)
  deck.panel(0,sole-.031,middle,1.229,.029,cockpit.aft-cockpit.front-.05,.034,rubber)
  // Chamfered centreline foot braces either side of the mainsheet track.
  for(const [z,len] of [[1.27,1.47],[2.5,.26]]){
    deck.panel(0,sole-.006,z,.119,.066,len,.046,ivory)
    deck.panel(0,sole+.059,z,.066,.004,len-.062,.024,0xd7dcd8,'grip')
  }
  // The traveller lands on a low bridge moulded across the sole.
  deck.panel(0,sole-.004,traveller.z,1.2,.068,.12,.03,ivory)
  for(const side of [-1,1]){
    for(const z of [.46,cockpit.aft-.105]){
      metal.panel(side*.526,sole,z,.058,.003,.058,.027,0x9ca7a9)
      metal.disc(side*.526,sole+.003,z,.017,.001,0x202a31)
      for(const offset of [-.007,.007])
        metal.rod([side*.526+offset,sole+.005,z-.016],[side*.526+offset,sole+.005,z+.016],.002,alloy)
    }
  }
}

// A gathered pouch, with a rolled open lip and a shadowed lining.
export function sheetBag(deck:Parts,metal:Parts,side:number,x=side*.489,up=0,aft=0,size=1){
  const ring=(y:number,w:number,d:number,wrinkle:number):Point[]=>
    Array.from({length:36},(_,i)=>{
      const a=-i*Math.PI/18
      const dz=size**3*wrinkle*Math.sin(a*7+side*y*22)*Math.sin(a)**2
      return [x+size*w*Math.cos(a),up+y+size**3*wrinkle*.4*Math.sin(5*a),aft+.096+size*d*(1+Math.sin(a))+dz]
    })
  // Ring normals point outward as the cloth descends from the lip.
  deck.loft([ring(.974,.116,.068,.003),ring(.923,.122,.073,.005),ring(.827,.126,.078,.008),
    ring(.77,.116,.065,.005),ring(.759,.106,.052,.004),ring(.754,.003,.003,0)],0x697d87)
  // Folded canvas binding. Two load tapes follow the puckered front,
  // with a pressed eyelet and a pair of bar tacks at the top of each.
  deck.loft([ring(.981,.116,.066,.003),ring(.986,.118,.069,.003),
    ring(.984,.121,.071,.003),ring(.968,.121,.071,.003),ring(.965,.119,.069,.003)],0xe1ddcb)
  deck.loft([ring(.786,.122,.072,.005),ring(.776,.12,.07,.005)],0x394f58)
  for(const i of [24,30]){
    const web:Point[]=[]
    for(const [y,w,d,wrinkle] of [[.981,.121,.071,.003],[.968,.121,.071,.003],[.923,.122,.073,.005],
      [.875,.124,.076,.006],[.827,.126,.078,.008],[.785,.122,.072,.005],[.764,.115,.064,.005]]){
      const [u,h,z]=ring(y,w,d,wrinkle)[i]
      web.push([u,h,z+.002])
    }
    deck.loft(web.map(([u,h,z])=>[
      [u+.008,h,z-.005],[u+.008,h,z+.003],[u+.006,h,z+.004],
      [u-.006,h,z+.004],[u-.008,h,z+.003],[u-.008,h,z-.005]
    ]),0x405967)
    const [u,h,z]=web[1]
    metal.rod([u,h,z+.002],[u,h,z+.007],.006,0xc3cdd0)
    deck.rod([u,h,z+.007],[u,h,z+.008],.0033,0x172127)
    for(const dy of [-.013,-.017])deck.rod([u-.006,h+dy,z+.005],[u+.006,h+dy,z+.005],.0008,0xe4e0d6)
  }
  deck.loft([ring(.86,.002,.001,0),ring(.938,.107,.062,.002),ring(.984,.119,.069,.003)],0x1b2b33)
  for(const d of [-.094,.094]){
    const u=x+size*d
    metal.rod([u,up+.976,aft+.085],[u,up+.976,aft+.128],.009,0x869297)
  }
}
