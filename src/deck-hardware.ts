import type {batch} from './deck.ts'
import {station} from './lines-plan.ts'
import {companionway} from './j80-companionway.ts'

type Parts=ReturnType<typeof batch>
const ivory=0xf4f3ee,grip=0xdadeda,seal=0x394345,glass=0x183342
const inox=0xc1cdd1,alloy=0x63727c,teak=0xa0653e

// A pair of removable lids between the aft rails and the mooring cleats.
// The raised sill starts below the sheer, which climbs towards the transom.
function locker(deck:Parts,metal:Parts,side:number){
  const x=side*.609,z=3.33
  deck.panel(x,.655,z,.378,.044,.86,.047,ivory)
  deck.panel(x,.698,z,.356,.004,.834,.039,seal)
  deck.panel(x,.701,z,.344,.011,.822,.034,ivory)
  deck.panel(x,.711,z,.297,.0035,.775,.023,grip,'grip')
  // The two leaves straddle the gasket. The pin passes through three
  // alternating knuckles and the pull on the inboard edge folds flat.
  for(const offset of [-.278,.278]){
    const hinge=x+side*.171,v=z+offset
    for(const sign of [-1,1]){
      const u=hinge+side*sign*.017
      metal.box(u,sign<0?.712:.706,v,.028,sign<0?.006:.016,.061,alloy)
      for(const t of [-.019,.019])metal.screw(u,.715,v+t,.0045)
    }
    metal.rod([hinge,.716,v-.037],[hinge,.716,v+.037],.0035,alloy)
    for(const d of [-.022,0,.022]){
      metal.rod([hinge,.716,v+d-.01],[hinge,.716,v+d+.01],.006,inox)
    }
  }
  const u=x-side*.114
  metal.panel(u,.713,z,.064,.004,.093,.021,inox)
  deck.panel(u,.716,z,.049,.003,.074,.016,seal)
  metal.rod([u,.722,z-.022],[u,.722,z+.022],.004,inox)
  for(const t of [-.022,.022]){
    metal.rod([u,.722,z+t],[u+side*.021,.718,z+t],.004,inox)
  }
}

function cabin(deck:Parts,metal:Parts){
  companionway(deck,metal)
  // The roof is notched over the companionway. The hatch waits forward, on
  // its guides, with its teak pull at the after edge.
  deck.panel(0,.949,-.842,1.298,.0785,1.446,.115,ivory)
  deck.panel(0,1.026,-.842,1.214,.01,1.346,.083,grip,'grip')
  for(const side of [-1,1]){
    deck.panel(side*.4745,.949,-.0875,.349,.0785,.425,.045,ivory)
    deck.panel(side*.471,1.026,-.1175,.272,.01,.385,.03,grip,'grip')
  }
  deck.panel(0,1.031,-.318,.74,.041,.40,.042,alloy)
  deck.panel(0,1.071,-.318,.69,.007,.36,.032,seal)
  deck.panel(0,1.077,-.318,.67,.009,.34,.022,glass,'top',true)
  deck.panel(0,1.041,-.104,.76,.046,.044,.019,teak)
  // The coachroof is born at deck level ahead of the fore hatch and climbs
  // to full height at the mast, narrowing towards the bow: no front wall.
  const nose={aft:-1.45,front:-2.46}
  const crown=(z:number)=>{
    const t=Math.min(1,Math.max(0,(nose.aft-.1-z)/(nose.aft-.1-nose.front)))
    // Ease out of the flat roof, then run straight down to the deck.
    return 1.036-(1.036-station(z).sheer-.012)*(t*t*(3-2*t)*.35+t*.65)
  }
  const half=(z:number)=>.649-.3*((nose.aft-z)/(nose.aft-nose.front))**1.35
  type Point=[number,number,number]
  deck.loft(Array.from({length:14},(_,i)=>{
    const z=nose.aft+(nose.front-nose.aft)*i/13,top=crown(z),w=half(z),foot=station(z).sheer-.04
    return Array.from({length:29},(_,j):Point=>{
      const a=j*Math.PI/28,c=Math.cos(a),u=Math.sin(a)
      return [w*Math.sign(c)*Math.abs(c)**.42,foot+(top-foot)*u**.42,z]
    })
  }),ivory)
  // Fore hatch on the slope: frame, rubber bed and smoked acrylic.
  const slab=(w:number,from:number,to:number,lift:number,thick:number,color:number,glazed=false)=>
    deck.loft([from,from,to,to].map((z,i):Point[]=>{
      const y=crown(z)+lift,k=i%3?1:0
      return [[-w*k,y,z],[w*k,y,z],[w*k,y+thick*k,z],[-w*k,y+thick*k,z]]
    }),color,undefined,false,glazed)
  slab(.262,-1.66,-2.2,-.004,.022,alloy)
  slab(.245,-1.677,-2.183,.014,.012,seal)
  slab(.226,-1.696,-2.164,.022,.012,glass,true)
  for(const side of [-1,1]){
    const face=side<0?'port':'starboard'
    deck.panel(side*.623,.857,-.74,.119,.009,1.116,.058,seal,face)
    metal.panel(side*.631,.857,-.74,.103,.005,1.095,.05,alloy,face)
    deck.panel(side*.635,.857,-.74,.09,.005,1.08,.044,glass,face,true)
    // Sliding guides run forward either side of the mast.
    metal.panel(side*.381,1.034,-.389,.021,.018,.968,.008,alloy)
    for(const z of [-.829,-.294,.053])metal.screw(side*.381,1.052,z,.0045)
    for(const z of [-1.36,-.81,-.26]){
      const x=side*.54
      metal.panel(x,1.035,z,.059,.008,.085,.023,alloy)
      for(const d of [-.028,.028])metal.screw(x,1.043,z+d,.005)
      metal.disc(x,1.043,z,.017,.05,inox)
    }
    metal.rod([side*.54,1.093,-1.41],[side*.54,1.093,-.21],.016,inox)
  }
}

export function joinery(deck:Parts,metal:Parts){
  cabin(deck,metal)
  for(const side of [-1,1]){
    // Carry the front edge under the entire foot of the turning block.
    // Keep the aft seating and the tails of the sheets at their old levels.
    const x=side*.775
    deck.panel(x,.655,1.235,.306,.0975,2.51,.066,ivory)
    deck.panel(x,.751,1.234,.246,.014,2.424,.034,grip,'grip')
    // Clutch cheek plates leave a clear 18 mm channel for the 12 mm line.
    const u=side*.44
    metal.panel(u,1.034,.065,.064,.012,.138,.014,alloy)
    for(const t of [-1,1])deck.panel(u+t*.019,1.045,.065,.020,.048,.125,.009,seal)
    metal.rod([u-.034,1.087,.096],[u+.034,1.087,.096],.008,inox)
    metal.rod([u,1.094,.1],[u,1.113,-.036],.013,alloy)
    deck.rod([u,1.107,.01],[u,1.113,-.036],.015,seal)
    locker(deck,metal,side)
    // Bed the anchor plates on the rising aft deck.
    const v=station(3.79).sheer
    deck.panel(side*.34,v-.008,3.79,.124,.712-v,.129,.034,seal)
    for(const z of [3.12,3.72]){
      const base=station(z).sheer-.005
      metal.disc(side*.36,base,z,.022,.703-base,alloy)
    }
  }
}
