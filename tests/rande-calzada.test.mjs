import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {approach} from '../src/approach.ts'
import {buildRande} from '../src/rande.ts'
import {roadY,roadLength,roadTraffic} from '../src/rande-traffic.ts'
import {buildVehicles} from '../src/rande-vehiculos.ts'
import {trafficShadows} from '../src/rande-calzada-sombra.ts'
import {streetLamps} from '../src/rande-calzada-luces.ts'

const bridge=buildRande(new T.Scene(),[]).structure
bridge.updateMatrixWorld()
const road=bridge.getObjectByName('Rande · calzada y alumbrado')
const {uv,position,roadSkin,normal}=road.geometry.attributes
const close=(a,b,epsilon=.001)=>assert.ok(Math.abs(a-b)<epsilon,a+' frente a '+b)
const world=p=>bridge.localToWorld(p.clone())
const local=(x,z,y)=>{
  const p=approach(x,z)
  return new T.Vector3(p.x,roadY+y+p.rise,p.z)
}

function optics(){
  const heads=[],parapets=[]
  for(let i=0;i<position.count;i++){
    if(roadSkin.getW(i)!==1)continue
    const middle=new T.Vector3(),face=new T.Vector3()
    for(let j=0;j<4;j++){
      assert.equal(roadSkin.getW(i+j),1)
      middle.add(new T.Vector3().fromBufferAttribute(position,i+j))
      face.add(new T.Vector3().fromBufferAttribute(normal,i+j))
    }
    const lamp={middle:middle.divideScalar(4),face:face.normalize(),x:(uv.getX(i)+uv.getX(i+1))*.5}
    if(face.y<-.99)heads.push(lamp)
    else parapets.push(lamp)
    i+=3
  }
  return {heads,parapets}
}
const {heads,parapets}=optics()

test('Las 33 parejas coinciden con los halos y cambian de paso en los accesos',()=>{
  assert.equal(heads.length,66)
  const stations=[]
  streetLamps((x,z,y)=>{
    close(y,11.23)
    close(Math.abs(z),7.49)
    const p=local(x,z,y)
    assert.equal(heads.filter(h=>h.middle.distanceTo(p)<.002).length,1)
    if(z>0)stations.push(x)
  })
  assert.equal(stations.length,33)
  for(let i=1;i<stations.length;i++){
    const x=stations[i-1],y=stations[i]
    close(y-x,Math.max(Math.abs(x),Math.abs(y))<347?45:50)
  }
})

test('Las ópticas del pretil miran al firme a 0,90 m y se repiten cada 10 m',()=>{
  assert.equal(parapets.length,312)
  for(const side of [-1,1]){
    for(let x=-775;x<=775;x+=10){
      const p=local(x,side*14.89,.9)
      const lamp=parapets.find(l=>l.middle.distanceTo(p)<.01)
      assert.ok(lamp,'Falta óptica en '+x+' del lado '+side)
      assert.ok(lamp.face.y<-.25&&lamp.face.y>-.65)
      assert.ok(lamp.face.dot(local(x,side*18,0).sub(p).normalize())>.94)
    }
  }
})

test('La óptica baja se ve desde el ala y desaparece al pasar por debajo con ambas mareas',()=>{
  const fixed=bridge.children.filter(m=>m.instanceMatrix?.usage!==T.DynamicDrawUsage)
  let checked=0
  function hidden(eye,target){
    const a=world(eye),b=world(target)
    const ray=new T.Raycaster(a,b.clone().sub(a).normalize(),0,b.distanceTo(a)-.02)
    return ray.intersectObjects(fixed,true).length>0
  }
  for(const lamp of parapets){
    const {x,middle}=lamp
    if(![-665,-85,5,355,725].includes(Math.round(x)))continue
    checked++
    const side=local(x,1,0).distanceTo(middle)<local(x,-1,0).distanceTo(middle)?1:-1
    assert.equal(hidden(local(x+3,side*18,1.6),middle),false)
    for(const eye of [2.3,3.5])for(const z of [14.9,25,168,350]){
      assert.equal(hidden(local(x,z*side,0).setY(eye),middle),true)
    }
  }
  assert.equal(checked,10)
})

test('Las marcas siguen la pendiente y la curva con las UV en metros',()=>{
  const points=Array.from({length:position.count},(_,i)=>i).filter(i=>roadSkin.getW(i)<0)
  assert.equal(points.length,300)
  for(const i of points){
    const p=local(uv.getX(i),uv.getY(i),0)
    assert.ok(p.distanceTo(new T.Vector3().fromBufferAttribute(position,i))<.001)
    assert.ok(normal.getY(i)>.99)
  }
})

test('Una llamada conserva el acero y los manguitos sin luz y 72 tirantes blancos más 8 intensos',()=>{
  const rods=bridge.children.filter(m=>m.geometry?.type==='CylinderGeometry')
  assert.equal(rods.length,1)
  const [cables]=rods,col=new T.Color()
  assert.equal(cables.count,240)
  const wash=cables.geometry.attributes.randeWash
  for(let i=0;i<cables.count;i++){
    cables.getColorAt(i,col)
    assert.equal(col.getHex(),i<160?(i%2?0x4d5960:0x53606a):0xf4f4ee)
    close(wash.getX(i),i<160?0:i<232?.22:.9)
    close(wash.getY(i),roadY+(i<160?0:i<232?60:110))
  }
})

test('Cada eje conserva su sombra al cruzar una celda y no se reenvía en pausa',()=>{
  const shadows=trafficShadows(),group=new T.Group(),tick=buildVehicles(group,shadows.project)
  const matrix=new T.Matrix4(),p=new T.Vector3()
  const {width,height,data}=shadows.map.image
  assert.equal(data.byteLength,3072)
  assert.equal(height,6)
  let crossings=0
  for(let j=0;j<120;j++){
    const time=j*.79
    tick(time)
    const version=shadows.map.version
    tick(time)
    assert.equal(shadows.map.version,version)
    roadTraffic.forEach(({truck,z},i)=>{
      group.children[0].getMatrixAt(i*2,matrix)
      const m=matrix.elements
      const lane=(z>0?3:0)+[2.65,6.55,18].indexOf(Math.abs(z))
      const cells=new Set()
      for(const axle of truck?[-.37,-.237,.393]:[-.319,.319])for(const side of [-1,1]){
        p.set(axle,-.5,side*.469).applyMatrix4(matrix)
        const column=Math.floor((p.x/roadLength+.5)*width)
        if(column<0||column>=width)continue
        const start=4*(lane*width+column)
        cells.add(column)
        for(const [k,v] of [12,14,0,2].entries())assert.equal(data[start+k],m[v])
        const size=Math.hypot(data[start+2],data[start+3])
        const dx=p.x-data[start],dz=p.z-data[start+1]
        const localX=(dx*data[start+2]+dz*data[start+3])/(size*size)
        const localZ=Math.abs(dx*data[start+3]-dz*data[start+2])/size
        close(localX,axle,.005)
        close(localZ,(truck?2.5:1.8)*.469)
      }
      if(cells.size===2)crossings++
    })
  }
  assert.ok(crossings>200)
})
