import * as T from 'three/webgpu'
import {attribute,texture} from 'three/tsl'
import {cutter,fetching,fetchLand,helping,safeX,staged,type Run} from './express.ts'
import {dolphin} from './dolphin.ts'
import {nightWater} from './express-sea.ts'

const unit=(n:number)=>Math.min(1,Math.max(0,n))
const ease=T.MathUtils.smoothstep
const mix=T.MathUtils.lerp
const size=1.24,tip=new T.Vector3(0,-.02,-1.27).multiplyScalar(size)

// While Gaspar works the skipper closes the throttle. The race itself is
// frozen, only this copy for the pictures settles down in the swell.
export function aside(s:Run):Run{
  if(!staged(s))return s
  const t=helping(s)?s.rescue:s.fetch,k=ease(t,0,.45)
  return {...s,time:s.time+t,speed:mix(s.speed,3.2,k),steer:s.steer*(1-k),jump:s.jump*(1-k),
    landing:0,shock:0,rattle:0,burst:0,spill:0}
}

// A body in the air follows one parabola. The nose stays on its tangent.
export type Arc={from:number,to:number,apex:number,floor:number,ax:number,az:number,bx:number,bz:number}
export function flight(a:Arc,t:number){
  const q=(t-a.from)/(a.to-a.from),h=a.apex-a.floor
  const vx=a.bx-a.ax,vz=a.bz-a.az
  return {x:a.ax+vx*q,y:a.floor+4*h*q*(1-q),z:a.az+vz*q,
    pitch:Math.atan2(4*h*(1-2*q),Math.hypot(vx,vz)),yaw:Math.atan2(-vx,-vz)}
}
// Local -Z of the animal towards the patrol, inside the invented canal.
export function charge(s:Run){
  const target=cutter(s.spy,s.distance)
  const ahead=target.distance>=s.distance?1:-1
  const side=s.x>safeX(s.x+9,s.distance,3)-6?-1:1
  const near=target.x>safeX(target.x+16,target.distance,3)-13?-1:1
  const lane=safeX(s.x+(s.jet?3.1:5)*side,s.distance,1.3)
  return {target,ahead,side,near,lane}
}
// From one gunwale to the other, over the bales and astern of the skipper.
export function delivery(s:Run,slot:T.Vector3){
  const side=s.x>safeX(s.x+12,s.distance,3)-10?-1:1,reach=s.jet?4.6:6.2
  const arc={from:1.62,to:3.42,apex:s.jet?3.1:4.1,floor:-.75,
    ax:s.x+side*reach,az:slot.z+1.4,bx:s.x-side*reach,bz:slot.z-.5}
  return {side,reach,arc}
}
export const toss=2.18,cut=.06

