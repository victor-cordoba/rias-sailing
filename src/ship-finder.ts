import {fleet} from './fleet.ts'
import type {Obstacle} from './navigation.ts'
import type {Ship} from './ship-waves.ts'
import {rad,type State} from './sim.ts'

// Every hull that is under way near the player, as the sea needs them. The
// turn is eased: waves already on the water take time to fall into line.
export function shipFinder(traffic:readonly Obstacle[]){
  const bends=new WeakMap<object,{time:number,bend:number}>()
  function sailing(key:object,s:State):Ship{
    const h=s.heading*rad,goal=Math.max(-.08,Math.min(.08,s.yaw*rad/Math.max(1.2,s.speed)))
    const was=bends.get(key),dt=was?s.time-was.time:-1
    const bend=was&&dt>=0&&dt<2?was.bend+(goal-was.bend)*(1-Math.exp(-dt/3)):goal
    bends.set(key,{time:s.time,bend})
    return {x:s.x,z:s.z,dx:Math.sin(h),dz:-Math.cos(h),speed:s.capsize||s.grounded?0:s.speed,length:fleet[s.boat].length,bend}
  }
  return (s:State,rivals?:readonly {s:State}[])=>{
    const list=[sailing(traffic,s)]
    if(rivals)for(const r of rivals)list.push(sailing(r,r.s))
    // Three discs share one hull.
    let last:object|undefined
    for(const o of traffic){
      if(!o.hull||o.hull===last||Math.abs(o.hull.x-s.x)+Math.abs(o.hull.z-s.z)>900)continue
      last=o.hull
      const {sections}=o.hull
      list.push({x:o.hull.x,z:o.hull.z,dx:o.hull.dx,dz:o.hull.dz,speed:Math.hypot(o.vx??0,o.vz??0),
        length:sections[sections.length-1][0]-sections[0][0],bend:0})
    }
    return list
  }
}
