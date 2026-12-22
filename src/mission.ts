import {fleet} from './fleet.ts'
import {rad,signed,start,type State,type Input} from './sim.ts'

type Point = Pick<State,'x'|'z'>
export const buoy = Object.freeze({
  x:100*Math.sin((start().heading+12)*rad),
  z:-100*Math.cos((start().heading+12)*rad)
})

export function approach(s:State){
  const dx=buoy.x-s.x,dz=buoy.z-s.z
  return {distance:Math.hypot(dx,dz),bearing:signed(Math.atan2(dx,-dz)/rad-s.heading)}
}

export function closest(a:Point,b:Point){
  const x=b.x-a.x,z=b.z-a.z
  const u=((buoy.x-a.x)*x+(buoy.z-a.z)*z)/(x*x+z*z||1)
  const t=Math.max(0,Math.min(1,u))
  return Math.hypot(a.x+t*x-buoy.x,a.z+t*z-buoy.z)
}

export function exercise(mode:'buoy'|'tack'){
  let previous=start(), wind=15, strength=12
  let side=0,entry=0,minimum=0,crossed=false,stableSince=-1
  const score={mode,best:100,done:false,hint:'Gana velocidad y lleva la caña a babor'}
  function update(s:State,c:Input){
    if(mode==='buoy'){
      score.best=Math.min(score.best,closest(previous,s))
      score.done=score.best<15
    }else if(!score.done){
      const angle=signed(c.from-s.heading)
      // Only arm on a settled reach. Ignore jitter near bow and stern.
      if(wind!==c.from || strength!==c.wind || Math.abs(angle)>160 || s.speed<.1){
        side=0
        crossed=false
      }
      wind=c.from
      strength=c.wind
      if(!side && Math.abs(angle)>45 && Math.abs(angle)<130 && s.speed>1
        && s.heel*angle<0 && s.boom*angle<0 && c.wind>0){
        side=Math.sign(angle)
        entry=s.speed
      }
      if(side && !crossed){
        entry=Math.max(entry,s.speed)
        if(side*angle < -2){
          crossed=true
          minimum=s.speed
        }
      }
      if(crossed){
        minimum=Math.min(minimum,s.speed)
        if(side*angle>2){
          side=0
          crossed=false
        }
      }
      const recovered=crossed && side*angle < -40 && side*s.boom>2 && side*s.heel>1
        && minimum<entry*.92 && s.speed>minimum+.25 && s.speed>entry*.7
      // Require a full second on the new tack with the helm near centre.
      if(recovered && Math.abs(s.yaw)<2 && Math.abs(c.tiller)<.15){
        if(stableSince<0)stableSince=s.time
        score.done=s.time-stableSince>=1
      }else{
        stableSince=-1
      }
      score.hint=crossed?'Centra al través y mantén el rumbo':
        'Gana velocidad · '+(fleet[s.boat].wheel?'Rueda a '+(angle>=0?'estribor':'babor'):'Caña a '+(angle>=0?'babor':'estribor'))
    }
    previous={...s}
  }
  return {score,update}
}
