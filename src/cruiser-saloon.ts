import type {deckBatch} from './deck.ts'

// The way below on the Oceanis: washboards stowed, hatch slid forward. What
// can be seen from the cockpit is built: saloon, galley and the bulkhead of
// the heads, laid out after the builder's accommodation plan. The cabins
// are not. Local metres, bow -Z.
type Parts=ReturnType<typeof deckBatch>
type Point=[number,number,number]
export const saloon={
  // Opening in the bulkhead, and how far aft the roof is cut for the hatch.
  door:.365,sill:1.19,lintel:1.632,roof:1.44,
  // Aft face of the coachroof, 68 % of the hull length from the stem as on
  // the builder's accommodation plan.
  bulk:1.79,
  // Hole in the moulded deck under the coachroof.
  half:.98,front:-1.46,aft:1.765
}
const {door,sill,lintel,half,front}=saloon
const sole=-.2,bulkhead=saloon.bulk-.004,inner=saloon.bulk-.07
// Daylight does not reach far below, so the colours are those of the shade.
const oak=0x7f6044,pale=0x9a7c5c,white=0xa39f96,fabric=0x55646c,shade=0x4d443a,steel=0xb6c5c9

export function saloonJoinery(deck:Parts,metal:Parts){
  // Sides and headlining in one sweep, port side last.
  const right:[number,number][]=[[half,sole],[half,.62],[half,.63],[half,1.3],[.9,1.47],[.8,1.575]]
  const profile=[...right,...[...right].reverse().map(([x,y]):[number,number]=>[-x,y])]
  // Lit through the hatches forward, so the headlining stops short of the
  // sliding one and lets the sky in.
  const along=(points:[number,number][],from:number,to:number,color:number)=>
    deck.loft([from,to].map(z=>points.map(([x,y]):Point=>[x,y,z])),color,undefined,true)
  along(profile.slice(0,2),front,inner,oak)
  along(profile.slice(2,6),front,inner,white)
  along(profile.slice(5,7),front,saloon.roof-.5,white)
  along(profile.slice(6,10),front,inner,white)
  along(profile.slice(10),front,inner,oak)
  // Daylight in the long side windows and in the ports of the topsides.
  for(const s of [-1,1]){
    deck.panel(s*(half-.052),1.385,-.4,.012,.115,1.7,.004,0xcfe0e6)
    deck.panel(s*(half-.006),.63,-.5,.01,.2,.9,.004,0xb9d0d8)
    // Settee: plinth, seat and back, each a cushion with a round edge.
    deck.panel(s*.7,sole,-.55,.56,.3,1.8,.03,oak)
    for(const z of [-1,-.1]){
      deck.panel(s*.685,sole+.3,z,.57,.13,.885,.055,fabric)
      deck.panel(s*.915,sole+.43,z,.12,.4,.88,.05,fabric)
    }
    // Lockers over the backrest, with a fiddle rail.
    deck.panel(s*.9,.98,-.5,.16,.27,1.85,.03,pale)
    deck.panel(s*.86,1.255,-.5,.22,.022,1.87,.01,oak)
  }
  // Main bulkhead with the door to the forward cabin.
  const wall:Point[][]=[sole,1.575].map(y=>[[half,y,front+.004],[-half,y,front+.004]])
  deck.loft(wall,pale,undefined,true)
  deck.panel(-.38,sole+.06,front+.016,.5,.024,1.5,.05,oak,'aft')
  metal.disc(-.19,.62,front+.04,.012,.09,steel)
  // Cabin sole and the table round the compression post.
  deck.box(0,sole-.012,.13,2*half,.024,3.22,0x6d4f36)
  for(let i=-3;i<=3;i++)deck.box(i*.12,sole+.001,.13,.005,.004,3.22,0x9c8a6c)
  metal.disc(0,sole,-1.1,.04,1.775,steel)
  deck.panel(0,.5,-.62,.5,.035,.85,.05,pale)
  deck.panel(0,sole,-.62,.12,.7,.4,.02,oak)
  // Aft of the settees, as on the builder's accommodation plan: the heads to
  // port behind their own bulkhead and door, the galley in an L to starboard
  // and the door of the aft cabin beside the steps.
  const fore=.4,mid=(sole+1.575)/2,tall=1.775,worktop=0x77797b
  deck.box(-.42,mid,(fore+inner)/2,.03,tall,inner-fore,pale)
  deck.box(-(.42+half)/2,mid,fore,half-.42,tall,.03,pale)
  deck.panel(-.405,sole+.82,1,1.5,.02,.5,.04,oak,'starboard')
  metal.rod([-.385,.62,.8],[-.355,.62,.8],.012,steel)
  // The sink stands across the boat, the cooker along the hull.
  for(const [x,z,w,d] of [[.66,.62,.64,.5],[.86,1.29,.24,.86]]){
    deck.panel(x,sole,z,w,.86,d,.03,pale)
    deck.panel(x,sole+.86,z,w+.03,.04,d+.03,.015,worktop)
  }
  metal.box(.6,sole+.902,.62,.3,.004,.3,steel)
  deck.box(.6,sole+.906,.62,.24,.004,.24,0x34373a)
  metal.rod([.8,sole+.9,.62],[.8,sole+1.08,.62],.01,steel)
  metal.rod([.8,sole+1.08,.62],[.7,sole+1.06,.62],.009,steel)
  deck.box(.86,sole+.906,1.3,.2,.012,.42,0x24272a)
  for(const z of [1.2,1.4])metal.disc(.86,sole+.912,z,.055,.008,0x3a3f43)
  deck.panel(.9,1,1.29,.16,.27,.86,.03,pale)
  deck.box(.56,sole+.8,inner-.012,.32,1.5,.02,pale)
  metal.rod([.44,.62,inner-.022],[.44,.62,inner-.05],.012,steel)
  // Companionway steps over the engine box. Round noses, a rail each side.
  deck.panel(0,sole,1.5,.62,.5,.4,.05,white)
  for(const [y,z] of [[.02,.99],[.27,1.17],[.52,1.33],[.77,1.48],[1,1.62]]){
    deck.panel(0,y,z,.56,.034,.2,.022,oak)
    deck.panel(0,y+.034,z-.055,.49,.004,.022,.002,0x3c3a36)
  }
  for(const s of [-1,1]){
    metal.rod([s*.3,sole,.92],[s*.3,1.02,1.67],.016,steel)
    // Lining between the bulkhead and the cabin side, seen past the jamb.
    const face:Point[]=s>0?[[half,0,inner],[door,0,inner]]:[[-door,0,inner],[-half,0,inner]]
    deck.loft([sole,1.575].map(y=>face.map(([x,,z]):Point=>[x,y,z])),shade,undefined,true)
    // Jamb: the thickness of the moulding, with its slide for the boards.
    const jamb:Point[]=s>0?[[door,0,inner],[door,0,bulkhead]]:[[-door,0,bulkhead],[-door,0,inner]]
    deck.loft([lintel,sill].map(y=>jamb.map(([x,,z]):Point=>[x,y,z])),white,undefined,true)
    // Stainless grab handle beside the way below.
    const x=s*.434
    metal.rod([x,1.36,bulkhead+.042],[x,1.57,bulkhead+.042],.011,steel)
    for(const y of [1.36,1.57])metal.rod([x,y,bulkhead+.002],[x,y,bulkhead+.042],.011,steel)
  }
  // Sill to step on, capped in teak.
  deck.panel(0,sill-.03,bulkhead-.031,2*door,.03,.1,.012,0xf2f0e9)
  deck.panel(0,sill,bulkhead-.026,2*door-.04,.014,.08,.008,0xab7248)
}
