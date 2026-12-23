// Ficción arcade. Esta carrera usa su propio espacio sin coordenadas de la ría.
export const gates=6,goal=4200,pierX=18,delivery=3,pickupRadius=13
// Freighter coordinates are shared with the scene. Distance runs along -Z.
export const freighterHull={x:-19,distance:6,halfBeam:11.6,halfLength:44}
export const cargoLamps=Array.from({length:7},(_,i)=>-29+10*i)
export const freeSide=freighterHull.x+freighterHull.halfBeam
const bow=freighterHull.distance+freighterHull.halfLength
const cargoLimit=(distance:number)=>freeSide-2*Math.max(0,distance-bow-7)
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n))
export function canal(d:number){
  // Widen at both ends. Keep enough navigable space around each bend.
  const t=clamp(Math.min((d-760)/420,(3970-d)/410),0,1)
  const x=22*Math.sin((d-990)*.004)+10*Math.sin((d-1300)*.007)
  return {x:x*t,half:80-54*t}
}
// Sample a full quay segment ahead and astern. Check both ends of the
// underlying curve, including the distance to the chase camera. A boat
// against a quay must never leave the eye inside a corner building.
export function safeX(x:number,distance:number,clearance:number){
  const a=canal(distance-8),b=canal(distance+8),middle=canal(distance)
  const left=Math.max(a.x-a.half,b.x-b.half,middle.x-middle.half)
  const right=Math.min(a.x+a.half,b.x+b.half,middle.x+middle.half)
  return clamp(x,Math.max(left,cargoLimit(distance))+clearance,right-clearance)
}
export function followX(x:number,distance:number,arm:number){
  return safeX(x,distance-arm,3.35)
}
export const gateX=(i:number)=>canal(i*600).x+12*Math.sin(i*2)
// Mussel rafts occupy the same rectangles in the race, scene and map.
// Both sides are passable, even in the larger launch at the tight bends.
export const rafts=[
  [-20,480],[31,550],[-17,1050],[17,1120],[15,1650],[7,1740],
  [-16,2260],[-9,2340],[22,2940],[0,3440],[-12,3540]
].map(([x,distance])=>({x,distance,halfWidth:6.5,halfLength:10}))
export const patrols=[1050,1630,2260,2800,3350,3910]
export const launchWindow=1
export const flight=.55,spyDuration=4.1
// A lost bale floats for a few seconds. Gaspar's return follows one clock
// for the race, the pictures and the captions. The sack counts on landing.
export const afloat=5.5,fetchDuration=4.6,fetchLand=3.2
export function patrolX(index:number,d:number){
  const edge=canal(d)
  return edge.x+(index%2?1:-1)*(edge.half-6)
}
// Patrol boats close from ahead, then remain in the wake. Their position
// is shared by the 3D model, the tactical display and the launch point.
export function cutter(index:number,d:number){
  const origin=patrols[index]-310
  const distance=origin+87+clamp((origin-d)*.19,-86,128)
  const x=patrolX(index,distance)
  return {distance,x,yaw:Math.PI+Math.atan2(patrolX(index,distance-2)-x,2)}
}
export const unit=(i:number)=>i%2?'Guardia Civil':'Aduanas'
export const district=(d:number)=>d<900?'Mar do Carallo':d<1950?'Rúa do Caldo':
  d<2900?'Canle da Sardiña':d<3750?'Peirao do Polbo':'Forno do Rechupe'

