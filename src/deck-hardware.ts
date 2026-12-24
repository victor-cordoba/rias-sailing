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

// The coachroof of the J/80 is one soft moulding: level from the bulkhead to
// the mast, then sinking into the foredeck in a single curve. Its sides lean
// inboard and turn into the roof through a wide shoulder. Measured on the
// J/Boats sail plan: 0.33 m over its foot at the bulkhead, 0.23 m of wall.
type Point=[number,number,number]
type Flat=[number,number]
const roof={top:1.032,deck:.66,mast:-.85,tip:-2.4,notch:-.119,aft:.095,jamb:.289,hatch:[-1.64,-2.22]}
const run=(z:number)=>Math.min(1,Math.max(0,(roof.mast-z)/(roof.mast-roof.tip)))
const sweep=(z:number)=>roof.top-(roof.top-station(z).sheer-.06)*run(z)**2.2
// The fore hatch needs a flat seat on the way down.
export const crown=(z:number)=>{
  const [a,b]=roof.hatch
  return z<a&&z>b?sweep(a)+(sweep(b)-sweep(a))*(a-z)/(a-b):sweep(z)
}
const level=(z:number)=>.48-.19*run(z)**1.3
// Shoulder, wall and cove from the edge of the level roof down to the deck,
// as fractions of the reach outboard and of the height.
const flank:Flat[]=(()=>{
  const bezier=(p:Flat[],t:number):Flat=>p.length===1?p[0]:
    bezier(p.slice(1).map((q,i):Flat=>[p[i][0]+(q[0]-p[i][0])*t,p[i][1]+(q[1]-p[i][1])*t]),t)
  const shoulder:Flat[]=[[0,0],[.44,0],[.6,.14],[.673,.36]]
  const cove:Flat[]=[[.855,.93],[.89,.995],[1,1]]
  return [...Array.from({length:12},(_,i)=>bezier(shoulder,i/11)),
    ...Array.from({length:5},(_,i)=>bezier(cove,i/4))]
})()
// Half a section, from the level roof outboard and down into the deck.
function half(z:number,shrink=1,sink=0):Flat[]{
  const base=station(z).sheer,top=base+(crown(z)-base)*shrink-sink,rise=top-base
  const reach=.275*(.45+.55*rise/(roof.top-roof.deck))*Math.max(.06,shrink),edge=level(z)-.17*(1-shrink)
  return [...flank.map(([a,b]):Flat=>[edge+a*reach,top-b*rise]),[edge+reach,base-.04]]
}
// Height of the moulding under a fitting.
export function roofAt(x:number,z:number){
  const side=half(z),u=Math.abs(x)
  if(u<=side[0][0])return side[0][1]
  const i=Math.max(1,side.findIndex(p=>p[0]>=u)),[a,b]=[side[i-1],side[i]]
  return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])
}

