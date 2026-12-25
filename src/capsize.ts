import type {State,Input} from './sim.ts'

// An illustrative dinghy drill. Pressure is an apparent-wind proxy, not
// the class stability curve. A brief gust can be spilled before the roll.
export type Capsize={
  phase:'fall'|'swim'|'right'|'board'
  side:number,angle:number,progress:number,held:boolean,stroke:number,
  /** Seconds since the crew hit the water, for the plunge and the splash. */
  wet:number
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>n*n*(3-2*n)
export function overpowered(s:State,c:Input,angle:number,knots:number,dt:number){
  const a=Math.abs(angle),side=-Math.sign(angle)
  const tight=clamp((.48*a-c.sheet-6)/16)*clamp((29-c.sheet)/14)
  const abeam=clamp((a-34)/23)*clamp((146-a)/32)
  const load=tight*abeam*clamp((knots-8)/8)*(.78+.22*clamp(s.board))
  const drive=load>.31&&c.wind>=10&&Math.abs(s.boom)<=c.sheet+8
  // Store the direction as well as time under load. A tack cannot
  // reuse the heeling impulse built up on the opposite side.
  if(drive&&side*s.risk>=0)s.risk=side*Math.min(1,Math.abs(s.risk)+dt*load*.44*(s.weight==='auto'?1:1.45-.45*s.hike))
  else s.risk=Math.sign(s.risk)*Math.max(0,Math.abs(s.risk)-dt*1.1)
  return s.risk
}

// The catamaran hangs near its balance point and warns first. It only goes
// over if the sheet stays harder in than it should with a hull in the air.
export function catRisk(s:State,c:Input,angle:number,dt:number){
  const tight=clamp((Math.abs(angle)*.48-c.sheet-2)/7)
  const high=clamp((Math.abs(s.heel)-15.5)/7)
  const load=c.wind>=14?tight*high:0,side=Math.sign(s.heel)
  if(load>.08&&side*s.risk>=0)s.risk=side*Math.min(1,Math.abs(s.risk)+dt*(.12+.4*load))
  else s.risk=Math.sign(s.risk)*Math.max(0,Math.abs(s.risk)-dt*.9)
  return s.risk
}

// The crew rides the high side down and only lets go once the hull is well
// over. Until then the figures aboard are the ones to draw.
export const letGo=.42
export const inWater=(s:Pick<State,'capsize'>)=>!!s.capsize&&(s.capsize.phase!=='fall'||s.capsize.progress>=letGo)
// Under for a moment on the way in, then up past the surface and settle.
export function plunge(wet:number){
  const under=.65
  return wet<under?-.3*Math.sin(Math.PI*wet/under)**.8:.07*Math.exp(-2.6*(wet-under))*Math.sin(6.5*(wet-under))
}
export function tumble(s:State){
  s.capsize={phase:'fall',side:Math.sign(s.risk),angle:s.heel,progress:0,held:false,stroke:0,wet:0}
  // The wire stays as it was: whoever hangs from it goes over hanging from it.
  s.speed=s.sway=s.yaw=s.leeway=s.aback=s.jibBack=s.pitchHit=s.rollHit=s.risk=s.rollRate=0
}
export function rescuePress(s:State,down:boolean){
  const r=s.capsize
  if(!r||r.phase==='fall')return
  r.held=down
  if(down)r.stroke=.54
}
export function advanceRescue(s:State,dt:number){
  const r=s.capsize!
  const heavy=s.boat==='cat16'
  const duration={fall:heavy?1.7:1.22,swim:heavy?4.9:4.15,right:heavy?4.4:2.75,board:heavy?2.1:1.68}[r.phase]
  if(r.phase==='fall'||r.held||r.stroke>0)r.progress=clamp(r.progress+dt/duration)
  r.stroke=Math.max(0,r.stroke-dt)
  if(r.phase!=='fall')r.wet=Math.min(9,r.wet+dt)
  const f=smooth(r.progress)
  if(r.phase==='fall'){
    s.heel=r.angle+(r.side*95-r.angle)*f
    s.boom*=Math.exp(-dt*4)
  }
  if(r.phase==='right'){
    // Extend the blade first. Let the mainsheet run as the sailor
    // leans out, then transfer the grip to the windward gunwale.
    s.board=Math.min(1,s.board+dt*2)
    s.heel=r.side*(95-87*f)
    s.boom=r.side*56*f
  }
  if(r.phase==='board')s.heel=r.side*(8*(1-f)-7*Math.sin(Math.PI*f))
  if(r.progress<1)return
  if(r.phase==='board'){
    s.capsize=undefined
    s.crewSide=s.rollRate=s.wire=0
    return
  }
  r.phase=r.phase==='fall'?'swim':r.phase==='swim'?'right':'board'
  r.progress=r.stroke=0
  r.held=false
}

export function rescueCue(r:Capsize,boat:State['boat']='ilca'){
  if(boat==='cat16'){
    const percent=Math.round(r.progress*100)
    switch(r.phase){
      case 'fall':return ['¡Vuelco!','Soltad las escotas y no os separéis del barco','']
      case 'swim':return ['En el agua','Rodead la popa hasta el patín hundido','Nadar · '+percent+' %']
      case 'right':return ['De pie en el patín','Colgaos los dos del cabo de adrizar','Adrizar · '+percent+' %']
      case 'board':return ['Barco adrizado','Subid por el travesaño de proa y cazad poco a poco','Subir a bordo · '+percent+' %']
    }
  }
  const percent=Math.round(r.progress*100)
  switch(r.phase){
    case 'fall':return ['¡Vuelco!','Suelta la escota y localiza la orza','']
    case 'swim':return ['En el agua','Rodea la popa hasta la orza','Nadar · '+percent+' %']
    case 'right':return ['En la orza','Apoya tu peso y haz palanca','Adrizar · '+percent+' %']
    case 'board':return ['Barco adrizado','Súbete por la borda y caza poco a poco','Subir a bordo · '+percent+' %']
  }
}
