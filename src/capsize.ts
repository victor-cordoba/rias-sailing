import type {State,Input} from './sim.ts'

// An illustrative dinghy drill. Pressure is an apparent-wind proxy, not
// the class stability curve. A brief gust can be spilled before the roll.
export type Capsize={
  phase:'fall'|'swim'|'right'|'board'
  side:number,angle:number,progress:number,held:boolean,stroke:number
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

export function tumble(s:State){
  s.capsize={phase:'fall',side:Math.sign(s.risk),angle:s.heel,progress:0,held:false,stroke:0}
  s.speed=s.sway=s.yaw=s.leeway=s.aback=s.jibBack=s.pitchHit=s.rollHit=s.risk=0
}
export function rescuePress(s:State,down:boolean){
  const r=s.capsize
  if(!r||r.phase==='fall')return
  r.held=down
  if(down)r.stroke=.54
}
export function advanceRescue(s:State,dt:number){
  const r=s.capsize!
  const duration={fall:1.22,swim:4.15,right:2.75,board:1.68}[r.phase]
  if(r.phase==='fall'||r.held||r.stroke>0)r.progress=clamp(r.progress+dt/duration)
  r.stroke=Math.max(0,r.stroke-dt)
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
    return
  }
  r.phase=r.phase==='fall'?'swim':r.phase==='swim'?'right':'board'
  r.progress=r.stroke=0
  r.held=false
}

export function rescueCue(r:Capsize){
  const percent=Math.round(r.progress*100)
  switch(r.phase){
    case 'fall':return ['¡Vuelco!','Suelta la escota y localiza la orza','']
    case 'swim':return ['En el agua','Rodea la popa hasta la orza','Nadar · '+percent+' %']
    case 'right':return ['En la orza','Apoya tu peso y haz palanca','Adrizar · '+percent+' %']
    case 'board':return ['Barco adrizado','Súbete por la borda y caza poco a poco','Subir a bordo · '+percent+' %']
  }
}
