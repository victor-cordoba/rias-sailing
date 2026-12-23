import test from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../src/fleet.ts'
import {defaults,start,step} from '../src/sim.ts'
import {lineUp,raceLog,raceWind,score,startBoat} from '../src/regatta.ts'
import {createGuide,tourId,tours} from '../src/guide.ts'
import {boardAgain,pack,unpack} from '../src/saved.ts'

const extras={place:3,tide:'0.4',light:'noon',assist:'auto'}
const sailed=id=>{
  const s=start(id),c={...defaults(),wind:14,from:220}
  for(let i=0;i<600;i++)step(s,c,1/60)
  return {s,c}
}

test('La travesía vuelve con el mismo barco, sitio, rumbo, viento y ajustes',()=>{
  for(const id of Object.keys(fleet)){
    const {s,c}=sailed(id),v=unpack(JSON.stringify(pack(s,c,extras,1000)),2000),back=boardAgain(v)
    assert.equal(back.boat,id)
    for(const key of ['x','z','heading','speed','time','board'])assert.ok(Math.abs(back[key]-s[key])<1e-3,key)
    assert.deepEqual([v.trim.wind,v.trim.from,v.place,v.tide,v.light,v.assist],[14,220,3,'0.4','noon','auto'])
    step(back,c,1/60)
    assert.ok(Object.values(back).every(n=>typeof n!=='number'||Number.isFinite(n)))
  }
})

test('Una partida dañada, ajena o muy antigua no se recupera',()=>{
  const {s,c}=sailed('j80'),good=pack(s,c,extras,0)
  for(const text of [null,'','{','null','[]',JSON.stringify({...good,version:2}),JSON.stringify({...good,boat:'toString'}),
    JSON.stringify({...good,pose:{...good.pose,x:null}}),JSON.stringify({...good,trim:{}})])assert.equal(unpack(text,1),undefined)
  assert.equal(unpack(JSON.stringify(good),61*86400000),undefined)
  assert.ok(unpack(JSON.stringify(good),59*86400000))
})

test('Una regata a medias sigue igual que si no se hubiera cerrado',()=>{
  const race=lineUp(),s=startBoat(),c={...defaults(),sheet:13}
  const go=(race,s,seconds)=>{for(let i=0;i<seconds*60;i++){Object.assign(c,raceWind(s.time));const prev={...s};step(s,c,1/60);race.tick(s);score(race.player,prev,s)}}
  go(race,s,45)
  const v=unpack(JSON.stringify(pack(s,c,{...extras,race:raceLog(race)},0)),1),again=lineUp(v.race),back=boardAgain(v)
  assert.equal(again.player.leg,race.player.leg)
  assert.ok(race.rivals.some(r=>r.p.leg>0))
  go(race,s,30);go(again,back,30)
  race.rivals.forEach((r,i)=>{
    assert.equal(again.rivals[i].p.leg,r.p.leg)
    assert.ok(Math.hypot(again.rivals[i].s.x-r.s.x,again.rivals[i].s.z-r.s.z)<3,r.name)
  })
})

test('Un paseo a medias recuerda el tramo y los daños, y rechaza tramos inventados',()=>{
  const s={...start(),damage:12},v=pack(s,defaults(),{...extras,tour:{id:'crossing',leg:2}},0)
  const back=unpack(JSON.stringify(v),1)
  assert.equal(boardAgain(back).damage,12)
  assert.equal(createGuide(tours[back.tour.id],back.tour.leg).target.name,'Sur del dique')
  for(const tour of [{id:'crossing',leg:4},{id:'toString',leg:0},{id:'crossing',leg:-1}])
    assert.equal(unpack(JSON.stringify({...v,tour}),1),undefined)
  assert.equal(unpack(JSON.stringify({...v,race:{player:{}}}),1),undefined)
  for(const tour of Object.values(tours))assert.ok(tourId(tour))
})
