import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three/webgpu'
import {buildFerry} from '../src/ferry.ts'
import {apparent,rad,start} from '../src/sim.ts'
import {trafficTrim} from '../src/traffic-rig.ts'

function close(a,b){assert.ok(Math.abs(a-b)<.00001,a+' ≠ '+b)}

test('El velero de tráfico recibe el viento aparente en su propio rumbo',()=>{
  for(const heading of [0,90,180,270,359])for(const relative of [-145,-90,-42,42,90,145]){
    const s={...start(),heading,speed:3.08}
    const wind={from:(heading+relative+360)%360,wind:14}
    const dx=Math.sin(heading*rad),dz=-Math.cos(heading*rad)
    const t=trafficTrim(dx,dz,s.speed*dx,s.speed*dz,wind)
    const aw=apparent(s,wind)
    assert.ok(t.angle*aw.angle<0&&t.draft*aw.angle<0&&t.roll*aw.angle>0)
    assert.ok(Math.abs(t.angle)<=43*rad)
  }
  const beam={from:90,wind:14}
  assert.ok(Math.abs(trafficTrim(0,-1,0,-3,beam).angle)<Math.abs(trafficTrim(0,-1,0,0,beam).angle))
  for(const [from,wind] of [[0,14],[180,14],[90,0]]){
    const t=trafficTrim(0,-1,0,-3,{from,wind})
    close(t.angle,0)
    close(t.roll,0)
  }
})

test('Mayor y foque cambian juntos de banda, sin soltar mástil, botavara ni estay',()=>{
  const scene=new Scene(),traffic=[]
  const move=buildFerry(scene,()=>0,traffic,()=>0,true)
  move(71,false,1,true)
  assert.equal(traffic.length,18)
  const slot=traffic[10],heading=Math.atan2(slot.vx,-slot.vz)/rad
  const boat=scene.getObjectByName('Velero rojo · tráfico simulado')
  const {geometry}=boat.getObjectByName('Mayor, foque y botavara')
  const p=geometry.attributes.position,rows=13,cols=9,jib=rows*cols,boom=2*jib
  for(const side of [-1,1]){
    const wind={from:heading+90*side,wind:14}
    const version=p.version
    move(71,false,1,true,wind)
    assert.equal(p.version,version)
    move(71,true,1,true,wind)
    assert.ok(p.version>version)
    assert.ok(p.array.every(Number.isFinite)&&geometry.attributes.normal.array.every(Number.isFinite))
    for(let i=0;i<rows;i++){
      const a=i*cols,b=a+jib
      close(p.getX(a),0)
      close(p.getZ(a),-.8)
      close(p.getX(b),0)
      close(p.getZ(b),-3.59+(p.getY(b)-1)*2.79/7.08)
      for(let j=1;j<cols;j++){
        assert.ok(p.getX(a+j)*side<0)
        assert.ok(p.getX(b+j)*side<0)
      }
    }
    const tip=(p.getX(boom+8)+p.getX(boom+12))/2
    close(tip*3.49/3.55,p.getX(cols-1))
    assert.ok(boat.rotation.z*side>0)
  }
})

test('La carta y los contactos acompañan la forma de los dos cascos, también sin render',()=>{
  const scene=new Scene(),traffic=[]
  const move=buildFerry(scene,()=>0,traffic,()=>0,true)
  move(0,true,1,true)
  for(const [mid,name] of [[10,'Velero rojo'],[13,'Velero azul']]){
    const discs=traffic.slice(mid-1,mid+2),h=discs[1].hull
    const boat=scene.getObjectByName(name+' · tráfico simulado')
    const hull=boat.children[0].geometry.attributes.position
    assert.ok(h&&discs.every(d=>d.hull===h))
    assert.equal(h.sections.length,7)
    for(const [i,[z,w,y]] of h.sections.entries()){
      close(hull.getX(7*i+1),w)
      close(hull.getY(7*i+1),y)
      close(hull.getZ(7*i+1),z)
    }
    close(discs[1].radius,Math.max(...h.sections.map(s=>s[1])))
    const before=h.x
    move(91,false)
    assert.notEqual(h.x,boat.position.x)
    close(h.x,discs[1].x)
    close(h.z,discs[1].z)
    close(Math.hypot(h.dx,h.dz),1)
    const along=d=>(d.x-h.x)*h.dx+(d.z-h.z)*h.dz
    close(along(discs[2])+discs[2].radius,3.7)
    close(along(discs[0])-discs[0].radius,-3.2)
    move(91,true)
    close(boat.position.x,h.x)
    close(boat.position.z,h.z)
    move(0,true,1,true)
    close(h.x,before)
  }
  assert.notEqual(traffic[10].hull,traffic[13].hull)
  move(0,true,1,false)
  assert.ok(traffic.slice(0,-3).every(d=>d.x===1e6&&(!d.hull||d.hull.x===1e6)))
})
