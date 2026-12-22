import * as T from 'three/webgpu'
import {promenadeOffset,promenadeRow} from './cangas.ts'
export {promenadeRow}

// PNOA 4-3. Metres from the common local origin. The outer edge on
// the north arm is at approximately (268, 155) in the 4 m derivative.
// Pier furniture and the division into berths are scenic.
export const northArm={x:-4630,z:-1957,angle:Math.PI-.226,length:141,width:10}
export const platform={u:-51,v:2,size:24}
export const approaches=[
  ...[0,1].map(i=>({x:-4694,z:-1716+36*i,angle:-Math.PI/2-(i?.098:.072),length:170-2*i,gap:6.3,top:2.98})),
  ...Array.from({length:6},(_,i)=>({x:-4673+30*i,z:-1821,angle:-.165,length:84-3*i,gap:6.2,top:3.48}))
]

export function rampFrame(pier:typeof approaches[number],level:number){
  const {x,z,angle,top}=pier,c=Math.cos(angle),s=Math.sin(angle)
  const d=1.65/Math.max(-s,c)
  const rise=.61+level-top,pitch=Math.atan2(rise,20)
  const length=Math.hypot(20,rise)
  return {x:x-s*d,z:z-c*d,top,angle,pitch,length}
}

// The landside hinge stays fixed. Only the far end rests on the
// floating pontoon. Rebuild the single instance buffer on a tide change.
export function rampSet(port:T.Group,box:T.BoxGeometry,material:T.Material){
  const spans=9,perPier=1+spans+2*(3+spans+1)
  const mesh=new T.InstancedMesh(box,material,approaches.length*perPier)
  mesh.name='Cangas · pasarelas articuladas'
  port.add(mesh)
  const pivot=new T.Object3D(),pose=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color()
  let previous=NaN,index=0
  function piece(colour:number,x:number,y:number,z:number,w:number,h:number,d:number){
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    mesh.setMatrixAt(index,matrix.multiplyMatrices(pivot.matrix,pose.matrix))
    if(Number.isNaN(previous))mesh.setColorAt(index,tint.setHex(colour))
    index++
  }
  function fit(level:number){
    if(previous===level)return
    index=0
    for(const pier of approaches){
      const {x,z,top,pitch,angle,length}=rampFrame(pier,level)
      pivot.position.set(x,top,z)
      pivot.rotation.set(pitch,angle,0,'YXZ')
      pivot.updateMatrix()
      piece(0x988773,0,-.06,-length*.5,2,.12,length)
      for(let i=0;i<spans;i++)piece(0x746858,0,.003,-length*(i+.5)/spans,1.92,.012,.085)
      for(const k of [-1,1]){
        piece(0x485963,k*.98,-.04,-length*.5,.107,.25,length)
        for(const h of [.54,1.012])piece(0xb9c5c5,k*.98,h,-length*.5,.074,.074,length)
        for(let i=0;i<=spans;i++)piece(0xc6cac5,k*.98,.5,-length*i/spans,.073,1,.083)
      }
    }
    mesh.instanceMatrix.needsUpdate=true
    mesh.computeBoundingSphere()
    previous=level
  }
  fit(0)
  return (x:number,z:number,mag:boolean,level:number)=>{
    mesh.visible=(x+4600)**2+(z+1790)**2<(mag?3400:1520)**2
    if(mesh.visible)fit(level)
  }
}

type Height=(x:number,z:number)=>number
export function plot(i:number,height:Height){
  const frontage=promenadeRow,z=promenadeOffset(i),c=Math.cos(frontage.angle),s=Math.sin(frontage.angle)
  const sample=(u:number,v:number)=>height(frontage.x+u*c+v*s,frontage.z-u*s+v*c)
  const h=sample(0,z)
  if(!(h>1&&h<32))return
  const floor=h-2,floors=3+(i*7%5),top=floor+3.17*floors
  let toe=Infinity
  for(const u of [-8,0,8])for(const dv of [-7.17,0,7.17])
    toe=Math.min(toe,sample(u,z+dv)-.45)
  return {z,floor,top,toe,floors}
}
