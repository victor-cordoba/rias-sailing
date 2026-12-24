import assert from 'node:assert/strict'
import test from 'node:test'
import {takeSea,rideOf} from '../src/seaway.ts'
import * as T from 'three/webgpu'
import {hullLap} from '../src/hull-lap.ts'
import {windSea} from '../src/wind-sea.ts'
import {groupAt} from '../src/sea-groups.ts'
import {shipHeight,wakeSize} from '../src/ship-waves.ts'

const sea=windSea(15)
function sail(boat,seconds,wind=14,each){
  const s={boat,time:60,x:0,z:0,speed:3,heel:12,heading:60},h=s.heading*Math.PI/180,key={}
  for(let i=0;i<seconds*60;i++){
    s.time+=1/60;s.x+=Math.sin(h)*s.speed/60;s.z-=Math.cos(h)*s.speed/60
    const ride=takeSea(key,s,(x,z)=>sea(x,z,s.time,wind/12))
    each?.(ride,s)
  }
  return {key,s}
}

test('Casco en la mar · se mueve con peso, sin salirse del agua ni volcar por una ola',()=>{
  for(const boat of ['j80','oceanis','ilca','cat16']){
    let pitch=0,gap=0,blows=0,seen
    sail(boat,60,14,(r,s)=>{
      assert.ok([r.y,r.pitch,r.roll,r.yaw].every(Number.isFinite))
      pitch=Math.max(pitch,Math.abs(r.pitch))
      gap=Math.max(gap,Math.abs(r.y-sea(s.x,s.z,s.time,14/12)))
      if(r.impacts[0]!==seen){seen=r.impacts[0];if(seen){blows++;assert.ok(seen.strength>0&&seen.strength<=1)}}
    })
    assert.ok(pitch>.02&&pitch<=.24,`${boat}: ${pitch}`)
    assert.ok(gap<.7,`${boat}: ${gap}`)
    assert.ok(blows>5&&blows<100,`${boat}: ${blows}`)
  }
})

test('Casco en la mar · los golpes no llevan compás',()=>{
  const times=[]
  let seen
  sail('j80',120,14,r=>{if(r.impacts[0]&&r.impacts[0]!==seen){seen=r.impacts[0];times.push(seen.time)}})
  const gaps=times.slice(1).map((t,i)=>t-times[i]),mean=gaps.reduce((a,b)=>a+b)/gaps.length
  const spread=Math.sqrt(gaps.reduce((a,b)=>a+(b-mean)**2,0)/gaps.length)
  assert.ok(spread>.2*mean,`${spread} de ${mean}`)
})

test('Casco en la mar · en pausa no se mueve y tras un salto empieza en calma',()=>{
  const {key,s}=sail('j80',9),before={...rideOf(key)}
  const again=takeSea(key,s,(x,z)=>sea(x,z,s.time,14/12))
  for(const k of ['y','pitch','roll','yaw'])assert.ok(Math.abs(again[k]-before[k])<1e-9,k)
  s.x+=900;s.time+=1/60
  const jumped=takeSea(key,s,(x,z)=>sea(x,z,s.time,14/12))
  assert.equal(jumped.impacts.length,0)
  assert.equal(jumped.yaw,0)
  s.time+=1/60
  assert.ok(Math.abs(takeSea(key,s,()=>1.3).y-1.3)<1e-9)
})

test('Mar por grupos · hay series grandes y ratos tranquilos',()=>{
  const sizes=[]
  for(let t=0;t<600;t+=2){
    const g=groupAt(120,-340,t)
    assert.ok(Object.values(g).every(Number.isFinite))
    sizes.push(g.wind)
  }
  assert.ok(Math.max(...sizes)>1.25*Math.min(...sizes))
})

test('Olas de la estela · en V, iguales por las dos bandas y solo detrás',()=>{
  const ship={x:10,z:-20,dx:0,dz:-1,speed:3.2,length:8,bend:0}
  let top=0,outside=0
  for(let b=3;b<30;b+=.5)for(let a=0;a<20;a+=.5){
    const port=shipHeight(ship,10-a,-20+b),starboard=shipHeight(ship,10+a,-20+b)
    assert.ok(Math.abs(port-starboard)<1e-6)
    top=Math.max(top,Math.abs(port))
    if(b>10&&a>.7*b)outside=Math.max(outside,Math.abs(port))
  }
  assert.ok(top>.02&&top<.3,String(top))
  assert.ok(outside<.35*top,`${outside} de ${top}`)
  for(let b=4;b<30;b++)assert.equal(shipHeight(ship,10,-20-b),0)
  assert.equal(shipHeight({...ship,speed:0},10,0),0)
  // Longer waves for a faster hull, higher ones for a bigger one.
  assert.ok(wakeSize({...ship,speed:4}).k<wakeSize(ship).k)
  assert.ok(wakeSize({speed:9,length:30}).height>wakeSize(ship).height)
})

test('Casco en la mar · pivota a los dos lados, sin perder el rumbo',()=>{
  let port=0,starboard=0
  sail('j80',90,14,r=>{port=Math.min(port,r.yaw);starboard=Math.max(starboard,r.yaw)})
  assert.ok(port<-.02&&starboard>.02,`${port} ${starboard}`)
  assert.ok(port>=-.11&&starboard<=.11)
})

test('Agua contra el casco · línea deforme que trepa al hundirse y vuelve a bajar',()=>{
  for(const boat of ['j80','oceanis','ilca','cat16']){
    const root=new T.Group(),lap=hullLap(root),pose=new T.Object3D(),sea=new T.MeshBasicMaterial()
    const s={boat,time:1,x:40,z:-70,speed:3,heel:0,heading:0,chop:1,capsize:false,grounded:false}
    const at=y=>{
      pose.position.set(40,y,-70)
      lap.draw(s,40,-70,()=>0,0,pose,sea,()=>.6)
      const p=root.getObjectByName('Agua contra el casco').geometry.attributes.position,n=boat==='cat16'?p.count:p.count/2
      const ys=[]
      for(let i=1;i<n;i+=6)ys.push(p.getY(i))
      assert.ok(ys.every(Number.isFinite))
      return ys
    }
    at(0)
    for(let i=0;i<30;i++){s.time+=1/60;at(0)}
    const calm=at(0)
    for(let i=0;i<20;i++){s.time+=1/60;at(-.012*i)}
    const sunk=at(-.228)
    assert.ok(Math.max(...calm)-Math.min(...calm)>.01,boat+': línea recta')
    assert.ok(Math.max(...sunk)>Math.max(...calm)+.03,boat+': no trepa')
    assert.ok(Math.max(...sunk)<.8,boat)
    for(let i=0;i<240;i++){s.time+=1/60;at(-.228)}
    assert.ok(Math.max(...at(-.228))<Math.max(...sunk),boat+': no baja')
    s.capsize=true;at(0)
    assert.equal(root.getObjectByName('Agua contra el casco').visible,false)
  }
})

test('Casco en la mar · la popa también salpica, menos veces cuanto más en calma',()=>{
  const count=wind=>{
    let n=0,seen
    sail('j80',60,wind,r=>{
      assert.ok(r.sterns.length<=3)
      if(r.sterns[0]&&r.sterns[0]!==seen){seen=r.sterns[0];n++;assert.ok(seen.strength>0&&seen.strength<=1)}
    })
    return n
  }
  const calm=count(3),fresh=count(16)
  assert.ok(fresh>8&&fresh<70,String(fresh))
  assert.ok(calm<fresh,`${calm} ${fresh}`)
})
