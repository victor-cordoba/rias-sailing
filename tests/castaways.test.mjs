import test from 'node:test'
import assert from 'node:assert/strict'
import {drifted,stroke,beat,friends} from '../src/castaways.ts'
import {tender,tubeLine,onTube} from '../src/tender.ts'

test('la auxiliar mide lo que una de dos plazas',()=>{
  const p=tubeLine.flatMap(s=>[0,90,180,270].map(a=>onTube(s,a)))
  const span=k=>Math.max(...p.map(q=>q[k]))-Math.min(...p.map(q=>q[k]))
  assert.ok(Math.abs(span(2)-tender.length)<.03,'eslora '+span(2))
  assert.ok(Math.abs(span(0)-tender.beam)<.02,'manga '+span(0))
  // Simétrica, y el flotador no se retuerce de una sección a la siguiente.
  for(const [i,s] of tubeLine.entries()){
    const m=tubeLine[tubeLine.length-1-i]
    assert.ok(Math.abs(s.c[0]+m.c[0])<1e-9&&Math.abs(s.c[2]-m.c[2])<1e-9)
    if(i)assert.ok(s.up[1]>.9&&s.u>tubeLine[i-1].u)
  }
})

test('reman, giran sobre sí mismas y apenas avanzan',()=>{
  const spot={x:100,z:-50,heading:40,start:10}
  const a=drifted(spot,10),b=drifted(spot,70)
  assert.ok(Math.hypot(a.x-100,a.z+50)<.5)
  assert.ok(Math.abs(b.heading-a.heading)>360,'da más de una vuelta por minuto')
  assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<20,'se la lleva la corriente, despacio')
  // Sin saltos de un fotograma al siguiente.
  for(let t=10;t<40;t+=1/30){
    const p=drifted(spot,t),q=drifted(spot,t+1/30)
    assert.ok(Math.abs(q.heading-p.heading)<1.2&&Math.hypot(q.x-p.x,q.z-p.z)<.03)
  }
})

test('los remos entran y salen del agua sin saltos, y a destiempo',()=>{
  let together=0,missed=0
  for(const i of [0,1])for(let t=0;t<6*beat;t+=1/60){
    const a=stroke(t,i),b=stroke(t+1/60,i)
    assert.ok(Math.abs(Math.hypot(...a.d)-1)<1e-9)
    assert.ok(Math.hypot(a.d[0]-b.d[0],a.d[1]-b.d[1],a.d[2]-b.d[2])<.08,'salto del remo '+i+' en '+t)
    // La pala apunta hacia fuera de su banda y baja al agua solo en la palada.
    assert.ok(a.d[0]*(i?1:-1)>.85)
    if(a.wet>.8)assert.ok(a.d[1]<-.25)
    if(a.wet<.01)assert.ok(a.d[1]>-.2)
  }
  for(let t=0;t<6*beat;t+=1/60){
    const a=stroke(t,0),b=stroke(t,1)
    if(a.wet>.5&&b.wet>.5)together++
    if(b.wet>.5&&a.wet<.5)missed++
  }
  assert.ok(missed>together,'cada remo va por su lado')
})

test('cada una tiene su sitio',()=>{
  assert.equal(new Set(friends.map(f=>f.seat)).size,friends.length)
  assert.ok(friends.some(f=>f.seat==='oars'))
})

test('el encuentro sale poco, a un lado de la proa, y se va',async()=>{
  const {lookout,sightRange}=await import('../src/castaways.ts')
  const s={time:0,x:0,z:0,heading:90,speed:3,chop:1,yaw:0,aback:false,boat:'j80'}
  const sea=()=>-20
  let roll=lookout(sea,[],()=>.5)
  let seen,first
  for(let i=0;i<60*60*30;i++){
    s.time+=1/60;s.x+=3/60
    const spot=roll(s,true)
    if(spot&&!seen){seen=spot;first=s.time}
    if(seen&&!spot)break
  }
  assert.ok(first>240,'no antes de cuatro minutos')
  assert.ok(seen.x-first*3>80&&Math.abs(seen.z)>25,'por la proa y a un lado')
  assert.ok(Math.hypot(seen.x-s.x,seen.z-s.z)>sightRange*.8,'se pierde de vista al alejarse')
  // Ni con otra visita, ni en tierra, ni fuera del paseo.
  roll=lookout(sea,[],()=>.5,true)
  assert.equal(roll({...s,time:1},true,true),undefined)
  assert.equal(roll({...s,time:1.1},false),undefined)
  assert.ok(roll({...s,time:1.2},true))
  assert.equal(lookout(()=>3,[],()=>.5,true)({...s,time:1},true),undefined)
})

test('el barco aparta la barca en vez de atravesarla',async()=>{
  const {shove,drifted}=await import('../src/castaways.ts')
  for(const off of [0,.6,-1.2]){
    const d={x:40,z:off,heading:30,start:0},s={time:0,x:0,z:0,heading:90}
    let least=Infinity,jump=0
    for(let i=0;i<60*30;i++){
      s.time+=1/60;s.x+=3/60
      const free=drifted(d,s.time)
      shove(d,s)
      const at=drifted(d,s.time)
      jump=Math.max(jump,Math.hypot(at.x-free.x,at.z-free.z))
      if(Math.abs(at.x-s.x)<2.2)least=Math.min(least,Math.abs(at.z-s.z))
    }
    assert.ok(least>2.2,'pasa por el costado, a '+least.toFixed(2)+' m del eje')
    assert.ok(jump<.12,'sin tirones: '+jump.toFixed(3))
  }
  // Lejos no la toca.
  const d={x:40,z:9,heading:30,start:0}
  shove(d,{time:0,x:38,z:0,heading:90})
  assert.deepEqual([d.x,d.z],[40,9])
})