export type Cue='salida'|'fardo'|'llena'|'falla'|'batea'|'peirao'|'cargueiro'|'tiro'|'grazas'|'aborda'
type Phase='loading'|'select'|'countdown'|'run'|'finish'
export const race=(jet=false)=>({
  jet,phase:'select' as Phase,time:0,delay:3,distance:0,speed:0,x:0,steer:0,
  jump:0,landing:0,finish:0,gate:1,shock:0,spill:0,cargo:0,loaded:0,hits:0,loadTime:0,wait:0,
  hull:100,raft:-1,kick:0,rattle:0,team:0,shot:0,burst:0,splashX:0,splashD:0,
  launchX:0,launchD:0,aimD:0,aimX:0,hit:false,
  spy:-1,rescue:0,fetch:-1,overboard:0,lostX:0,lostD:0,start:0,patrol:0,lock:null as number|null,stun:0,flash:0,message:'',cue:'' as Cue|'',cues:0,bump:0
})
export type Run=ReturnType<typeof race>
export const delivered=(s:Run)=>s.time<=90&&s.hull>0&&s.distance>=goal&&Math.abs(s.x-pierX)<=11&&s.cargo>=delivery
export const points=(s:Run)=>delivered(s)?Math.max(0,Math.round(11000-s.time*100+s.cargo*1000+s.loaded*275-s.hits*350)):0
// `cue` is what the skipper has to say about it.
function signal(s:Run,message:string,cue:Cue|''=''){
  s.flash=.95
  s.message=message
  s.cue=cue
  s.cues++
}
// This is an arcade power-up. The same race tick drives the cinematic
// and the simulation. Do not lose race time or steer blindly during the cut.
export const helping=(s:Run)=>s.spy>=0&&s.rescue<spyDuration
export const fetching=(s:Run)=>s.fetch>=0&&s.fetch<fetchDuration
export const staged=(s:Run)=>helping(s)||fetching(s)
// Gaspar takes on one patrol and returns one bale in each race.
export const adrift=(s:Run)=>s.phase==='run'&&!staged(s)&&s.fetch<0&&s.overboard>0&&s.cargo<6
export function fetchBale(s:Run){
  if(!adrift(s))return false
  s.fetch=s.overboard=s.spill=s.rattle=s.shock=s.flash=0
  return true
}
function lose(s:Run){
  if(!s.cargo)return
  s.cargo--
  s.spill=.78
  s.overboard=afloat
  s.lostX=s.x
  s.lostD=s.distance-(s.jet?3:7)
}
// Keep an ordinary cutter in view until it has passed. The one already
// taken out by Gaspar must stay off both radar and scene after his shot.
export function onRadar(s:Run,index:number){
  if(index<0||index>=patrols.length)return false
  if(index===s.spy)return helping(s)
  return index>=s.patrol||index===s.patrol-1&&cutter(index,s.distance).distance>=s.distance-85
}
export function visibleCutter(s:Run,team:number){
  if(helping(s)&&s.spy%2===team)return s.spy
  if(s.lock!==null&&s.patrol%2===team)return s.patrol
  return patrols.findIndex((d,j)=>j%2===team&&d-s.distance<1120&&onRadar(s,j))
}
export const available=(s:Run)=>s.phase==='run'&&!fetching(s)&&s.spy<0&&
  s.patrol<patrols.length&&patrols[s.patrol]-s.distance<=835
export function callGaspar(s:Run){
  if(!available(s))return false
  s.spy=s.patrol++
  s.rescue=0
  s.lock=null
  s.shot=s.burst=s.rattle=0
  return true
}
export function jumpHeight(distance:number,speed:number){
  return Math.max(0,Math.sin(distance*Math.PI/270))**2*speed/152
}
// Warn before the timbers fill the screen. Prefer the wider route when
// the shortest turn would squeeze the launch against a quay.
export function raftWarning(s:Run){
  const reach=clamp(.88*s.speed,64,300),width=s.jet?1.85:3.53
  for(const r of rafts){
    const ahead=r.distance-r.halfLength-s.distance
    if(ahead>reach)break
    if(ahead<0||Math.abs(s.x-r.x)>r.halfWidth+width+1)continue
    const bank=canal(r.distance),side=s.x<r.x?-1:1
    const gap=bank.half-side*(r.x-bank.x)-r.halfWidth
    return gap<2*width+4?-side:side
  }
  return 0
}

