import {patin} from './cat-lines.ts'
import {contactStrip,waterline} from './sections.ts'
import {projectWake} from './wake-projection.ts'
import {shoulder} from './bow-wave.ts'
import {bowBurst} from './bow-burst.ts'
import {rideOf,type Ride} from './seaway.ts'
import {fleet,type BoatId} from './fleet.ts'
import {foamMaterial} from './sea-surface.ts'
import {foamSheet,foamTexture} from './spindrift.ts'
import * as T from 'three/webgpu'
import {rad,type State} from './sim.ts'

type Sample={x:number,z:number,dx:number,dz:number,time:number,power:number,turn:number,distance:number,hit:number,list:number}

// White water born at the stem when the bow drops into a wave. It stays in
// the sea and the hull leaves it behind: a patch runs aft along the side
// and then becomes one more lump of the trail. 1 is the steady foam.
export function lump(ride:Ride|undefined,born:number,width=.26){
  if(!ride)return 1
  let sum=0
  for(const hit of ride.impacts)sum+=hit.strength*Math.exp(-(((born-hit.time-.12)/width)**2))
  return .6+.2*Math.sin(born*2.9+1.7*Math.sin(born*1.13))+2.1*sum
}

// Keep the wake in world space during a turn. The ribbon samples the exact
// displaced triangles of the same near grid as the school buoy.
export function makeWake(scene:T.Scene|T.Group,waterGrid?:T.PlaneGeometry,rival=false,
  seal?:(material:T.MeshBasicNodeMaterial)=>void){
  // The second ribbon is allocated only on demand. Each hull keeps
  // its last wake behind it after it leaves the water.
  const first=makeRibbon(scene,waterGrid,rival,seal)
  let starboard:ReturnType<typeof makeRibbon>|undefined
  return (s:State,cx:number,cz:number,surface:(x:number,z:number)=>number|undefined,level=0,boat?:T.Object3D,key:object|undefined=boat)=>{
    const ride=key&&rideOf(key)
    const cat=s.boat==='cat16'
    first.draw(s,cx,cz,surface,level,boat,cat?-patin:0,ride)
    if(cat){
      starboard??=makeRibbon(scene,waterGrid,rival,seal)
      starboard.draw(s,cx,cz,surface,level,boat,patin,ride)
    }else starboard?.clear()
  }
}

