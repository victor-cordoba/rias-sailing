import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults} from '../src/sim.ts'
import {lineUp,startBoat,raceWind} from '../src/regatta.ts'
import {compare,courseName,every,ghostAt,logbook,readGhost,trail} from '../src/logbook.ts'

test('la repetición devuelve cada instante, también entre muestras y en los rivales',()=>{
  const log=logbook(1),s=startBoat(),c={...defaults(),sheet:13},race=lineUp(),seen=[]
  for(let i=0;i<30*60;i++){
    Object.assign(c,raceWind(s.time),{tiller:.4*Math.sin(i/200)})
    step(s,c,1/60);race.tick(s)
    log.write(s,c,race)
    seen.push({x:s.x,z:s.z,h:s.heading,t:s.time,rx:race.rivals[2].s.x,tiller:c.tiller})
  }
  assert.ok(Math.abs(log.length-30)<.2)
  const shown=start(),trim=defaults(),other=lineUp()
  for(const at of [0,3.33,14.05,29]){
    log.read(at,shown,trim,other)
    const e=seen[Math.round(at*60)]
    assert.ok(Math.hypot(shown.x-e.x,shown.z-e.z)<.08,at+' '+(shown.x-e.x))
    assert.ok(Math.abs(shown.time-e.t)<.02&&Math.abs(shown.heading-e.h)<.3)
    assert.ok(Math.abs(other.rivals[2].s.x-e.rx)<.08&&Math.abs(trim.tiller-e.tiller)<.02)
  }
})
test('solo conserva los últimos minutos y se corta con un salto o al cambiar de barco',()=>{
  const log=logbook(.1),s=start(),c=defaults()
  for(let i=0;i<60*60;i++){step(s,c,1/60);log.write(s,c)}
  assert.ok(Math.abs(log.length-6)<.2)
  const shown=start()
  log.read(log.length,shown,defaults())
  assert.ok(Math.abs(shown.time-s.time)<=every/60+1e-6)
  s.x+=500
  for(let i=0;i<every;i++){step(s,c,1/60);log.write(s,c)}
  assert.equal(log.length,0)
})
test('el rumbo cruza el norte por el lado corto',()=>{
  const log=logbook(1),s=start(),c=defaults()
  for(const h of [358,2]){s.heading=h;for(let i=0;i<every;i++){s.time+=1/60;log.write(s,c)}}
  const shown=start()
  log.read(.05,shown,defaults())
  assert.ok(shown.heading>359||shown.heading<1,String(shown.heading))
})
test('el fantasma sale de una regata entera y vuelve al mismo sitio',()=>{
  const run=trail(),s=startBoat(),c=defaults(),path=[]
  for(let i=0;i<60*60;i++){Object.assign(c,raceWind(s.time));run.write(s);path.push({x:s.x,z:s.z});step(s,c,1/60)}
  const ghost=readGhost(JSON.stringify(run.finished(50)))
  assert.ok(ghost)
  for(const t of [0,7.1,42.6]){
    const g=ghostAt(ghost,t),p=path[Math.round(t*60)]
    assert.ok(Math.hypot(g.x-p.x,g.z-p.z)<.12)
  }
  assert.equal(ghostAt(ghost,500),undefined)
  const half=trail()
  half.write({...s,time:80})
  assert.equal(half.finished(50),undefined,'retomada a medias')
})
test('un fantasma raro o de otro recorrido se descarta',()=>{
  const good={version:1,course:courseName(),finish:200,track:[1,2,3,4,5,6,7,8,9,10]}
  assert.ok(readGhost(JSON.stringify(good)))
  for(const bad of [{finish:2},{course:'x'},{track:[1,2]},{track:[1,2,3,4,null,6,7,8,9,10]},{version:2}])
    assert.equal(readGhost(JSON.stringify({...good,...bad})),undefined)
  assert.equal(readGhost('{'),undefined)
  assert.match(compare(190,good),/Nueva mejor marca, por 10,0 s/)
  assert.match(compare(203.2,good),/A 3,2 s/)
})
test('la repetición enseña el spinnaker de cada rival en su momento y al salir vuelve el de ahora',()=>{
  const log=logbook(1),s=startBoat(),c=defaults(),race=lineUp(),[a,b]=race.rivals
  for(let i=0;i<20*60;i++){
    s.time+=1/60
    a.s.kite={up:i<600,hoist:i<600?i/600:0,fill:i<600?.5:0,side:i<600?-1:0}
    b.s.kite={up:true,hoist:1,fill:.8,side:1}
    log.write(s,c,race)
  }
  const now=race.rivals.map(r=>({...r.s})),x=race.rivals.map(r=>r.s.x)
  log.read(5,start(),defaults(),race)
  assert.ok(Math.abs(a.s.kite.hoist-.5)<.01&&a.s.kite.side===-1&&a.s.kite.fill===.5)
  assert.deepEqual([b.s.kite.hoist,b.s.kite.fill,b.s.kite.side],[1,.8,1])
  assert.deepEqual(race.rivals.map(r=>r.s.x),x)
  log.read(15,start(),defaults(),race)
  assert.equal(a.s.kite.hoist,0)
  assert.equal(b.s.kite.hoist,1)
  log.read(5,start(),defaults(),race)
  race.rivals.forEach((r,i)=>Object.assign(r.s,now[i]))
  assert.deepEqual(a.s.kite,{up:false,hoist:0,fill:0,side:0})
})
