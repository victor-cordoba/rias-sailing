import * as T from 'three/webgpu'
import {cutter,helping,safeX,spyDuration,type Run} from './express.ts'
import {dolphin} from './dolphin.ts'
import {nightWater} from './express-sea.ts'

const unit=(n:number)=>Math.min(1,Math.max(0,n))
// Keep the chase camera and both cartoon fish inside the invented canal,
// even when the player is pressed against a quay or has passed the patrol.
export function cameo(s:Run){
  const target=cutter(s.spy,s.distance)
  const inbound=target.distance>=s.distance?1:-1
  const distance=s.distance+inbound*3
  const side=s.x>safeX(s.x+8,distance,3)-6?-1:1
  const x=safeX(s.x+4*side,distance,2)
  function path(t:number,lane:number,p:T.Vector3){
    const q=unit(t),d=distance+q*(target.distance-distance)
    const axis=Math.atan2(target.x-x,target.distance-distance)
    const spread=lane*(.84+Math.sin(q*Math.PI)*.88)
    const px=x+q*(target.x-x)+Math.cos(axis)*spread
    const depth=d-Math.sin(axis)*spread
    return p.set(safeX(px,depth,1.3),.52+.44*Math.sin(Math.PI*q),-depth)
  }
  return {path,side,distance,inbound,x,target}
}

export function rescueSequence(scene:T.Scene,spray:T.Texture){
  const group=new T.Group(),gaspar=dolphin(true,true)
  group.name='Gaspar · Operación sardiña'
  scene.add(group)
  group.add(gaspar.body)
  const orb=new T.SphereGeometry(.5,24,14)
  const blue=new T.MeshStandardMaterial({color:0x3ea8a3,metalness:.46,roughness:.32})
  const gold=new T.MeshStandardMaterial({color:0xe5a644,metalness:.33,roughness:.27})
  const white=new T.MeshBasicMaterial({color:0xb4e3f0,map:spray,transparent:true,
    opacity:.87,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const ink=new T.MeshBasicMaterial({color:0x0b233c})
  const make=(parent:T.Object3D,mat:T.Material,w:number,h:number,d:number)=>{
    const m=new T.Mesh(orb,mat)
    m.scale.set(w,h,d)
    parent.add(m)
    return m
  }
  const fish=[-1,1].map(lane=>{
    const f=new T.Group()
    group.add(f)
    make(f,blue,.52,.64,2.52)
    make(f,gold,.46,.56,.87).position.z=.882
    for(const k of [-1,1]){
      const fin=make(f,gold,.15,.77,.34)
      fin.rotation.x=k*.68
      fin.position.set(0,.194*k,-1.31)
      make(f,ink,.091,.126,.123).position.set(k*.189,.064,.85)
    }
    return {f,lane}
  })
  // One draw call for both bubble trails and the two columns of foam.
  const dots=new T.InstancedMesh(new T.PlaneGeometry(),white,352)
  dots.instanceMatrix.setUsage(T.DynamicDrawUsage)
  dots.frustumCulled=false
  group.add(dots)
  const dummy=new T.Object3D()
  function bubble(p:T.Vector3,r:number,rx=1,ry=1){
    if(r<=0||dots.count>=352)return
    dummy.position.copy(p)
    dummy.scale.set(r*rx,r*ry,1)
    dummy.rotation.set(0,dots.count*2.39996,.38*Math.sin(dots.count*31.9))
    dummy.updateMatrix()
    dots.setMatrixAt(dots.count++,dummy.matrix)
  }
  const spot=new T.PointLight(0xaaf9ff,0,26)
  group.add(spot)
  const p=new T.Vector3(),look=new T.Vector3()
  function draw(s:Run,cam:T.PerspectiveCamera){
    group.visible=helping(s)
    if(!group.visible)return
    const t=s.rescue,{path,x,distance,side,inbound,target}=cameo(s)
    const q=unit(t/1.19),height=2.54*4*q*(1-q)
    const at=distance+inbound*(q-.68)*4.4
    const head=gaspar.body
    head.position.set(x,nightWater(x,-at,s.time+s.loadTime)+height-.76,-at)
    head.rotation.set(.95-1.9*q,inbound>0?0:Math.PI,-side*.31*Math.sin(q*Math.PI),'YXZ')
    gaspar.flex(7*t,.8)
    head.visible=t<1.19
    dots.count=0
    for(const {f,lane} of fish){
      const u=(t-.78)/1.08
      f.visible=u>=0&&u<1
      if(f.visible){
        path(u,lane,f.position)
        f.lookAt(path(u+.002,lane,look))
      }
      for(let i=0;i<30;i++){
        const a=u-(1.25+i*.42)/Math.max(15,Math.hypot(target.distance-distance,target.x-x))
        if(a<=0||a>=1)continue
        path(a,lane,p)
        p.x+=.17*Math.sin(i*6.63)
        p.y=.15+.24*Math.sin(i*3.95+t*28)
        bubble(p,.98*(1-i/30),1.3,.85)
      }
      const hit=unit((u-1)*1.32)
      if(hit>0)for(let i=0;i<138;i++){
        const a=i*2.39996,mist=i<94
        const phase=unit(hit*1.31-.17*(1+Math.sin(a*8.2)))
        const rad=phase*(3.5+2.91*Math.sin(91*a))
        const rise=phase*(1-phase)*(16+11*Math.cos(a*7.3))
        p.set(target.x+lane*1.4+rad*Math.sin(a),.19+rise,-target.distance+rad*Math.cos(a))
        bubble(p,(1-phase)*(.75+.3*Math.sin(a*4.1)),mist?2.63:.23,mist?4.5:1.4)
      }
    }
    dots.instanceMatrix.needsUpdate=true
    // The two cuts are deterministic, including when the player pauses.
    const portrait=Math.max(0,1/cam.aspect-1)
    if(t<.84){
      const arm=3.38+portrait*2.58
      cam.position.set(safeX(x+side*arm*.72,at+inbound*arm*.88,1.65),2.85,-at-inbound*arm*.88)
      cam.lookAt(x,Math.max(.61,head.position.y),-at)
      spot.position.copy(cam.position)
      spot.intensity=58
    }else if(t<1.79){
      const u=(t-.78)/1.08
      path(u,0,p)
      path(u+.105,0,look)
      const angle=Math.atan2(look.x-p.x,p.z-look.z)
      const arm=4.16+portrait*4.46
      const z=p.z+arm*Math.cos(angle)
      cam.position.set(safeX(p.x-arm*Math.sin(angle),-z,2),2.43+portrait*1.41,z)
      cam.lookAt(p.x+.45*Math.sin(angle),.81,p.z-.45*Math.cos(angle))
      spot.position.set(p.x,2.8,p.z)
      spot.intensity=36
    }else{
      const d=target.distance-(9.7+portrait*6.2)*inbound
      cam.position.set(safeX(target.x+(target.x>safeX(target.x+14,d,3)-12?-10:10),d,4),5.3,-d)
      cam.lookAt(target.x,2.42,-target.distance)
      spot.position.set(target.x,7,-target.distance)
      spot.intensity=470*(1-unit((t-2)/(spyDuration-2)))
    }
    cam.fov=t<.84?47:59
    cam.updateProjectionMatrix()
  }
  return {draw,dispose(){
    gaspar.dispose()
    dots.geometry.dispose()
    dots.dispose()
    orb.dispose()
    for(const mat of [ink,white,gold,blue])mat.dispose()
    spot.dispose()
  }}
}
