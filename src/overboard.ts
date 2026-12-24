import {fleet} from './fleet.ts'
import {knot,rad,signed,wrap,type Input,type State} from './sim.ts'

// Persona al agua: alejarse de través, volver por sotavento y parar a su lado.
export type Overboard={x:number,z:number,lift:number}
const room={j80:{away:45,lee:17},oceanis:{away:60,lee:26}}
export const overboardStart=(from:number,boat:'j80'|'oceanis')=>
  ({boat,heading:wrap(from-90),speed:5*knot,boom:-33})

/** Person in the boat's axes: metres to starboard and ahead, and clear of the hull. */
export function overTheRail(s:State,p:Overboard){
  const h=s.heading*rad,dx=p.x-s.x,dz=p.z-s.z,{length,beam}=fleet[s.boat]
  const side=dx*Math.cos(h)+dz*Math.sin(h),ahead=dx*Math.sin(h)-dz*Math.cos(h)
  return {side,ahead,clear:Math.hypot(Math.max(0,Math.abs(side)-beam/2),Math.max(0,Math.abs(ahead)-length/2))}
}
/** Which way to push the helm so that the bow swings to that side. Going
 * astern the rudder works the other way round. */
export function turnWords(s:State,by:number){
  const right=by>0===s.speed>-.15
  return fleet[s.boat].wheel?'rueda a '+(right?'estribor':'babor'):'caña a '+(right?'babor':'estribor')
}
export type Rescue={seconds:number,passes:number,struck:boolean}
export function rescueWords(r:Rescue){
  const time=Math.floor(r.seconds/60)+' min '+String(Math.round(r.seconds%60)).padStart(2,'0')+' s'
  return (r.struck?'Pasaste por encima a demasiada velocidad. ':r.passes?'':'✓ A la primera. ')+'A bordo en '+time
}
export function overboardDrill(){
  const score={mode:'mob' as const,best:100,done:false,hint:'',task:'',step:1}
  let phase:'sail'|'out'|'back'|'stop'|'done'='sail',begun=-1,fell=0,passes=0,struck=false,least=Infinity
  let result:Rescue|undefined,tack=1
  function update(s:State,c:Input){
    if(phase==='done')return
    if(begun<0)begun=s.time
    if(phase==='sail'){
      score.hint='Navega de través'
      score.task='Atención: alguien va a caer al agua'
      if(s.time-begun<5)return
      const h=s.heading*rad,{length,beam}=fleet[s.boat],side=-(beam/2+.7),aft=length*.32
      s.overboard={x:s.x+side*Math.cos(h)-aft*Math.sin(h),z:s.z+side*Math.sin(h)+aft*Math.cos(h),lift:0}
      fell=s.time
      phase='out'
    }
    const p=s.overboard
    if(!p)return
    const {away,lee}=room[s.boat==='oceanis'?'oceanis':'j80']
    const angle=signed(c.from-s.heading)
    if(Math.abs(angle)>14&&Math.abs(angle)<166)tack=Math.sign(angle)
    const toward=c.from*rad,ux=Math.sin(toward),uz=-Math.cos(toward)
    if(!p.lift){
      p.x-=ux*c.wind*.006/60
      p.z-=uz*c.wind*.006/60
    }
    const rail=overTheRail(s,p),far=Math.hypot(p.x-s.x,p.z-s.z)
    const bearing=signed(Math.atan2(p.x-s.x,-(p.z-s.z))/rad-s.heading)
    const knots=Math.hypot(s.speed,s.sway)/knot
    // Positive when the boat lies downwind of the person.
    const below=(p.x-s.x)*ux+(p.z-s.z)*uz
    score.hint='¡Persona al agua! '+Math.round(far)+' m · '+Math.round(Math.abs(bearing))+'° '+(bearing<0?'Bab.':'Estr.')
    if(rail.clear<.5&&knots>3&&s.time-fell>8)struck=true
    if(phase==='out'){
      score.task=Math.abs(angle)<60?(knots<1.5?'Coge arrancada: ':'Mantente de través: ')+turnWords(s,-tack)
        :Math.abs(angle)>112?'Mantente de través: '+turnWords(s,tack)
        :'Aléjate de través hasta '+away+' m'
      if(far>away)phase='back'
      return
    }
    if(phase==='back'){
      // Down to a point well to leeward. From there the boat can stop.
      const gx=p.x-ux*lee-s.x,gz=p.z-uz*lee-s.z,off=signed(Math.atan2(gx,-gz)/rad-s.heading)
      score.task=Math.abs(off)<9?'Buen rumbo: pasa a sotavento de él'
        :Math.abs(off)>70&&Math.abs(angle)<50?'Sigue virando: '+turnWords(s,off)
        :'Vuelve por sotavento: '+turnWords(s,off)
      if(Math.hypot(gx,gz)<9||below>lee*.5&&far<lee+6){phase='stop';least=Infinity}
      return
    }
    least=Math.min(least,far)
    if(rail.clear<(p.lift?7:5)&&knots<(p.lift?2.6:2)){
      p.lift=Math.min(1,p.lift+1/60/5)
      score.task='Aguanta parado: lo estamos subiendo'
      if(p.lift>=1){
        phase='done'
        s.overboard=undefined
        result={seconds:s.time-fell,passes,struck}
        score.done=true
        score.hint='¡A bordo!'
        score.task=rescueWords(result)
      }
      return
    }
    p.lift=0
    // Way carried with the sheets eased, before the hull stops.
    const glide=Math.max(6,Math.abs(s.speed)*fleet[s.boat].coast*1.1)
    score.task=Math.abs(bearing)>12&&far>7?(Math.abs(bearing)>38?'Proa hacia él, a tope: ':'Proa hacia él: ')+turnWords(s,bearing)
      :knots>1.4&&far<glide+4?'Amolla la mayor del todo para parar'
      :knots<.8&&far>7?'Caza un poco para llegar':'Despacio hacia él'
    if(far>least+14||Math.abs(bearing)>95&&far>least+4&&rail.clear>5){
      passes++
      phase='out'
    }
  }
  return {score,update,get phase(){return phase},get result(){return result}}
}
