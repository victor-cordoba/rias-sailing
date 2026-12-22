import {station} from './lines-plan.ts'
import {dinghyFrame,cruiserFrame} from './sections.ts'
import {fleet,type BoatId} from './fleet.ts'

// Waterplane correction for the drawn hull. Integrate narrow vertical
// strips of the same canoe body, excluding appendages and the crew.
// Preserve its upright immersed volume as it rolls. World Y is up.
// This is an illustration of form stability, not a certified GZ curve.
function strips(id:BoatId){
  const columns=[]
  for(let j=0;j<20;j++){
    const z=((j+.5)/20-.5)*fleet[id].length
    const frame=id==='ilca'?dinghyFrame(z):id==='j80'?station(z):cruiserFrame(z)
    const w='w' in frame?frame.w:frame.beam
    const deck='edge' in frame?frame.edge:'sheer' in frame?frame.sheer:frame.deck
    const chine=id==='ilca'?deck-.078:id==='j80'?.06:.12
    const turn=id==='ilca'?.938:id==='j80'?.84+.055*z/4:.77+.157*(z+4.98)/9.96
    const bottom=frame.bottom
    for(let i=0;i<48;i++){
      const f=(i+.5)/24-1,r=Math.abs(f)/turn
      const low=r<1?chine-(chine-bottom)*Math.sqrt(1-r*r):
        chine+(deck-chine)*(Math.abs(f)-turn)/(1-turn)
      columns.push({x:f*w,w,low,deck})
    }
  }
  return columns
}

const tables=new Map<BoatId,number[]>()
function lookup(id:BoatId){
  const sample=strips(id)
  const upright=sample.reduce((sum,p)=>sum+p.w*Math.max(0,-p.low),0)
  const table=[0]
  for(let a=2;a<=100;a+=2){
    const sin=Math.sin(a*Math.PI/180),cos=Math.cos(a*Math.PI/180)
    let lower=-.2,upper=fleet[id].beam*.6
    for(let pass=0;pass<17;pass++){
      const rise=.5*(lower+upper)
      let volume=0
      for(const {x,w,low,deck} of sample){
        const y=Math.max(low,Math.min(deck,(x*sin-rise)/cos))
        volume+=w*(cos>=0?y-low:deck-y)
      }
      if(volume>upright)lower=rise
      else upper=rise
    }
    table.push(.5*(lower+upper))
  }
  tables.set(id,table)
  return table
}
export function heelLift(id:BoatId,degrees:number){
  if(!degrees)return 0
  const t=Math.min(50,Math.abs(degrees)/2),i=Math.min(49,Math.floor(t))
  const table=tables.get(id)??lookup(id)
  return table[i]+(table[i+1]-table[i])*(t-i)
}
