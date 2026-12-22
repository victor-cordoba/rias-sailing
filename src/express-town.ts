import * as T from 'three/webgpu'
import {canal} from './express.ts'

// Fictional shore. Reuse each geometry for the entire neighbourhood.
export function town(scene:T.Scene){
  const cube=new T.BoxGeometry()
  const walls=new T.InstancedMesh(cube,new T.MeshLambertMaterial(),6500)
  const lights=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),9500)
  const pose=new T.Object3D(),paint=new T.Color()
  walls.count=lights.count=0
  function block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false,roll=0){
    const batch=lit?lights:walls,i=batch.count++
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.rotation.set(0,0,roll)
    pose.updateMatrix()
    batch.setMatrixAt(i,pose.matrix)
    batch.setColorAt(i,paint.setHex(c))
  }
  const stone=0x273248,iron=0x101832,gold=0xffd080
  const fronts=[0x795269,0x447182,0xa36b49,0x565690,0x477773]
  const neon=[0xff5041,0x3dfff3,0xffae31]
  for(let i=0;i<172;i++){
    const distance=992+i*16,z=-distance,{x,half}=canal(distance)
    for(const side of [-1,1]){
      const n=i+(side+1)*5
      if(n%6===3)continue
      const bank=x+side*half,face=bank+side*4
      const h=10+3*((n*7)%5),accent=neon[n%3]
      block(stone,bank+side*11,0,z,22,3,16)
      block(fronts[n%5],face+side*7,h/2+1,z,14,h,14.8)
      block(iron,face+side*7,h+1,z,15,.75,15.5)
      block(stone,face+side*10,h+2,z-4,1.6,3,1.5)
      for(let j=0;j<3;j++){
        const y=3.4+j*(h-3)/3
        block(iron,face,y-1.15,z,1.6,.22,13)
        for(let k=-1;k<=1;k++){
          const on=(n+j*3+k+1)%4!==0
          block(on?gold:iron,face,y,z+4*k,.21,1.55,2.15,on)
        }
        block(j===1?accent:gold,face+side*5,y,z+7.45,3,1.4,.25,true)
      }
      block(iron,face-side*1.4,6,z+6,3,4,.4)
      for(const k of [-1,1])
        block(accent,face-side*1.4,6+k*.62,z+6.24,1.95,.34,.14,true,k*side*.68)
      block(iron,bank+side*.6,4,z,.17,6,.17)
      block(gold,bank+side*.6,7,z,.65,.96,.65,true)
      block(accent,bank,1.2,z,.15,.18,14,true)
      for(let k=0;k<7;k++){
        const jitter=Math.sin(n*23+k*4.5)
        block(k%3?accent:gold,bank-side*(1+.79*k),.06+.1*jitter,
          z+2*jitter+k*.54,.49,.032,1.6-.16*k,true)
      }
    }
    if(i%10===4){
      block(iron,x,13,z,half*2+10,.07,.07)
      for(let k=-12;k<=12;k++)
        block(neon[(k+12)%3],x+half*k/12,12.53,z,.88,.88,.09,true,.785)
    }
  }
  scene.add(walls,lights)
  return ()=>{
    scene.remove(walls,lights)
    for(const batch of [walls,lights]){
      batch.dispose()
      batch.material.dispose()
    }
    cube.dispose()
  }
}
