import {catFrame,catSkin,patin} from './cat-lines.ts'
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
    if(id==='cat16'){
      const frame=catFrame(z)
      for(let i=0;i<48;i++){
        const f=(i+.5)/24-1
        const x=patin+f*frame.w,low=catSkin(frame,f)
        for(const side of [-1,1])columns.push({x:side*x,w:frame.w,low,deck:frame.edge})
      }
      continue
    }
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

type Hydro={rise:number[],arm:number[]}
const tables=new Map<BoatId,Hydro>()
function lookup(id:BoatId){
  const sample=strips(id)
  const upright=sample.reduce((sum,p)=>sum+p.w*Math.max(0,-p.low),0)
  const table:Hydro={rise:[0],arm:[0]}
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
    const rise=.5*(lower+upper)
    table.rise.push(rise)
    // With two slender hulls the centre of buoyancy moves very rapidly
    // towards the low one. Capture the first moment at the same waterline.
    if(id==='cat16'&&a<=fleet.cat16.maxHeel){
      let moment=0
      for(const {x,w,low,deck} of sample){
        const y=Math.max(low,Math.min(deck,(x*sin-rise)/cos))
        moment+=w*(y-low)*(x*cos+(y+low)*.5*sin)
      }
      table.arm.push(moment/upright)
    }
  }
  tables.set(id,table)
  return table
}
export function heelLift(id:BoatId,degrees:number){
  if(!degrees)return 0
  const t=Math.min(50,Math.abs(degrees)/2),i=Math.min(49,Math.floor(t))
  const table=(tables.get(id)??lookup(id)).rise
  return table[i]+(table[i+1]-table[i])*(t-i)
}

export function catRightingArm(degrees:number){
  const t=Math.min(fleet.cat16.maxHeel,Math.abs(degrees))*.5,i=Math.min(fleet.cat16.maxHeel*.5-1,Math.floor(t))
  const {arm}=tables.get('cat16')??lookup('cat16')
  return Math.sign(degrees)*(arm[i]+(arm[i+1]-arm[i])*(t-i))
}
