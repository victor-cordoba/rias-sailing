import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {createGuide,tours} from '../src/guide.ts'
import {felt,landWind,openWater,settle} from '../src/lee.ts'
import {contact,departureState} from '../src/navigation.ts'
import {breeze,countdown,lineUp,raceAir,raceLog,raceWind} from '../src/regatta.ts'
import {defaults,step} from '../src/sim.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const coast=Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read)).then(async parts=>
  (await coastField(await read('vigo'),parts.join('\n'))).height)

// The pilot has to arrive by itself in the wind that the hills leave.
for(const [id,tour] of Object.entries(tours))test('Paseo con abrigo · '+id+' llega sin tocar tierra y nota la costa',async()=>{
  const land=await coast,pilot=createGuide(tour),s=departureState('j80',tour.start),c={...defaults(),...tour.wind}
  const {wind,from}=tour.wind
  let lee=openWater(),weakest=wind
  for(let n=0;!pilot.done;n++){
    assert.ok(n<60*3600*5,'Demora hacia '+pilot.target?.name)
    if(n%15===0){
      lee=settle(lee,landWind(land,s.x,s.z,from,s.time),.25)
      Object.assign(c,felt(wind,from,lee))
      weakest=Math.min(weakest,c.wind)
    }
    pilot.steer(s,c)
    step(s,c,1/60)
    if(n%30===0)assert.equal(contact(s,land,[]),'',[s.x,s.z].join())
    pilot.check(s)
  }
  if(id==='islands'||id==='inlet')assert.ok(weakest<wind/2)
})

function finishes(air,cut=0){
  let race=lineUp(undefined,air)
  for(let n=0;n<60*900&&race.rivals.some(r=>r.p.leg<4);n++){
    if(cut&&n===cut)race=lineUp(JSON.parse(JSON.stringify(raceLog(race))),air)
    race.tick()
  }
  return race.rivals.map(r=>r.p.finish)
}
// The course lies over three kilometres from the land to windward.
test('Regata con abrigo · el campo real queda abierto: la dificultad no cambia',async()=>{
  const air=raceAir(await coast),time=countdown+20
  for(let x=350;x<=950;x+=40)for(let z=-850;z<=-200;z+=40)
    assert.ok(Math.abs(air({x,z},time).wind-raceWind(time).wind)<.05)
  const open=finishes(),here=finishes(air)
  here.forEach((t,i)=>assert.ok(Math.abs(t-open[i])<1,[open,here].join(' / ')))
})

// A hill 200 m high to windward of the west half of the course.
const hill=(x,z)=>Math.max(0,200*(1-Math.hypot(x-380,z+1250)/420))
test('Regata con abrigo · cada barco nota el suyo, la salida no cambia y el interruptor lo quita',()=>{
  const air=raceAir(hill),t=countdown+60
  const near=air({x:430,z:-690},t),far=air({x:900,z:-330},t)
  assert.ok(near.wind<far.wind*.8,JSON.stringify([near,far]))
  assert.deepEqual(air({x:430,z:-690},countdown),breeze)
  assert.deepEqual(raceAir(hill,()=>false)({x:430,z:-690},t),raceWind(t))
  // No steps between cells.
  for(let x=400;x<600;x+=.5)assert.ok(Math.abs(air({x,z:-690},t).wind-air({x:x+.5,z:-690},t).wind)<.1)
})
test('Regata con abrigo · los tres rivales terminan, más tarde, y una manga guardada sigue igual',()=>{
  const open=finishes(),covered=finishes(raceAir(hill))
  assert.ok(covered.every(Number.isFinite),covered.join())
  assert.ok(covered.reduce((a,b)=>a+b)>open.reduce((a,b)=>a+b)+5,[open,covered].join(' / '))
  assert.deepEqual(finishes(raceAir(hill),60*40),covered)
})
