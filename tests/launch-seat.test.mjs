import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from 'three/webgpu'
import {launched,planing} from '../src/launch.ts'
import {launchSeat} from '../src/launch-seat.ts'
import {launchView} from '../src/launch-view.ts'
import {placeHull} from '../src/player-boat.ts'
import {defaults,knot,rad,start,step} from '../src/sim.ts'
import {waterGrid} from '../src/water-grid.ts'
import {windSea} from '../src/wind-sea.ts'
import {departureState,starts} from '../src/navigation.ts'

const motor=()=>({...start(),launch:launched()})
const pose=()=>({position:{y:0},rotation:{x:0,y:0,z:0}})
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b)

test('El asiento conserva la marea, la escora de giro y los golpes',()=>{
  for(const level of [0,.4,1.2])for(const side of [-1,1]){
    const seat=launchSeat(),s={...motor(),heel:side*21,rollHit:-side*.03,pitchHit:.07}
    const b=pose()
    b.position.y=level
    b.rotation.x=s.pitchHit
    b.rotation.z=s.rollHit-s.heel*rad
    b.rotation.y=-s.heading*rad
    const state=structuredClone(s),expected=structuredClone(b)
    seat(b,s,level,0,()=>level+level)
    assert.deepEqual(s,state)
    close(b.position.y,level)
    for(const key of ['x','y','z'])close(b.rotation[key],expected.rotation[key])
  }
})

test('Se amortigua en tiempo de simulación y no se arrastra entre embarques',()=>{
  function response(hz){
    const s=motor(),seat=launchSeat()
    seat(pose(),s,0,0,()=>0)
    const sample=()=>{
      const b=pose()
      seat(b,s,0,0,x=>.5+.1*x)
      return b
    }
    let boat
    for(let i=1;i<=hz/10;i++){
      s.time=i/hz
      boat=sample()
    }
    assert.deepEqual(boat,sample())
    const before=boat.position.y
    assert.ok(before>0&&before<.14)
    assert.ok(boat.rotation.x<0&&boat.rotation.z>0)
    s.launch=undefined
    seat(pose(),s,0,0,()=>assert.fail('El velero no necesita apoyo extra'))
    s.launch=launched()
    assert.ok(sample().position.y>before)
    return before
  }
  close(response(30),response(60))
})

test('A Voadora puede salir del agua, planear y saltar con la respuesta original',()=>{
  const s=motor(),seat=launchSeat()
  const apply=(speed,air)=>{
    const b=pose()
    s.launch.air=air
    s.time+=.1
    seat(b,s,0,planing(speed*knot),()=>air||speed>=24?assert.fail('Vuelo o planeo'): -3)
    return b
  }
  const low=apply(0,0)
  assert.ok(low.position.y<0&&low.position.y>-.42)
  assert.ok(low.rotation.x>0&&low.rotation.x<.16)
  const fast=apply(16,0)
  close(fast.position.y,low.position.y*.25)
  for(const speed of [24,70,400])assert.deepEqual(apply(speed,0),pose())
  assert.deepEqual(apply(0,1),pose())
})

// En el Náutico no entra mar de fondo. Muestreamos el mismo triángulo
// que se dibuja, calculando solo las cuatro esquinas de cada celda.
function localSurface(){
  const {pos,footprint,cell,surfaceY,stride}=waterGrid()
  return (x,z,cx,cz,sea)=>{
    const a=cell(x-cx,'x')+cell(z-cz,'z')*stride
    for(const i of [a,a+1,a+stride,a+stride+1]){
      pos.setY(i,sea(cx+pos.getX(i),cz+pos.getZ(i),footprint[i]))
    }
    return surfaceY(x-cx,z-cz)
  }
}

function sampleVigo(wind,heading,begin,end){
  const boat=new Group(),view=launchView(boat,new Group()),craft=boat.getObjectByName('A Voadora')
  const s=departureState('j80',starts[0]),c={...defaults(),wind},wave=windSea(c.from),height=localSurface()
  s.launch=launched()
  s.heading=heading
  s.chop=wind/12
  if(!begin)s.speed=0
  const surface=(x,z,size=0)=>wave(x,z,s.time,s.chop,size)
  const p=new Vector3()
  let min=Infinity,max=-Infinity,bonnet=Infinity,oldDry=0,oldFour=0,dry=0
  const former=new Matrix4()
  for(let i=0;i<=end;i++){
    if(i)step(s,c,1/60)
    placeHull(boat,s,0,wave)
    // A baja velocidad, con la misma carga y sin vuelo, esta matriz y
    // el trim de la lancha reproducen el asiento anterior del J/80.
    boat.updateMatrix()
    former.copy(boat.matrix)
    view(s,'gaspar',false,0,surface)
    if(i!==135&&i<begin)continue
    craft.updateWorldMatrix(true,false)
    former.multiply(craft.matrix)
    let count=0,out=false
    const cx=Math.round(s.x*2)*.5,cz=Math.round(s.z*2)*.5
    const over=(x,y,z,matrix=craft.matrixWorld)=>{
      p.set(x,y,z).applyMatrix4(matrix)
      return p.y-height(p.x,p.z,cx,cz,surface)
    }
    // Extremos de los ejes de planeadora.glb, tras el giro de runabout.
    for(const x of [-.853,-.284,.297,.866]){
      const y=over(x,-.248,4.494)
      if(i<begin)assert.ok(y<-.05&&y>-.35,'El fotograma de 0,6 nudos')
      else{
        if(over(x,-.248,4.494,former)>0)count++
        if(y>0)out=true
        min=Math.min(min,y)
        max=Math.max(max,y)
        bonnet=Math.min(bonnet,over(x,.78,4.26))
      }
    }
    if(count)oldDry++
    if(count===4)oldFour++
    if(out)dry++
  }
  if(process.env.MEDIR_CALADO==='1')console.log({wind,heading,oldDry,oldFour,dry,min,max,bonnet})
  return {min,max,bonnet}
}

test('Vigo, 015° y 12 kn. Los cuatro ejes quedan sumergidos sin tapar los motores',()=>{
  const {min,max,bonnet}=sampleVigo(12,285,260,3600)
  assert.ok(max<0,'Un eje llegó a '+max+' m')
  assert.ok(bonnet>.2,'El agua alcanzó la carcasa')
  assert.ok(max-min>.4,'La popa debe seguir respondiendo a las olas')
})

test('Una cresta de aleta puede descubrir una cola sin tapar las carcasas',()=>{
  const {max,bonnet}=sampleVigo(24,150,0,1800)
  assert.ok(max>.1,'Se ha fijado la popa al agua')
  assert.ok(bonnet>0,'La cresta alcanzó la carcasa')
})
