import test from 'node:test'
import assert from 'node:assert/strict'
import {asked,drive,fend,gears,launchWords,launched,planing,turning} from '../src/launch.ts'
import {boardAgain,pack,unpack} from '../src/saved.ts'
import {defaults,knot,start,step} from '../src/sim.ts'

const aboard=(gear=1,lever=1)=>({...start(),x:0,z:0,heading:0,speed:0,launch:{...launched(gear),lever}})
const run=(s,seconds,each=()=>{})=>{
  const c=defaults()
  for(let i=0;i<seconds*60;i++){step(s,c,1/60);each(s)}
  return s
}
const sea=()=>-20

test('la palanca llega al tope elegido y punto muerto la deja parada',()=>{
  for(const [gear,{knots}] of gears.entries()){
    const s=run(aboard(gear),30)
    assert.ok(Math.abs(s.speed/knot-knots)<knots*.01,knots+' nudos: '+s.speed/knot)
    s.launch.lever=0
    run(s,40)
    assert.ok(s.speed<.1)
  }
  assert.ok(asked({...launched(),lever:-1})===-8)
  assert.ok(run(aboard(1,-1),20).speed<-3)
})
test('no le hace falta viento y el reloj del mar sigue corriendo',()=>{
  const s=aboard(),c={...defaults(),wind:0}
  for(let i=0;i<600;i++)step(s,c,1/60)
  assert.ok(s.speed>30)
  assert.ok(Math.abs(s.time-start().time-10)<1e-6)
})
test('la rueda a estribor cae a estribor y la tumba hacia dentro',()=>{
  const s=run(aboard(),6)
  s.launch.wheel=1
  run(s,1)
  assert.ok(s.heading>5&&s.heading<90,String(s.heading))
  assert.ok(s.heel>5)
  s.launch.wheel=0
  const before=run(s,2).yaw
  assert.ok(Math.abs(before)<.5)
})
test('a más velocidad, giro más abierto, pero la ría se puede recorrer volando',()=>{
  assert.ok(turning(5)>turning(40))
  const v=400*knot,radius=v/(turning(v)*Math.PI/180)
  assert.ok(radius<700,String(radius))
})
test('solo planea cuando corre, y solo vuela cuando corre mucho',()=>{
  assert.equal(planing(2),0)
  assert.equal(planing(20),1)
  const top=gear=>{let high=0;run(aboard(gear),40,s=>high=Math.max(high,s.launch.air));return high}
  assert.equal(top(0),0)
  assert.ok(top(1)<.5)
  const flight=top(2)
  assert.ok(flight>3&&flight<12,String(flight))
})
test('volando toca el agua cada poco y nunca queda por debajo',()=>{
  let slaps=0,last=9,low=0
  run(aboard(2),60,s=>{const l=s.launch;if(l.slap<last)slaps++;last=l.slap;low=Math.min(low,l.air)})
  assert.equal(low,0)
  assert.ok(slaps>12&&slaps<60,String(slaps))
})
test('una orilla de frente la para, sin daños y fuera de tierra, a cualquier velocidad',()=>{
  const land=(x,z)=>z<-1500?5:-20
  for(const gear of [0,1,2]){
    const s=aboard(gear)
    let blows=0
    run(s,60,()=>{})
    Object.assign(s,{x:0,z:0,heading:0})
    for(let i=0;i<60*120;i++){
      const before={x:s.x,z:s.z,heading:s.heading}
      drive(s,s.launch,1/60)
      const blow=fend(s,s.launch,before,land,[])
      if(blow>.6)blows++
      assert.ok(s.z>-1500,'en tierra a '+s.z)
    }
    assert.ok(blows>=1)
    assert.equal(s.launch.lever,0)
    assert.equal(s.damage,0)
    assert.equal(launchWords({...s.launch,bump:1}).title,'¡Tierra!')
  }
})
test('de refilón resbala por la orilla y sigue navegando',()=>{
  const land=(x)=>x>60?5:-20,s=aboard(1)
  run(s,10)
  Object.assign(s,{x:0,z:0,heading:12})
  for(let i=0;i<60*6;i++){
    const before={x:s.x,z:s.z,heading:s.heading}
    drive(s,s.launch,1/60)
    fend(s,s.launch,before,land,[])
  }
  assert.ok(s.x<60)
  assert.ok(s.speed>8,String(s.speed))
  assert.equal(s.launch.lever,1)
})
test('al salir de un golpe de frente, marcha atrás y agua libre',()=>{
  const land=(x,z)=>z<-60?5:-20,s=aboard(1)
  const sail=(seconds)=>{for(let i=0;i<60*seconds;i++){const b={x:s.x,z:s.z,heading:s.heading};drive(s,s.launch,1/60);fend(s,s.launch,b,land,[])}}
  sail(12)
  const stuck=s.z
  s.launch.lever=-1
  sail(6)
  assert.ok(s.z>stuck+5)
})
test('se guarda con la partida y un dato extraño la descarta',()=>{
  const s=run(aboard(2),5),c=defaults()
  const text=JSON.stringify(pack(s,c,{place:0,tide:'0',light:'noon',assist:'manual',launch:s.launch.gear}))
  const back=boardAgain(unpack(text))
  assert.equal(back.launch.gear,2)
  assert.equal(back.launch.lever,0)
  assert.equal(boardAgain(unpack(JSON.stringify(pack(start(),c,{place:0,tide:'0',light:'noon',assist:'manual'})))).launch,undefined)
  for(const launch of [7,-1,'2x',null])assert.equal(unpack(text.replace('"launch":2','"launch":'+JSON.stringify(launch))),undefined)
})
