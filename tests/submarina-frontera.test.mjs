import assert from 'node:assert/strict'
import test from 'node:test'
import {PerspectiveCamera,Vector3} from 'three'
import {portDepths,portNear} from '../src/submarina-luz.ts'

const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' frente a '+b)
const glass=(camera,water)=>{
  camera.updateMatrixWorld()
  return portDepths(camera.matrixWorld.elements,camera.projectionMatrix.elements,camera.near,water)
}

test('Inmersión · un plano horizontal atraviesa la parte baja de la lente antes que la alta',()=>{
  const camera=new PerspectiveCamera(64,16/9,.025,58000)
  const half=camera.near*Math.tan(32*Math.PI/180)
  const flat=()=>.77
  for(const offset of [.15,.036,.02,.005,0,-.005,-.02,-.036,-.15]){
    camera.position.set(-14021,.77+offset,2371)
    const [tl,tr,bl,br]=glass(camera,flat)
    almost(tl,-offset-half)
    almost(bl,-offset+half)
    almost(tl,tr)
    almost(bl,br)
    if(Math.abs(offset)<half)assert.ok(tl<0&&bl>0)
    if(offset>half)assert.ok(bl<0)
    if(offset< -half)assert.ok(tl>0)
  }
})

test('Inmersión · el menisco sigue escora, pendiente, zoom y el recorte real de la cámara',()=>{
  let poses=0
  for(const aspect of [16/9,9/16,4/5,1,21/9]){
    for(const fov of [12,64,98,132]){
      const camera=new PerspectiveCamera(fov,aspect,.15,58000)
      camera.zoom=1.3
      camera.position.set(-14021,.61,2371)
      camera.lookAt(-14014,1.2,2368)
      camera.rotateZ(-.4)
      const wave=(x,z)=>.61+.25*(x+14021)-.16*(z-2371)
      for(const viewOffset of [false,true]){
        if(viewOffset)camera.setViewOffset(1920,1080,190,204,720,640)
        camera.updateProjectionMatrix()
        camera.near=portNear(.15,0,camera.projectionMatrix.elements)
        camera.updateProjectionMatrix()
        const corners=glass(camera,wave)
        for(const [i,[u,v]] of [[-1,1],[1,1],[-1,-1],[1,-1]].entries()){
          const p=new Vector3(u,v,-1).unproject(camera)
          almost(corners[i],wave(p.x,p.z)-p.y)
          assert.ok(p.distanceTo(camera.position)<.04801)
        }
        poses++
      }
    }
  }
  assert.equal(poses,40)
})

test('Inmersión · al salir el recorte vuelve al original sin descubrir el suelo de la escena',()=>{
  for(const [fov,aspect] of [[64,16/9],[26,4/5],[132,21/9],[98,9/16]]){
    const camera=new PerspectiveCamera(fov,aspect,.15,58000)
    camera.rotation.set(-.78,-.1,.65)
    const water=(x,z)=>.26*x+.14*z
    let recent=0
    for(let mm=-80;mm<=2000;mm++){
      camera.position.y=mm*.001
      const near=portNear(.15,camera.position.y,camera.projectionMatrix.elements)
      assert.ok(near>=recent&&near<=.15)
      if(recent)assert.ok(near-recent<=.001)
      recent=near
      camera.near=near
      camera.updateProjectionMatrix()
      const depths=glass(camera,water)
      if(mm>=100)assert.ok(Math.max(...depths)<0)
      if(mm<=-65)assert.ok(Math.min(...depths)>0)
    }
    almost(recent,.15)
  }
})