// Sweep the hull through the part of this tick between the two end beams.
// A bow strike stops progress until the boat slides clear. Rubbing along
// the same raft cannot take a second sack, even when holding the helm.
function checkRafts(s:Run,x:number,d:number,clearance:number,dt:number){
  const span=s.distance-d,dx=s.x-x
  if(span<=0)return
  for(let i=0;i<rafts.length;i++){
    const r=rafts[i],length=r.halfLength+(s.jet?2.1:6.9)
    const near=r.distance-length,far=r.distance+length
    if(s.distance<near)break
    if(d>far)continue
    const width=r.halfWidth+clearance
    const a=x+dx*Math.max(0,(near-d)/span)
    const b=x+dx*Math.min(1,(far-d)/span)
    if(Math.min(a,b)>=r.x+width||Math.max(a,b)<=r.x-width)continue
    if(jumpHeight(s.distance,s.speed)>1.85)continue
    const side=x<r.x?-1:1
    const edge=r.x+side*width
    if(d<=near&&side*(x-edge)<0){
      s.distance=near
      s.x=r.x+side*Math.min(width,Math.abs(x-r.x)+dt*35)
    }else s.x=edge
    if(s.raft!==i){
      s.raft=i
      s.hull=Math.max(0,s.hull-12)
      s.speed*=.48;s.kick=side*18;s.rattle=.36;s.hits++
      lose(s)
      signal(s,'¡Batea! Golpe en el casco','batea')
    }
    break
  }
}

export function advance(s:Run,dt:number,helm:number,turbo:boolean){
  if(s.phase==='select')return
  if(s.phase==='loading'){
    s.loadTime=Math.min(9,s.loadTime+dt)
    s.cargo=Math.min(3,Math.max(0,Math.floor((s.loadTime-1.5)/2)))
    if(s.loadTime>=9)s.phase='countdown'
    return
  }
  if(s.phase==='finish'){
    s.finish+=dt
    s.burst=Math.max(0,s.burst-dt)
    s.rattle=Math.max(0,s.rattle-dt)
    return
  }
  if(s.phase==='countdown'){
    // Open the throttle on the last light for a flying start. Holding it
    // from the beginning floods the engines and gains nothing.
    if(!turbo)s.start=0
    else if(!s.start)s.start=s.delay<=launchWindow&&s.delay>.05?1:-1
    s.delay-=dt
    if(s.delay<=1e-8){
      s.delay=0;s.phase='run';s.speed=s.jet?43:39
      if(s.start>0){
        s.speed+=62
        signal(s,'¡Saída a tope!','salida')
      }
    }
    return
  }
  if(helping(s)){
    s.rescue=Math.min(spyDuration,s.rescue+dt)
    if(s.rescue>=spyDuration-1e-8){
      s.rescue=spyDuration
      signal(s,'¡Grazas, Gaspar!','grazas')
    }
    return
  }
  if(fetching(s)){
    const before=s.fetch
    s.fetch=Math.min(fetchDuration,before+dt)
    if(before<fetchLand&&s.fetch>=fetchLand)s.cargo++
    if(s.fetch>=fetchDuration-1e-8){
      s.fetch=fetchDuration
      signal(s,'¡Fardo a bordo!','aborda')
    }
    return
  }
  // Stop exactly on the deadline. A slow frame that straddles 90 s
  // cannot give the last few metres to a boat that arrived too late.
  dt=Math.min(dt,Math.max(0,90-s.time))
  s.time+=dt
  const before=s.speed,previousX=s.x,previousD=s.distance
  for(const id of ['shock','flash','spill','stun','bump','burst','rattle','overboard'] as const)s[id]=Math.max(0,s[id]-dt)
  const demand=turbo||s.time<2.3?(s.jet?405:420):(s.jet?83:91)
  const target=s.stun>0?26:demand*(.58+.0042*s.hull)
  const approach=clamp((goal-s.distance)*.65,6,420)
  s.speed+= (Math.min(target,approach)-s.speed)*(1-Math.exp(-dt*(approach<target?3.7:s.jet?1.4:1.05)))
  if(before<343&&s.speed>=343)s.shock=.6
  s.steer+=(clamp(helm,-1,1)-s.steer)*(1-Math.exp(-dt*9))
  const left=goal-s.distance
  s.x+=(s.steer*(left<60?26:s.jet?78:64)*(.68+.0032*s.hull)+s.kick)*dt
  s.kick*=Math.exp(-dt*4)
  s.distance=Math.min(goal,s.distance+s.speed*dt)
  const clearance=s.jet?1.85:3.53
  checkRafts(s,previousX,previousD,clearance,dt)
  const allowed=safeX(s.x,s.distance,clearance)
  if(s.x!==allowed){
    s.x=allowed
    if(!s.bump){
      s.speed*=.56;s.bump=.7
      const cargo=allowed===cargoLimit(s.distance)+clearance
      const quay=s.distance>=984&&s.distance<=3736
      signal(s,cargo?'¡O costado do cargueiro!':quay?'¡Coidado co peirao!':'Límite de la carrera',
        cargo?'cargueiro':quay?'peirao':'')
    }
  }
  if(s.gate<=gates&&s.distance>=s.gate*600){
    // Turbo covers seven metres per tick. Evaluate the scoring plane,
    // not the position after the bow has already passed the gate.
    const span=s.distance-previousD
    const t=span>0?clamp((s.gate*600-previousD)/span,0,1):1
    const crossing=previousX+(s.x-previousX)*t
    if(Math.abs(crossing-gateX(s.gate))<=pickupRadius){
      if(s.cargo<6){s.cargo++;signal(s,'+1 · Fariña da boa','fardo')}
      else signal(s,'¡Bodega llena!','llena')
      s.loaded++
    }else signal(s,'¡Pasó de largo el pedido!','falla')
    s.gate++
  }
  // An arcade volley has a fixed launch point and a visible impact.
  // The patrol cannot retarget it after firing. Jump height matters.
  const airborne=s.lock!==null
  const intercept=patrols[s.patrol]
  if(intercept!==undefined&&s.lock===null&&intercept-s.distance<310){
    s.team=s.patrol%2
    const boat=cutter(s.patrol,s.distance)
    s.launchD=boat.distance
    s.launchX=boat.x
    s.aimD=s.distance+s.speed*flight
    s.aimX=s.x
    s.lock=s.x
    s.shot=0
  }
  const lastJump=s.jump
  s.jump=jumpHeight(s.distance,s.speed)
  if(lastJump>.19&&s.jump<=.19)s.landing=.36
  else s.landing=Math.max(0,s.landing-dt)
  if(airborne&&s.lock!==null){
    s.shot+=dt
    if(s.shot+1e-8>=flight){
      const lateral=Math.abs(s.x-s.aimX)
      s.hit=lateral<(s.jet?3.4:4.6)&&Math.abs(s.distance-s.aimD)<9&&s.jump<1.85
      s.burst=.55;s.splashX=s.aimX;s.splashD=s.aimD
      if(s.hit){
        lose(s)
        s.stun=.66;s.speed*=.53;s.hits++;s.rattle=.43
        s.kick=s.launchX<s.x?27:-27
        s.hull=Math.max(0,s.hull-(s.team?22:18))
        signal(s,s.team?'Impacto en el motor':'Impacto en el casco','tiro')
      }
      s.patrol++;s.lock=null
    }
  }
  if(s.distance>=goal)s.speed=0
  if((s.distance===goal&&Math.abs(s.x-pierX)<=11)||s.time>=90||!s.hull){
    s.phase='finish'
    s.speed=s.steer=s.jump=s.shock=s.spill=s.landing=s.overboard=0
    s.lock=null
  }
}

