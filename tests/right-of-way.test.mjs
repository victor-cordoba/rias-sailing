import test from 'node:test'
import assert from 'node:assert/strict'
import {foulTime,keepsClear,lineUp,raceLog,raceWind,score,signals,validLog} from '../src/regatta.ts'
import {start} from '../src/sim.ts'

const at=(x,z,heading)=>({x,z,heading})
test('Preferencias · babor cede a estribor, quien alcanza y quien va a barlovento se apartan',()=>{
  // Viento del norte: proa al 315 va amurado a estribor; al 45, a babor.
  assert.equal(keepsClear(at(0,0,45),at(30,-30,315),0),true)
  assert.equal(keepsClear(at(30,-30,315),at(0,0,45),0),false)
  // Mismo rumbo: la de detrás se aparta.
  assert.equal(keepsClear(at(0,0,315),at(-15,-15,315),0),true)
  assert.equal(keepsClear(at(-15,-15,315),at(0,0,315),0),false)
  // En paralelo al oeste, con viento del norte, la del norte está a barlovento.
  assert.equal(keepsClear(at(0,-6,270),at(0,0,270),0),true)
  assert.equal(keepsClear(at(0,0,270),at(0,-6,270),0),false)
})
test('Preferencias · de cada pareja se aparta uno y solo uno',()=>{
  for(let i=0;i<400;i++){
    const u=n=>Math.abs(Math.sin(i*n+n))
    const a=at(0,0,u(12.9)*360),b=at((u(78.2)-.5)*50,(u(37.7)-.5)*50,i%2?a.heading:u(5.1)*360)
    assert.notEqual(keepsClear(a,b,15),keepsClear(b,a,15),JSON.stringify([a,b]))
  }
})
test('Preferencias · cruzarse a babor delante de un rival cuesta cinco segundos y no se repite enseguida',()=>{
  const race=lineUp()
  for(let i=0;i<60*22;i++)race.tick()
  const r=race.rivals[0].s
  // Un jugador amurado a babor va directo a cortar la proa del primer rival.
  const s={...start(),...{x:r.x,z:r.z,time:r.time,speed:r.speed}}
  const h=r.heading*Math.PI/180
  const meet=5*r.speed
  const mx=r.x+Math.sin(h)*meet,mz=r.z-Math.cos(h)*meet
  s.heading=raceWind(r.time).from+42
  const g=s.heading*Math.PI/180
  s.x=mx-Math.sin(g)*meet;s.z=mz+Math.cos(g)*meet
  for(let i=0;i<60*6;i++){
    s.x+=Math.sin(g)*s.speed/60;s.z-=Math.cos(g)*s.speed/60;s.time+=1/60
    race.tick(s)
  }
  assert.equal(race.player.penalty,foulTime)
  assert.match(signals(race,{...s,time:race.foul.time+1}).title,/^Falta a Sálvora · \+5 s/)
  // Guardada a medias, la falta sigue contando.
  const log=JSON.parse(JSON.stringify(raceLog(race)))
  assert.ok(validLog(log))
  assert.equal(lineUp(log).player.penalty,foulTime)
})
test('Preferencias · la falta suma al tiempo de llegada',()=>{
  const p={leg:3,finish:Infinity,recall:false,missed:false,rounding:0,penalty:5}
  const line={x:670,z:-325},d={x:Math.sin(195*Math.PI/180),z:-Math.cos(195*Math.PI/180)}
  const boat=k=>({...start(),heading:195,x:line.x+d.x*k,z:line.z+d.z*k,time:210})
  score(p,boat(-6),boat(-2))
  assert.equal(p.leg,4)
  assert.ok(Math.abs(p.finish-205)<.1,String(p.finish))
})