const drops=900
export function rescueSequence(scene:T.Scene,spray:T.Texture){
  const group=new T.Group(),gaspar=dolphin(true)
  group.name='Gaspar'
  scene.add(group)
  group.add(gaspar.body)
  gaspar.body.scale.setScalar(size)
  // Every veil, jet and droplet of a shot shares one draw call.
  const quad=new T.PlaneGeometry(),fade=new T.InstancedBufferAttribute(new Float32Array(drops),1)
  fade.setUsage(T.DynamicDrawUsage)
  quad.setAttribute('fade',fade)
  const mist=new T.MeshBasicNodeMaterial({color:0xb9cfdb,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  mist.opacityNode=texture(spray).a.mul(attribute('fade','float'))
  const water=new T.InstancedMesh(quad,mist,drops)
  water.instanceMatrix.setUsage(T.DynamicDrawUsage)
  water.frustumCulled=false
  group.add(water)
  const pose=new T.Object3D(),p=new T.Vector3(),v=new T.Vector3(),eye=new T.Vector3()
  const lens=new T.Vector3(),sight=new T.Vector3(0,0,-1),v2=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  function puff(w:number,h:number,a:number,roll:number,flat=false){
    // A veil against the lens is a whole screen of blending on a phone, and
    // nothing to look at. Fade it out before it gets there.
    a*=ease(v2.copy(p).sub(lens).dot(sight),.55+.5*Math.max(w,h),1.6+Math.max(w,h))
    if(a<=.004||water.count>=drops)return
    pose.position.copy(p)
    pose.quaternion.copy(flat?afloat:eyeTurn).multiply(spin.setFromAxisAngle(front,roll))
    pose.scale.set(w,h,1)
    pose.updateMatrix()
    fade.setX(water.count,a)
    water.setMatrixAt(water.count++,pose.matrix)
  }
  const afloat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2),eyeTurn=new T.Quaternion(),spin=new T.Quaternion(),front=new T.Vector3(0,0,1)
  const rnd=(i:number,k:number)=>{const n=Math.sin(i*12.9898+k*78.233)*43758.5453;return n-Math.floor(n)}
  // A crown of torn sheets, a slower veil of mist and drops that keep the
  // forward speed of the body. All of it falls with the same gravity.
  function splash(x:number,z:number,age:number,power:number,dx=0,dz=0,count=110){
    if(age<=0||age>1.9)return
    for(let i=0;i<count;i++){
      const kind=i%5,a=i*2.39996,r=rnd(i,1),k=rnd(i,2)
      // Two fifths veil, one fifth ragged jets, two fifths loose drops.
      const out=power*(kind<2?.5+1.5*r:kind===2?.35+.8*r:.7+2.1*r)
      const lift=power*(kind<2?.7+2.4*k:kind===2?2.2+2.5*k:1.9+3.6*k)
      const late=age-.16*rnd(i,4)
      if(late<=0)continue
      const drag=kind<2?(1-Math.exp(-2.1*late))/1.5:late
      const y=lift*drag-4.9*late*late*(kind<2?.45:1)
      if(y<-.2)continue
      p.set(x+(Math.cos(a)*out+dx*.36)*drag,y+.05,z+(Math.sin(a)*out+dz*.36)*drag)
      const life=1-ease(late,.3,kind<2?1.35:1.6)
      v.set(Math.cos(a)*out,lift-9.8*late,Math.sin(a)*out)
      const roll=Math.atan2(-v.dot(right),v.dot(up))
      if(kind<2){
        const w=power*(.16+.62*late)*(.6+k)
        puff(w,w*1.2,.17*life,a+late)
      }else if(kind===2){
        const w=power*(.07+.13*late)*(.6+r)
        puff(w,w*(2.6+.28*v.length()),.42*life,roll)
      }else{
        const w=.024+.034*r*power*.5
        puff(w,w*(1.5+.3*v.length()),.8*life,roll)
      }
    }
  }
  // Foam left on the water by a body that breaks the surface.
  function churn(x:number,z:number,age:number,power:number){
    if(age<=0||age>2.6)return
    for(let i=0;i<20;i++){
      const a=i*2.39996,r=power*(.18+.62*Math.sqrt(age))*Math.sqrt(rnd(i,7))*1.5
      p.set(x+r*Math.cos(a),.12+.07*rnd(i,8),z+r*Math.sin(a))
      puff(power*(.6+.4*rnd(i,9)),power*(.45+.3*rnd(i,10)),.55*(1-age/2.6),a*3,true)
    }
  }
  const spot=new T.PointLight(0xa9c9e6,0,30)
  group.add(spot)
  const body=gaspar.body,tail=new T.Vector3()
  function place(a:ReturnType<typeof flight>,roll:number){
    body.position.set(a.x,a.y,a.z)
    body.rotation.set(a.pitch,a.yaw,roll,'YXZ')
    body.updateMatrix()
  }
  // Sheets run off the flukes and the belly for as long as he is airborne.
  function dripping(t:number,from:number,to:number,arc:Arc){
    for(let i=0;i<70;i++){
      const born=from+(to-from)*.62*rnd(i,11),age=t-born
      if(age<=0||age>.75)continue
      const a=flight(arc,born),q=rnd(i,12)
      tail.set((rnd(i,13)-.5)*.42,-.2,-.4+q*2.1)
        .applyEuler(turn.set(a.pitch,a.yaw,0,'YXZ'))
      const vx=(arc.bx-arc.ax)/(arc.to-arc.from)*.55,vz=(arc.bz-arc.az)/(arc.to-arc.from)*.55
      p.set(a.x+tail.x+vx*age,a.y+tail.y-4.9*age*age,a.z+tail.z+vz*age)
      if(p.y<0)continue
      const w=.04+.09*rnd(i,14)
      puff(w,w*(1.5+4*age),.8*(1-age/.75),0)
    }
  }
  const turn=new T.Euler()
  function look(cam:T.PerspectiveCamera,x:number,y:number,z:number,fov:number){
    cam.position.y=Math.max(cam.position.y,.42)
    cam.lookAt(x,y,z)
    cam.fov=fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    eyeTurn.copy(cam.quaternion)
    lens.copy(cam.position)
    sight.set(0,0,-1).applyQuaternion(eyeTurn)
    right.set(1,0,0).applyQuaternion(eyeTurn)
    up.set(0,1,0).applyQuaternion(eyeTurn)
  }

  function sos(s:Run,cam:T.PerspectiveCamera,tall:number){
    const t=s.rescue,clock=s.time+t+s.loadTime+s.wait,{target,ahead,side,near,lane}=charge(s)
    const z=-s.distance,tz=-target.distance
    if(t<1.38){
      // Alongside, against the moon path, with the boat for scale.
      const arc={from:.06,to:1.5,apex:2.05,floor:-.55,ax:lane,az:z+ahead*2.6,bx:lane+side*.6,bz:z-ahead*4.6}
      const a=flight(arc,t)
      place(a,-side*.35*Math.sin(Math.PI*unit(t/1.5)))
      gaspar.flex(6.5*t,.75)
      body.visible=true
      cam.position.set(safeX(lane+side*(1.9+tall*.4),s.distance,.8),.95+.25*t,z+ahead*(6.6+tall*3.4-t*.7))
      look(cam,mix(lane,s.x,.16),1.25,z-ahead*1.6,44+tall*5)
      splash(arc.ax,arc.az-ahead*.9,t-.05,1.25,0,-ahead*4,170)
      churn(arc.ax,arc.az-ahead*.9,t-.05,1.6)
      dripping(t,arc.from+.1,arc.to,arc)
      splash(arc.bx,arc.bz,t-1.2,1.1,0,-ahead*4,70)
      spot.position.set(cam.position.x+side*2.6,2.6,cam.position.z-ahead*2.4)
      spot.intensity=70
    }else if(t<2.42){
      // Only the notched fin and his pressure wave show on the attack run.
      const u=t-1.38,run=mix(46,15,u/1.04)*ahead
      const x=target.x+near*mix(2.6,1.2,u),d=tz+run
      const h=nightWater(x,d,clock)
      place({x,y:h-.2+.07*Math.sin(u*9),z:d,pitch:.02*Math.sin(9*u),yaw:ahead>0?0:Math.PI},.05*Math.sin(5*u))
      gaspar.flex(15*t,1)
      body.visible=true
      cam.position.set(safeX(x+near*1.1,-d-6*ahead,.7),1.05+tall*.5,d+ahead*(4.3+tall*2))
      look(cam,mix(x,target.x,.5),.95,d-ahead*7,41+tall*7)
      for(let i=0;i<150;i++){
        const back=(i+.7*rnd(i,3))/150*11,k=i%2?1:-1,q=rnd(i,5)
        const wide=(.16+back*.21)*k
        p.set(x+wide+.12*(q-.5),h+.1+.24*q*Math.exp(-back*.8)+.05*Math.sin(back*5-22*t),d+ahead*(back-.9))
        const w=.16+.05*back+.16*q
        puff(w*1.5,w*.62,.62*(1-back/11)*(.5+.5*q),0)
      }
      spot.position.set(x+near*1.6,2.4,d+ahead*2.6)
      spot.intensity=42
    }else{
      // He clears the foredeck. The sea he drags with him does the rest.
      const w=target.x,arc={from:2.45,to:3.72,apex:6.1,floor:-.8,
        ax:w+near*5.6,az:tz+1.2*ahead,bx:w-near*5.4,bz:tz-1.6*ahead}
      const a=flight(arc,t)
      place(a,near*.7*Math.sin(Math.PI*unit((t-2.45)/1.27)))
      gaspar.flex(6*t,.8)
      body.visible=t<3.8
      const arm=12.8+tall*7
      const d=target.distance-ahead*arm*.72
      cam.position.set(safeX(w+near*arm*.72,d,1.2),1.6+tall*.7+.3*(t-2.4),-d)
      look(cam,w-near*.5,3.05,tz,49+tall*4)
      splash(arc.ax,arc.az,t-2.44,2.2,-near*5,0,260)
      churn(arc.ax,arc.az,t-2.44,2.6)
      dripping(t,2.55,3.72,arc)
      splash(w-near*.6,tz,t-3.02,2.5,-near*3,0,300)
      splash(arc.bx,arc.bz,t-3.62,2.9,-near*4,0,260)
      spot.position.set(w+near*4,7.5,tz+ahead*4)
      spot.intensity=210
    }
  }

  function fetch(s:Run,cam:T.PerspectiveCamera,tall:number,bale:T.Object3D){
    const t=s.fetch,clock=s.time+t+s.loadTime+s.wait,slot=eye.copy(bale.position).clone()
    const {side,arc}=delivery(s,slot),deep=bale.scale.y
    // The cut hides the change from the lift to the free leap.
    const leaves=arc.from+cut
    const float={x:arc.ax+side*.7,z:arc.az+1.1}
    // Keep the packed orientation for the landing, wherever the hull lies.
    const level=bale.quaternion.clone()
    if(t<toss){
      const lift=ease(t,.62,1.62),swell=nightWater(float.x,float.z,clock)
      let a
      if(t<leaves){
        const came=ease(t,.12,.95),yaw=Math.atan2(side,1.1)
        const pitch=mix(.05,.72,lift)
        // Rise under the parcel until the beak touches its lower face.
        p.set(float.x-side*.9*lift*lift,swell+mix(-.2,.62,lift),float.z-.8*lift*lift)
        bale.position.copy(p)
        bale.position.y+=deep*.32
        turn.set(pitch,yaw,0,'YXZ')
        tail.copy(tip).applyEuler(turn)
        const gap=2.6*(1-came)
        a={x:p.x-tail.x+side*gap,y:p.y-tail.y-.16-.55*(1-came),z:p.z-tail.z+gap*.8,pitch,yaw}
        bale.rotation.set(.17*Math.sin(2.4*clock)*(1-lift)+pitch*.4*lift,yaw,.13*Math.sin(3.1*clock)*(1-lift),'YXZ')
        place(a,.06*Math.sin(4*t))
        gaspar.flex(9*t,.6+.4*lift)
        churn(float.x,float.z,.5+t*.4,1.1)
        // His breath hangs over the blowhole.
        const blow=t-.5
        if(blow>0&&blow<.95)for(let i=0;i<34;i++){
          const k=rnd(i,21),rise=(1-Math.exp(-4*blow))*(.35+.75*k)
          p.set(a.x+(rnd(i,22)-.5)*.6*rise,a.y+.42+rise*1.25,a.z+(rnd(i,23)-.5)*.6*rise)
          const w=.16+.55*blow*k
          puff(w,w*1.3,.36*(1-blow/.95),i)
        }
      }else{
        a=flight(arc,t)
        place(a,0)
        gaspar.flex(8*t,.8)
        carry(bale,t,arc)
      }
    }else{
      const a=flight(arc,t)
      if(t<3.55){
        place(a,-side*.5*ease(t,2.3,3.3))
        gaspar.flex(6*t,.8)
      }else{
        // Up again beside the boat to check that it holds.
        const up=ease(t,3.62,4.02),x=s.x-side*(s.jet?2.5:4.1),d=slot.z-(s.jet?.6:1.1)
        const pitch=1.02+.13*Math.sin(9*t)*up
        place({x,y:mix(-2.6,s.jet?.4:.95,up)+nightWater(x,d,clock),z:d,pitch,yaw:Math.atan2(side*.62,-1)},.08*Math.sin(7*t))
        gaspar.flex(5*t,.5)
        churn(x,d,t-3.7,.95)
        splash(x,d,t-3.72,.55,0,0,44)
      }
      if(t<fetchLand){
        carry(bale,toss,arc)
        const q=(t-toss)/(fetchLand-toss),span=fetchLand-toss,y=bale.position.y
        const rise=(slot.y-y+4.9*span*span)/span,time=q*span
        bale.position.set(mix(bale.position.x,slot.x,q),y+rise*time-4.9*time*time,mix(bale.position.z,slot.z,q))
        const wind=bale.quaternion.clone().slerp(level,ease(q,0,1))
        bale.quaternion.copy(wind)
        bale.rotateX((1-(1-q)**1.4)*Math.PI*2)
      }else{
        // It lands with its full weight, bounces once and stays put.
        const age=t-fetchLand,hop=age<.24?.13*Math.sin(Math.PI*age/.24):0
        const press=.17*Math.exp(-11*age)*Math.cos(21*age)
        bale.position.set(slot.x,slot.y+hop-deep*press*.5,slot.z)
        bale.scale.multiply(p.set(1+press*.5,1-press,1+press*.5))
      }
    }
    body.visible=true
    // Water pours from the parcel in the air and bursts out on the deck.
    if(t>.95&&t<fetchLand)for(let i=0;i<40;i++){
      const age=(t*1.7+rnd(i,31))%1*.5
      p.copy(bale.position)
      p.x+=(rnd(i,32)-.5)*bale.scale.x*.9+side*2*age*(t>arc.from?1:0)
      p.z+=(rnd(i,33)-.5)*bale.scale.z*.9
      p.y-=deep*.4+4.9*age*age
      if(p.y>0)puff(.045,.09+.4*age,.75*(1-2*age),0)
    }
    const wide=1+tall*.62
    if(t<leaves){
      const x=float.x+side*(2.1+tall*.7),z=float.z+(4.6+tall*2.1-t*.5)
      cam.position.set(safeX(x,-z,.6),.72+.3*t,z)
      look(cam,float.x+side*.2,.62,float.z,40+tall*5)
      spot.position.set(cam.position.x+1.4,2.9,cam.position.z-1)
      spot.intensity=17
    }else if(t<fetchLand+.12){
      const b=s.jet?.72:1
      cam.position.set(safeX(s.x+side*1.5*b,s.distance-12*b,1),4.7*Math.max(.72,b)+tall*1.5,slot.z+9.4*b*wide)
      look(cam,s.x+side*mix(1.3,-.5,ease(t,1.6,3.2)),2.35*b,slot.z-1.2,50+tall*4)
      spot.position.set(s.x+side*3,6,slot.z+6)
      spot.intensity=64
    }else if(t>3.6){
      // The last word is his: close by, with the recovered load behind.
      const x=s.x-side*(s.jet?2.5:4.1),z=slot.z-(s.jet?.6:1.1)
      cam.position.set(safeX(x-side*(1.15+tall*.25),-z-2.9,.6),1.72+tall*.3,z+2.75+tall*1.1)
      look(cam,x+side*(s.jet?.62:.75)*(1-tall*.62),s.jet?.86:1.3,z-.1,43+tall*4)
      spot.position.set(cam.position.x-side*1.1,2.7,cam.position.z-.2)
      spot.intensity=44
    }else{
      const b=s.jet?.62:1
      cam.position.set(safeX(s.x+side*3.6*b*wide,s.distance-7*b,1),4.7*Math.max(.72,b)+tall*1.4,slot.z+5*b*wide)
      look(cam,s.x-side*1.7*b,1.1*b+.1,slot.z-.6,46+tall*7)
      spot.position.set(s.x,5,slot.z+3)
      spot.intensity=44
    }
    splash(arc.ax,arc.az,t-arc.from+.02,1.7,-side*5,-1,220)
    churn(arc.ax,arc.az,t-arc.from+.02,2)
    dripping(t,arc.from+.08,arc.to,arc)
    splash(arc.bx,arc.bz,t-3.3,1.6,-side*5,0,190)
    churn(arc.bx,arc.bz,t-3.3,2)
    if(t>fetchLand){
      const age=t-fetchLand
      for(let i=0;i<42;i++){
        const a=i*2.39996,k=rnd(i,41),y=slot.y-deep*.3+(1+2.1*k)*age-4.9*age*age
        if(y<slot.y-deep*.55)continue
        p.set(slot.x+Math.cos(a)*(.62+(1.1+k)*age),y,slot.z+Math.sin(a)*(.45+(1.1+k)*age))
        puff(.05,.11,.9*(1-unit(age*1.5)),a)
      }
    }
  }
  // Balanced flat over the beak and the melon.
  function carry(bale:T.Object3D,t:number,arc:Arc){
    const a=flight(arc,t)
    turn.set(a.pitch,a.yaw,0,'YXZ')
    tail.copy(tip).applyEuler(turn)
    bale.position.set(a.x+tail.x,a.y+tail.y+bale.scale.y*.56,a.z+tail.z)
    bale.rotation.set(a.pitch*.42,a.yaw,0,'YXZ')
  }
  function draw(s:Run,cam:T.PerspectiveCamera,bale:T.Object3D){
    group.visible=staged(s)
    spot.intensity=0
    if(!group.visible)return
    water.count=0
    const tall=Math.max(0,1/cam.aspect-1)
    // He rises laughing, chin down, to see that the load holds.
    const hello=fetching(s)&&s.fetch>3.55,t=fetching(s)?s.fetch:s.rescue
    gaspar.music.visible=hello
    gaspar.gesture(hello?.89*ease(t,3.65,3.95)-.19*ease(t,4.05,4.4):0,hello?.82+.18*Math.sin(17*t):.34+.12*Math.sin(5*t))
    if(fetching(s)){
      bale.visible=true
      fetch(s,cam,tall,bale)
    }else sos(s,cam,tall)
    water.instanceMatrix.needsUpdate=fade.needsUpdate=true
  }
  // Eyes of the dolphin, for his balloon.
  const head=(out:T.Vector3)=>out.set(0,.35,-.7).applyEuler(body.rotation).multiplyScalar(size).add(body.position)
  return {draw,head,group,ready:gaspar.ready,dispose(){
    scene.remove(group)
    gaspar.dispose()
    quad.dispose()
    mist.dispose()
    water.dispose()
    spot.dispose()
  }}
}