// Keep the exact same acceleration, patrol fire and take-off height at
// 60 Hz and 120 Hz. Preserve fractional ticks, even for a slow display.
export function raceClock(){
  let fraction=0
  return (s:Run,dt:number,helm:number,turbo:boolean)=>{
    fraction+=Math.max(0,dt)*60
    const ticks=Math.floor(fraction+1e-8)
    fraction-=ticks
    for(let i=0;i<ticks;i++)advance(s,1/60,helm,turbo)
  }
}

// If a wall would trap the boat in the warning band, point towards the
// open half of the canal. Once clear, return to showing the next gate.
export function alertSide(s:Run){
  if(s.lock===null||Math.abs(s.x-s.aimX)>=(s.jet?3.4:4.6))return 0
  const left=safeX(-120,s.aimD,4),right=safeX(120,s.aimD,4)
  if(s.aimX-left<5.2)return 1
  if(right-s.aimX<5.2)return -1
  return Math.abs(s.x-s.aimX)>.5?Math.sign(s.x-s.aimX):s.aimX<(left+right)*.5?1:-1
}

// Five captain taps, two on the small compass, one on the captain.
export function sequence(){
  let keys='',last=0
  return (key:string,paused:boolean,now:number)=>{
    if(!paused||now-last>3500)keys=''
    last=now
    if(!paused)return false
    keys=(keys+key).slice(-8)
    if(keys!=='cccccbbc')return false
    keys=''
    return true
  }
}