function cabin(deck:Parts,metal:Parts){
  companionway(deck,metal)
  const arch=(z:number,shrink=1,sink=0):Point[]=>{
    const side=half(z,shrink,sink)
    return [...[...side].reverse().map(([x,y]):Point=>[x,y,z]),...side.map(([x,y]):Point=>[-x,y,z])]
  }
  const body=[roof.notch,-.4,roof.mast,...Array.from({length:24},(_,i)=>roof.mast+(roof.tip-roof.mast)*(i+1)/24)]
  // The nose turns down and inboard in a quarter of a circle.
  const nose=Array.from({length:6},(_,i)=>{
    const a=(i+1)*Math.PI/12
    return arch(roof.tip-.12*Math.sin(a),Math.cos(a),i===5?.02:0).map(([x,y]):Point=>[x,y,roof.tip-.12*Math.sin(a)])
  })
  deck.loft([...body.map(z=>arch(z)),...nose],ivory,undefined,true)
  // Either side of the way below the roof carries on to the bulkhead, which
  // it meets in a rounded corner. Hollow over the berths, solid at the jambs.
  const side=half(0),inner=.6,under=roof.deck-.04,lining=.949
  for(const s of [-1,1]){
    const section=(z:number,inset:number,solid:boolean):Point[]=>{
      const skin=side.map(([x,y],i):Flat=>{
        const a=side[Math.max(0,i-1)],b=side[Math.min(side.length-1,i+1)]
        const length=Math.hypot(b[0]-a[0],b[1]-a[1])
        return [x-inset*(a[1]-b[1])/length,y-inset*(b[0]-a[0])/length]
      })
      const ring:Flat[]=[...[...skin].reverse(),[roof.jamb,roof.top-inset],
        [roof.jamb,solid?under:lining],[solid?roof.jamb:inner,solid?under:lining],[inner,under]]
      return (s>0?ring:[...ring].reverse()).map(([x,y]):Point=>[s*x,y,z])
    }
    const r=.05,turn=Array.from({length:5},(_,i)=>{
      const a=i*Math.PI/8
      return section(roof.aft-r+r*Math.sin(a),r*(1-Math.cos(a)),true)
    })
    const last=turn[4],mid=last.reduce((m,p)=>[m[0]+p[0]/last.length,m[1]+p[1]/last.length,roof.aft] as Point,[0,0,roof.aft] as Point)
    deck.loft([last.map(()=>mid),...[...turn].reverse(),section(roof.aft-r,0,false),section(roof.notch,0,false)],ivory)
  }
  deck.box(0,(lining+roof.top)/2,roof.notch-.012,2*roof.jamb,roof.top-lining,.024,ivory)
  // Moulded non-slip, following the roof.
  const tread=(from:number,to:number,x0:(z:number)=>number,x1:(z:number)=>number)=>{
    // Rounded corners in plan. The rows in between keep it on the curve.
    const c=.045,count=Math.max(8,Math.ceil((from-to)/.07))
    const rows=Array.from({length:count+1},(_,i)=>{
      const t=[0,.3,.7][i]??[0,.3,.7][count-i]??1
      const z=i<3?from-c*t:count-i<3?to+c*t:from-c+(to-from+2*c)*(i-2)/(count-4)
      return [z,c*(1-Math.sqrt(1-(1-t)**2))]
    })
    deck.loft([rows[0],...rows,rows[count]].map(([z,cut],i):Point[]=>{
      const y=crown(z)-.002,lift=i%(count+2)?.006:0,a=x0(z)+cut,b=x1(z)-cut
      return [[a,y,z],[b,y,z],[b,y+lift,z],[a,y+lift,z]]
    }),grip,undefined,false,false,true)
  }
  tread(-.17,-1.52,z=>-level(z)+.04,z=>level(z)-.04)
  for(const s of [-1,1])tread(.035,-.095,()=>s>0?roof.jamb+.035:-.44,()=>s>0?.44:-roof.jamb-.035)
  deck.panel(0,1.031,-.318,.74,.041,.40,.042,alloy)
  deck.panel(0,1.071,-.318,.69,.007,.36,.032,seal)
  deck.panel(0,1.077,-.318,.67,.009,.34,.022,glass,'top',true)
  deck.panel(0,1.041,-.104,.76,.046,.044,.019,teak)
  // Fore hatch on the slope: frame, rubber bed and smoked acrylic.
  const slab=(w:number,from:number,to:number,lift:number,thick:number,color:number,glazed=false)=>
    deck.loft([from,from,to,to].map((z,i):Point[]=>{
      const y=crown(z)+lift,k=i%3?1:0
      return [[-w*k,y,z],[w*k,y,z],[w*k,y+thick*k,z],[-w*k,y+thick*k,z]]
    }),color,undefined,false,glazed)
  slab(.262,-1.66,-2.2,-.004,.022,alloy)
  slab(.245,-1.677,-2.183,.014,.012,seal)
  slab(.226,-1.696,-2.164,.022,.012,glass,true)
  // Fixed lights let into the leaning sides: bed, frame and smoked acrylic.
  const [high,low]=[side[11],side[12]],slope=Math.hypot(low[0]-high[0],high[1]-low[1])
  const up:Flat=[(high[0]-low[0])/slope,(high[1]-low[1])/slope]
  for(const s of [-1,1]){
    const light=(length:number,height:number,from:number,to:number,color:number,target:Parts,glazed=false)=>{
      const r=height/2,rim=Array.from({length:24},(_,i):Flat=>{
        const a=(i+.5)*Math.PI/12,end=Math.cos(a)>0?1:-1
        return [end*(length/2-r)+r*Math.cos(a),r*Math.sin(a)]
      })
      const at=(along:number,over:number,out:number):Point=>{
        const x=(high[0]+low[0])/2+over*up[0]+out*up[1],y=(high[1]+low[1])/2+over*up[1]-out*up[0]
        return [s*x,y,-.47+along]
      }
      const rings=[rim.map(([u,v])=>at(u,v,from)),rim.map(([u,v])=>at(u,v,to)),rim.map(([u,v])=>at(u*.96,v*.8,to+.002)),rim.map(()=>at(0,0,to+.002))]
      target.loft(rings.map(ring=>s>0?ring:[...ring].reverse()),color,undefined,false,glazed)
    }
    light(.66,.119,-.004,.005,seal,deck)
    light(.64,.103,0,.008,alloy,metal)
    light(.62,.088,0,.011,glass,deck,true)
    // Sliding guides run forward either side of the mast.
    metal.panel(s*.381,1.034,-.389,.021,.018,.968,.008,alloy)
    for(const z of [-.829,-.294,.053])metal.screw(s*.381,1.052,z,.0045)
    // Grab rail on the shoulder, clear of the halyards.
    const x=s*.565,rail=(z:number)=>roofAt(x,z)
    for(const z of [-1.02,-.62,-.22]){
      metal.panel(x,rail(z)-.006,z,.059,.012,.085,.023,alloy)
      for(const d of [-.028,.028])metal.screw(x,rail(z)+.006,z+d,.005)
      metal.disc(x,rail(z)+.004,z,.017,.052,inox)
    }
    metal.rod([x,rail(-1.07)+.056,-1.07],[x,rail(-.17)+.056,-.17],.016,inox)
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
