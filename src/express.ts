// Ficción arcade. Metros y segundos de esta carrera, sin posiciones geográficas.
export const gates=6,goal=4200
export const gateX=(i:number)=>40*Math.sin(i*2)
type Phase='select'|'countdown'|'run'|'finish'
export const race=(jet=false)=>({
  jet,phase:'select' as Phase,time:0,delay:3,distance:0,speed:0,x:0,steer:0,
  jump:0,lost:0,finish:0,gate:1,shock:0,spill:0
})
export type Run=ReturnType<typeof race>
export const points=(s:Run)=>Math.max(0,Math.round(10000-s.time*120+(s.gate-1-s.lost)*1250))
export function advance(s:Run,dt:number,helm:number,turbo:boolean){
  if(s.phase==='select')return
  if(s.phase==='finish'){s.finish+=dt;return}
  if(s.phase==='countdown'){
    s.delay-=dt
    if(s.delay<=0)s.phase='run'
    return
  }
  s.time+=dt
  const before=s.speed
  s.speed+=((turbo?(s.jet?405:420):(s.jet?83:91))-s.speed)*(1-Math.exp(-dt*(s.jet?1.4:1.05)))
  s.shock=before<343&&s.speed>=343?.6:Math.max(0,s.shock-dt)
  s.steer+=(Math.max(-1,Math.min(1,helm))-s.steer)*(1-Math.exp(-dt*9))
  s.x=Math.min(65,Math.max(-65,s.x+s.steer*(s.jet?78:64)*dt))
  s.distance=Math.min(goal,s.distance+s.speed*dt)
  s.spill=Math.max(0,s.spill-dt)
  if(s.gate<=gates&&s.distance>=s.gate*600){
    if(Math.abs(s.x-gateX(s.gate))>13){s.lost++;s.spill=.78}
    s.gate++
  }
  const wave=Math.max(0,Math.sin(s.distance*Math.PI/270))
  s.jump=wave**2*s.speed/152
  if(s.distance===goal){
    s.phase='finish'
    s.speed=s.steer=s.jump=s.shock=s.spill=0
  }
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
