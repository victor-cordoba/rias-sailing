import test from 'node:test'
import assert from 'node:assert/strict'
import {fleet} from '../src/fleet.ts'
import {defaults,start,step} from '../src/sim.ts'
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