function makeRibbon(scene:T.Scene|T.Group,waterGrid:T.PlaneGeometry|undefined,rival:boolean,
  seal?:(material:T.MeshBasicNodeMaterial)=>void){
  const trail:Sample[]=[],count=rival?28:56
  const cuts=rival?8:16,bow=(cuts+1)*4,points=bow+count*6
  const geometry=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(new Float32Array(points*3),3)
  const color=new T.Float32BufferAttribute(new Float32Array(points*4),4)
  const uv=new T.Float32BufferAttribute(new Float32Array(points*2),2)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',color)
  const faces:number[]=[]
  function strip(k:number,n:number){
    faces.push(k,k+1,k+n,k+1,k+n+1,k+n)
  }
  for(let i=0;i<cuts;i++)for(const j of [0,2])strip(i*4+j,4)
  const bowIndices=faces.length
  for(let i=0;i<count-1;i++)for(const j of [0,2,4])strip(bow+i*6+j,6)
  geometry.setIndex(faces)
  const projected=waterGrid&&projectWake(waterGrid,geometry)
  const map=foamTexture('wake')
  const settings={map,transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true} as const
  // Keep projection onto the sea triangles intact. Only the player's foam
  // needs the same raised deck and dinghy footwell mask as the water.
  const material=foamMaterial(settings,'wake')
  seal?.(material)
  const ribbon=new T.Mesh(projected?.geometry??foamSheet(geometry),material)
  ribbon.frustumCulled=false
  scene.add(ribbon)
  const spray=rival?undefined:shoulder(ribbon,map)
  const burst=bowBurst(ribbon,rival)
  const widths=new Float32Array((cuts+1)*2)
  function contact(q:number,side:number){
    const t=(.024+.54*q)*cuts/.77,i=Math.floor(t)
    const k=2*i+(side>0?1:0)
    return widths[k]+(t-i)*(widths[k+2]-widths[k])
  }
  let sections=contactStrip('j80',cuts)
  let hull:BoatId|undefined
  let last=-1,lastLevel=0
  // One sample moves with the transom. Freeze the rest every nine physics
  // ticks, including intermediate samples at accelerated voyage speed.
  const interval=9/60
  function emit(now:Sample){
    if(!trail.length){
      trail.push(now,{...now})
      return
    }
    const prev=trail[0],dt=now.time-prev.time
    if(dt<=0)return
    now.distance=prev.distance+Math.hypot(now.x-prev.x,now.z-prev.z)
    for(let t=trail[1].time+interval;t<=now.time+1e-8;t+=interval){
      const f=Math.min(1,(t-prev.time)/dt),g=1-f
      const tx=g*prev.dx+f*now.dx,tz=g*prev.dz+f*now.dz
      const d=Math.hypot(tx,tz)||1
      trail[0]={x:g*prev.x+f*now.x,z:g*prev.z+f*now.z,dx:tx/d,dz:tz/d,time:t,
        power:g*prev.power+f*now.power,turn:g*prev.turn+f*now.turn,distance:g*prev.distance+f*now.distance,hit:g*prev.hit+f*now.hit,
        list:g*prev.list+f*now.list}
      trail.unshift(now)
      if(trail.length>count)trail.pop()
    }
    trail[0]=now
  }
  function clear(){
    trail.length=0
    ribbon.visible=false
  }
  function draw(s:State,cx:number,cz:number,surface:(x:number,z:number)=>number|undefined,
    level:number,boat:T.Object3D|undefined,offset:number,ride?:Ride){
    if(s.capsize)return clear()
    ribbon.visible=true
    const dx=Math.sin(s.heading*rad),dz=-Math.cos(s.heading*rad)
    const angle=boat?.rotation.z??-s.heel*rad
    const lateral=offset*Math.cos(angle),rise=offset*Math.sin(angle)
    const ex=s.x-lateral*dz,ez=s.z+lateral*dx
    const profile=fleet[s.boat],stern=offset?1.56:2.15*(profile.length/8),beam=offset?.237:profile.beam/2.51
    const x=ex-stern*dx,z=ez-stern*dz
    if(hull!==s.boat){trail.length=0;hull=s.boat;sections=contactStrip(s.boat,cuts)}
    const dt=s.time-last
    if(dt<0||dt>8||(trail.length&&Math.hypot(x-trail[0].x,z-trail[0].z)>Math.max(8,dt*(offset?11:7))))trail.length=0
    if(last===s.time&&lastLevel===level&&trail.length)return
    lastLevel=level
    last=s.time
    const y=(boat?.position.y??level)+rise
    const wet=offset?T.MathUtils.smoothstep((surface(ex-cx,ez-cz)??level)-y,-.235,-.076):1
    const lean=boat?-Math.sin(boat.rotation.z):Math.sin(s.heel*rad)
    emit({x,z,dx,dz,time:s.time,power:wet*T.MathUtils.clamp(s.speed/3.3,0,1),turn:Math.tanh(s.yaw*.065),distance:0,
      hit:lump(ride,s.time-.72*profile.length/Math.max(1,s.speed),.34),list:offset?0:lean})
    const sideTile=Math.floor(trail[0].distance/4.76),centerTile=Math.floor(trail[0].distance/7.3)
    // A fixed-time emission can coincide with the live transom sample.
    const skip=Math.abs(trail[0].time-trail[1].time)<1e-8?1:0,size=trail.length-skip
    geometry.setDrawRange(0,bowIndices+(size-1)*18)
    // Sample the animated mesh at the shoulders. Transform each water
    // height to the heeled and pitching hull, then intersect its bilge.
    const pitch=Math.sin(boat?.rotation.x??0)
    const slope=Math.max(.42,Math.cos(boat?.rotation.x??0))
    const water=(u:number,v:number)=>surface(u-cx,v-cz)??level
    let breaking=0
    const speed=T.MathUtils.clamp(s.speed/3.6,0,1)
    for(let i=0;i<=cuts;i++){
      const t=i/cuts,section=sections[i],along=-section.z
      const packet=lump(ride,s.time-(.46*profile.length-along)/Math.max(1,s.speed),.2+.14*t)
      const strength=speed**1.35*Math.min(1,t*8)*(1-t*(.89-.5*T.MathUtils.clamp(packet-.8,0,1)))*packet
      for(let j=0;j<4;j++){
        const side=j<2?-1:1,flow=t*3.3-s.time*1.14+side*.24
        const k0=2*i+(j<2?0:1)
        if(j%2===0){
          const u=ex+along*dx-side*section.width*dz,v=ez+along*dz+side*section.width*dx
          const h=(water(u,v)-y-along*pitch)/slope
          widths[k0]=offset&&h<=section.bottom?0:waterline(section,h,side*lean)
          if(i===3)breaking+=T.MathUtils.smoothstep(h/beam,-.21,.22)
        }
        const width=widths[k0]
        const froth=.11+(.45+.7*Math.min(2.2,packet))*(.09+.32*speed)*Math.sin(Math.PI*t)*(.9+.16*Math.sin(flow*9))
        const breadth=side*(width+(j%2?froth*beam:-Math.min(.13*beam,.76*width)))
        const u=ex+along*dx-breadth*dz,v=ez+along*dz+breadth*dx,k=i*4+j
        pos.setXYZ(k,u,projected?0:water(u,v)+.022,v)
        uv.setXY(k,j%2,flow)
        color.setXYZW(k,.83,.95,.97,width===0?0:Math.max(0,Math.min(1,strength*(.9+.59*side*lean))))
      }
    }
    // Between two blows the sheet at the stem almost dies.
    const fresh=ride?ride.impacts.reduce((sum,hit)=>sum+hit.strength*Math.exp(-(s.time-hit.time)/.4),0):0
    if(ride)breaking=.75*T.MathUtils.smoothstep(ride.dip/profile.length*8,-.12,.3)+.9*Math.min(1,fresh)-.18
    burst(ride?.impacts??[],s.time,profile.length/8,offset,water,(aft,side)=>contact(Math.min(1,aft/(.54*profile.length)),side))
    spray?.(ex,ez,dx,dz,s.time,s.speed*wet,profile.length,lean,water,contact,wet*(.33+.66*breaking))
    for(let i=0;i<size;i++){
      const p=trail[i+skip],age=Math.max(0,s.time-p.time)
      const tail=Math.min(1,(size-i-1)/6)
      const fade=Math.max(0,1-age/8)**2*p.power*tail
      const birth=T.MathUtils.smoothstep(age,0,ride?.2:.38)
      // The blows of the bow thicken the trail. They no longer switch it
      // on and off: a hull at speed never stops churning the water.
      const loose=ride?Math.min(1.6,.55+.45*p.hit):1
      // The quarters only shed feathers of foam on the crest that opens
      // from the stern. They die in half the time of the churned track.
      const feather=Math.max(0,1-age/4.6)**2*p.power**1.5*tail
      for(let j=0;j<4;j++){
        const sign=j<2?-1:1
        const scallop=Math.sin(p.time*5+sign*.8)+.28*Math.cos(age*9)
        const width=.92*beam+age*(.32+.39*p.power)*(.72+.28*loose)+(j%2?1:-1)*((.24+.08*scallop)*beam*loose+age*.115)
        const u=p.x-sign*p.dz*width,v=p.z+sign*p.dx*width
        const index=bow+i*6+j
        pos.setXYZ(index,u,projected?0:water(u,v)+.028,v)
        uv.setXY(index,j%2,p.distance/4.76-sideTile+sign*.21+age*.023)
        // Rise from the quarter: the ribbon must not begin with a straight cut.
        color.setXYZW(index,.76,.91,.91,Math.min(1,birth*feather*loose*(.62+scallop*.17)*(j%2?.72:1)))
      }
      // Each packet keeps the turning rate at emission.
      const aft=profile.length*.21
      // A heeled hull drags its transom to leeward of the centreline.
      const drift=beam*(.08*Math.sin(p.time*4.1)+p.turn*.19*age+.45*p.list)
      // The water the hull has just left: as wide as the transom, white
      // while it boils and then a pale track that opens into lace.
      const boil=Math.exp(-age/(.55+.3*loose))*Math.min(1,.3+age*7)*p.power**1.3*tail
      const aeration=T.MathUtils.smoothstep(age,0,.29)*(.27+.06*Math.sin(p.time*3.8))*loose/(1+.2*age)
      for(let j=0;j<2;j++){
        const lateral=drift+(2*j-1)*((.8+.1*Math.sin(p.time*2.4+3.1*j))*beam+(.2+.05*Math.sin(p.time*2.4))*age)
        const u=p.x-aft*p.dx-lateral*p.dz,v=p.z-aft*p.dz+lateral*p.dx
        const k=bow+i*6+4+j
        pos.setXYZ(k,u,projected?0:water(u,v)+.021,v)
        uv.setXY(k,j,p.distance/7.3-centerTile-age*.017)
        color.setXYZW(k,.46+.48*boil,.8+.17*boil,.83+.14*boil,Math.min(1,fade*aeration+boil*(.62+.3*loose)))
      }
    }
    if(projected)projected.update(cx,cz)
    else uv.needsUpdate=pos.needsUpdate=color.needsUpdate=true
  }
  return {draw,clear}
}
