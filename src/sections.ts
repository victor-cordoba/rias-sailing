import {catFrame} from './cat-lines.ts'
import {station,unraked} from './lines-plan.ts'
import {fleet,type BoatId} from './fleet.ts'

// A fine entry with a low chine widening into a broad, nearly upright stern.
export function cruiserFrame(z:number){
  const t=(z+4.98)/9.96
  const beam=1.785-(t<.625?1.758*(1-t/.625)**2.25:.241*((t-.625)/.375)**2)
  const deck=1.04+.217*(Math.max(0,-1.4-z)/3.58)**2
  const bottom=-.51+.55*(Math.abs(z+.6)/(z<-.6?4.38:5.58))**2.4
  return {beam,deck,bottom}
}

export function dinghyFrame(z:number){
  const end=2.115
  const t=(z+end)/(end*2),q=2*t-1
  const fore=Math.max(0,-q),aft=Math.max(0,q)
  const w=.685-(q<.08?.672*((.08-q)/1.08)**1.68:.245*((q-.08)/.92)**1.87)
  const edge=.175+.164*fore**2.15+.018*aft**2
  const bottom=-.116+.17*fore**3.1+.128*aft**2.4
  const crown=.032+.035*fore
  return {w,edge,bottom,crown}
}

// Exponent of the dinghy's bilge. The forward sections stay elliptical and
// the run aft flattens into a broad floor with a firm turn, as on the class.
export function dinghyBilge(z:number){
  const t=Math.min(1,Math.max(0,(z/2.115+.4)/1.1))
  return 2+.9*t*t*(3-2*t)
}

// Shared by the water cutout, the film on deck and the lip on the hull.
// Metres at the top of the moulding. Leave a narrow overlap at the gelcoat.
export function rail(id:BoatId,z:number){
  if(id==='cat16'){
    const {w,edge}=catFrame(z)
    return {w:.9*w,y:edge+.046,crown:0,well:0}
  }
  if(id==='ilca'){
    const {w,edge,crown}=dinghyFrame(z)
    return {w:.979*w,y:edge,crown,well:z>.17&&z<1.57?.56*w:0}
  }
  if(id==='oceanis'){
    const {beam,deck}=cruiserFrame(z)
    return {w:.981*beam,y:deck,crown:0,well:0}
  }
  const {beam,sheer}=station(z)
  return {w:.985*beam,y:sheer,crown:0,well:0}
}

// Metres from the centreline to the elliptical bilge at a given height.
// Keep this lookup outside the animation loop. The same stations loft the hull.
export function contactSection(boat:BoatId,z:number){
  if(boat==='cat16'){
    const {w,edge,bottom}=catFrame(z)
    return {z,bottom,width:.98*w,chine:.83*edge}
  }
  if(boat==='ilca'){
    const {w,edge,bottom}=dinghyFrame(z)
    // Ellipse that crosses the level waterline where the fuller bilge does.
    const n=dinghyBilge(z),d=Math.min(.999,(edge-.078)/(edge-.078-bottom))
    return {z,bottom,width:.938*w*(1-d**n)**(1/n)/Math.sqrt(1-d*d),chine:edge-.078}
  }
  if(boat==='oceanis'){
    const {beam,bottom}=cruiserFrame(z)
    return {z,bottom,width:beam*(.77+.157*(z+4.98)/9.96),chine:.12}
  }
  // The waterline of the sport boat starts aft of the stem head.
  const {beam,bottom}=station(unraked(z))
  return {z,bottom,width:beam*(.84+.055*z/4),chine:.06}
}

export function contactStrip(boat:BoatId,cuts:number){
  const length=fleet[boat].length
  return Array.from({length:cuts+1},(_,i)=>{
    const z=length*(.77*i/cuts-.485)
    return contactSection(boat,z)
  })
}

// In a heeled section the surface is a sloping chord in local
// coordinates. Solve the ellipse rather than testing at maximum beam,
// which would lift the entire windward wash clear on a dinghy.
export function waterline(p:ReturnType<typeof contactStrip>[number],height:number,lean=0){
  const cos=Math.sqrt(Math.max(.01,1-lean*lean))
  const rise=p.chine-p.bottom
  const a=p.width*lean/(cos*rise),d=(p.chine-height/cos)/rise
  if(d-a<=0)return Math.max(0,(p.width+height*lean)/cos)
  const discriminant=1+a*a-d*d
  if(discriminant<=0)return 0
  const w=p.width*(d*a+Math.sqrt(discriminant))/(1+a*a)
  if(w<=0)return 0
  return Math.max(0,(w+height*lean)/cos)
}
