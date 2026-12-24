import type {batch} from './deck.ts'
import {cockpit} from './j80-cockpit.ts'

// The way below on the J/80. The well runs up to the bulkhead, the sill is a
// step high and the hatch slides forward. Behind it there is a real cabin,
// only as deep as can be seen from the cockpit. Distances in metres.
type Parts=ReturnType<typeof batch>
type Point=[number,number,number]
const {sill,door}=cockpit
const inside={half:.56,front:-.8,aft:.045,sole:.05}
const wall={half:.625,front:-1.535,aft:.095,foot:.655,head:.96}
const ivory=0xf4f3ee,dim=0x8b8f8a,dark=0x4c5250,teak=0xa0653e,inox=0xc1cdd1,cushion=0x2a4a63

// Rows of the same plan at several heights. A repeated corner stays sharp.
const rise=(plan:[number,number][],heights:number[]):Point[][]=>
  heights.map(y=>plan.map(([x,z]):Point=>[x,y,z]))

export function companionway(deck:Parts,metal:Parts){
  // Moulded trunk of the cabin, in one piece from jamb to jamb.
  const r=.092,plan:[number,number][]=[[door,wall.aft]]
  const corners=[[1,wall.aft],[1,wall.front],[-1,wall.front],[-1,wall.aft]] as const
  corners.forEach(([side,end],k)=>{
    const z=end+(end===wall.aft?-r:r)
    for(let i=0;i<=6;i++){
      const a=Math.PI/2*(1-k-i/6)
      plan.push([side*(wall.half-r)+r*Math.cos(a),z+r*Math.sin(a)])
    }
  })
  plan.push([-door,wall.aft])
  deck.loft(rise(plan,[wall.head,.69,wall.foot]),ivory,undefined,true)
  // Jambs and the lining behind them, darker as the light runs out.
  for(const s of [-1,1]){
    const face:[number,number][]=[[s*door,cockpit.front+.006],[s*door,inside.aft],[s*door,inside.aft],
      [s*inside.half,inside.aft]]
    const near:[number,number][]=[[s*inside.half,inside.aft],[s*inside.half,-.3]]
    const deep:[number,number][]=[[s*inside.half,-.3],[s*inside.half,inside.front]]
    if(s<0)for(const part of [face,near,deep])part.reverse()
    deck.loft(rise(face,[sill,wall.head]),dim,undefined,true)
    deck.loft(rise(deep,[inside.sole,wall.head]),dark,undefined,true)
    deck.loft(rise(near,[inside.sole,wall.head]),0x7b817c,undefined,true)
    // Berth with its cushion, under the side deck.
    deck.panel(s*.41,inside.sole,-.39,.3,.27,.8,.03,0x777c78)
    deck.panel(s*.41,inside.sole+.27,-.39,.29,.08,.79,.045,cushion)
    // Grooved teak slides for the washboard, which is stowed below.
    deck.panel(s*(door+.017),sill+.008,.114,.036,.955-sill,.036,.012,teak)
    deck.box(s*(door+.002),(sill+wall.head)/2,.114,.008,.4,.01,0x394345)
  }
  deck.loft(rise([[inside.half,inside.front],[-inside.half,inside.front]],[inside.sole,wall.head]),0x353b3b,undefined,true)
  deck.box(0,inside.sole-.01,-.39,2*inside.half,.02,.88,0x6d4f38)
  deck.box(0,.951,-.47,2*inside.half,.012,.68,0x474c4c)
  // The post that carries the mast down to the keel.
  metal.disc(0,inside.sole,-.65,.036,wall.head-inside.sole,0xaab4b8)
  // Sill, with a rubbed teak cap to step on.
  deck.box(0,sill-.013,.074,2*door+.002,.026,.075,ivory)
  deck.panel(0,sill,.077,2*door-.05,.012,.062,.012,teak)
  // Removable ladder: two teak treads on a stainless frame.
  for(const s of [-1,1])metal.rod([s*.15,inside.sole,-.235],[s*.15,sill+.005,.035],.011,inox)
  deck.panel(0,.2,-.165,.32,.024,.115,.014,teak)
  deck.panel(0,.36,-.075,.32,.024,.115,.014,teak)
}
