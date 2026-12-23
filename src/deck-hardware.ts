import type {batch} from './deck.ts'
import {station} from './lines-plan.ts'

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
  deck.panel(0,.655,-.72,1.25,.305,1.63,.092,ivory)
  deck.panel(0,.949,-.72,1.298,.0785,1.69,.115,ivory)
  deck.panel(0,1.026,-.72,1.214,.01,1.59,.083,grip,'grip')
  deck.panel(0,.82,.092,.70,.023,.30,.029,seal,'aft')
  deck.panel(0,.844,.113,.60,.015,.23,.019,glass,'aft',true)
  // Removable washboard. Two stainless catches and a thumb pull
  // stand proud of the gasket on the aft face of the coachroof.
  for(const side of [-1,1]){
    metal.panel(side*.243,.911,.129,.048,.005,.021,.005,alloy,'aft')
    metal.rod([side*.243,.91,.131],[side*.243,.91,.142],.007,inox)
    metal.rod([side*.243,.91,.139],[side*.218,.893,.139],.0045,inox)
    for(const h of [.765,.935])metal.rod([side*.334,h,.166],[side*.334,h,.171],.005,inox)
  }
  metal.panel(0,.928,.129,.13,.006,.033,.013,alloy,'aft')
  deck.panel(0,.926,.135,.107,.002,.018,.008,seal,'aft')
  deck.panel(0,.655,.25,1.20,.083,.32,.045,ivory)
  deck.panel(0,1.031,-.13,.74,.041,.56,.042,alloy)
  deck.panel(0,1.071,-.13,.69,.007,.52,.032,seal)
  deck.panel(0,1.077,-.13,.67,.009,.50,.022,glass,'top',true)
  deck.panel(0,1.041,.135,.76,.046,.044,.019,teak)
  // Fore hatch, rubber bed, smoked acrylic and twin opening dogs.
  deck.panel(0,.654,-2.08,.54,.0285,.54,.071,grip,'grip')
  deck.panel(0,.682,-2.08,.495,.014,.495,.055,seal)
  metal.panel(0,.694,-2.08,.477,.0305,.477,.045,alloy)
  deck.panel(0,.723,-2.08,.42,.015,.42,.033,glass,'top',true)
  for(const side of [-1,1]){
    metal.rod([side*.085,.72,-2.318],[side*.184,.72,-2.318],.013,inox)
    metal.panel(side*.142,.737,-1.918,.096,.011,.026,.011,alloy)
    metal.screw(side*.171,.748,-1.918)
    const face=side<0?'port':'starboard'
    deck.panel(side*.623,.857,-.74,.119,.009,1.116,.058,seal,face)
    metal.panel(side*.631,.857,-.74,.103,.005,1.095,.05,alloy,face)
    deck.panel(side*.635,.857,-.74,.09,.005,1.08,.044,glass,face,true)
    deck.panel(side*.334,.718,.125,.038,.26,.043,.017,teak)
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
