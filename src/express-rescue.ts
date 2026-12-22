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

export function rescueSequence(scene:T.Scene){
  const group=new T.Group(),gaspar=dolphin(true,true)
  group.name='Gaspar · Operación sardiña'
  scene.add(group)
  group.add(gaspar.body)
  const orb=new T.SphereGeometry(.5,12,8)
  const blue=new T.MeshBasicMaterial({color:0x45ded3})
  const gold=new T.MeshBasicMaterial({color:0xffbe57})
  const white=new T.MeshBasicMaterial({color:0xdbffff})
  const ink=new T.MeshBasicMaterial({color:0x0b233c})
  const make=(parent:T.Object3D,mat:T.MeshBasicMaterial,w:number,h:number,d:number)=>{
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
  const dots=new T.InstancedMesh(orb,white,124)
  dots.frustumCulled=false
  group.add(dots)
  const dummy=new T.Object3D()
  function bubble(p:T.Vector3,r:number,rx=1,ry=1){
    if(r<=0||dots.count>=124)return
    dummy.position.copy(p)
    dummy.scale.set(r*rx,r*ry,r)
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
        bubble(p,.45*(1-i/30))
      }
      const hit=unit((u-1)*1.32)
      if(hit>0)for(let i=0;i<32;i++){
        const a=i*2.399,rad=hit*(2+i%5)
        p.set(target.x+lane*1.4+rad*Math.sin(a),.13+hit*(1-hit)*(16+5*(i%6)),-target.distance+rad*Math.cos(a))
        bubble(p,(1-hit)*(.52+.11*(i%7)),1,1.95)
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
      spot.intensity=68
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
    dots.dispose()
    orb.dispose()
    for(const mat of [ink,white,gold,blue])mat.dispose()
    spot.dispose()
  }}
}
