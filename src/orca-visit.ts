import {fleet} from './fleet.ts'
import {rad,type State} from './sim.ts'
import {orcaStay,type Visit} from './arroaces.ts'

// A game encounter with a bull, a cow and a calf, drawn after the
// Iberian orcas that push the rudders of sailing boats on this coast.
// Never a survey, a forecast or advice for a real meeting.
// The calm family swims abeam, rolls up to breathe and breaches. The rough
// one comes up the wake and shoves the rudder until it jams. Nobody is
// hurt, the hull takes no damage and the passage goes on.

/** Bull, cow and calf, as a share of the 6,2 m model. */
export const sizes=[1,.84,.56]
/** Seconds into a rough visit at which the rudder is shoved. */
export const shoves=[9,12.5,16,19.5,23]
/** The shove that jams the rudder. */
export const jams=2
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>clamp(v)**2*(3-2*clamp(v))
const fall=4.905
// Whose turn each shove is: bull, cow, bull…
const turn=(k:number)=>k%2
/** Which way each shove throws the stern: +1 turns the bow to starboard. */
export const thrust=(visit:Visit,k:number)=>visit.side*(k%2?-1:1)

// One breath: the back rolls through the surface in under three seconds.
function breath(t:number,period:number,first:number){
  const u=((t-first)%period+period)%period,span=2.8
  if(u>=span)return {lift:0,slope:0,blow:-1,up:-1}
  const q=u/span
  return {lift:Math.sin(Math.PI*q)**2,slope:Math.PI*Math.sin(2*Math.PI*q)/span,blow:u-.75,up:u-.55}
}

/** Where whale `i` is, in the frame of `leap`: metres ahead and to starboard. */
export function swim(s:State,visit:Visit,i:number){
  const t=s.time-visit.start,scale=sizes[i]
  const boat=fleet[s.boat],half=boat.length/2
  const deep=-2.5*scale-.2,top=-.4*scale
  let f=0,side=0,depth=deep,pitch=0,yaw=0,roll=0,blow=-1,up=-1,down=-1,power=.55*scale,hit=0
  const pace=Math.max(s.speed,1.2)+1.4
  if(visit.rough){
    // In line astern, backs awash and the tall fin of the bull cutting the
    // wake. They close in from well behind and take turns at the rudder.
    const air=breath(t,8.2+i,2.6+2.9*i)
    f=-(half+4.6+2.7*i)-26*smooth((6.5-t)/6.5)+.5*Math.sin(.43*t+i)
    side=visit.side*[-1.5,2.1,5.2][i]+.4*Math.cos(.37*t+2*i)
    const awash=-.86*scale
    depth=awash+(top-awash)*air.lift
    pitch=Math.atan2((top-awash)*air.slope,pace)
    blow=air.blow
    up=air.up
    for(let k=0;k<shoves.length;k++){
      if(turn(k)!==i)continue
      const tau=t-shoves[k]
      // The lunge: nose to the blade, a twist against it, then away.
      const reach=Math.exp(-((tau<0?tau/1.25:tau/.9)**2))
      if(reach<.002)continue
      const way=thrust(visit,k)
      const fx=-(half+3.1*scale-.55),sx=-way*.45,dx=-.92*scale
      f+=(fx-f)*reach
      side+=(sx-side)*reach
      depth+=(dx-depth)*reach
      pitch*=1-reach
      blow=reach>.3?-1:blow
      up=reach>.3?-1:up
      yaw+=way*.34*reach*Math.tanh(tau*2.2+.4)
      roll+=way*.72*reach*smooth(tau*1.4+.6)
      hit=Math.max(hit,tau>=0?Math.exp(-tau*3):0)
    }
    // Bored, they drop astern and sound.
    const leave=smooth((t-27.5)/6)
    f-=9*leave
    side+=visit.side*7*leave
    depth-=3.2*smooth((t-orcaStay+7)/5)+2.6*smooth((2-t)/2)
    yaw+=visit.side*.5*leave
  }else{
    // Abeam, an oar's length off, at the boat's own pace.
    const air=breath(t,6.9+.7*i,2.1+1.9*i)
    const arrive=smooth((4.5-t)/4.5),leave=smooth((t-orcaStay+6)/6)
    f=[-1.6,3.4,.8][i]+.7*Math.sin(.31*t+1.7*i)
    side=visit.side*(boat.beam/2+4.6+2.5*i+.5*Math.cos(.27*t+i)+13*arrive+11*leave)
    depth=deep+(top-deep)*air.lift
    pitch=Math.atan2((top-deep)*air.slope,pace)
    blow=air.blow
    up=air.up
    yaw=visit.side*(.3*leave-.25*arrive)
    roll=-visit.side*.1*Math.sin(.5*t+i)
    // The cow breaches clear of the water, then the calf copies her.
    const when=i===1?15.4:i===2?24.6:-1,apex=i===1?1.55:1.1
    if(when>0){
      const tau=t-when,y=apex-fall*tau*tau,flight=Math.sqrt(apex/fall)
      if(y>depth){
        depth=y
        pitch=Math.atan2(-9.81*tau,3.3)
        // She turns in the air and lands on her side, away from the boat.
        roll=visit.side*1.35*smooth((tau+flight*.6)/(flight*1.3))
        blow=-1
      }
      if(Math.abs(tau)<flight+2.4){
        up=tau+flight
        down=tau-flight
        power=(i===1?2.5:1.6)
        f+=1.6*Math.tanh(tau)
      }
    }
    depth-=2.6*smooth((2.5-t)/2.5)+3*smooth((t-orcaStay+4)/3)
  }
  const h=s.heading*rad,sn=Math.sin(h),cs=Math.cos(h)
  return {x:s.x+f*sn+side*cs,z:s.z-f*cs+side*sn,f,side,depth,pitch,yaw:-h-yaw,roll,scale,
    phase:t*(2.3+.5*i)+i*2,blow,up,down,power,hit}
}

/** One tick of the physics clock. Returns the shove that landed, or -1.
    The rudder takes the blows: the bow is thrown aside, way comes off and,
    on the third, the blade jams. No hull damage, ever. */
export function shove(s:State,visit:Visit|undefined){
  if(!visit?.rough||visit.kind!=='orcas')return -1
  const t=s.time-visit.start
  for(let k=0;k<shoves.length;k++){
    if(t<shoves[k]||t>=shoves[k]+1/60)continue
    const way=thrust(visit,k)
    s.yaw+=way*(k<jams?11:15)
    s.heel+=way*(s.boat==='oceanis'?2:3.5)
    s.speed*=.84
    if(k>=jams&&!s.fault)s.fault='rudder'
    return k
  }
  return -1
}
