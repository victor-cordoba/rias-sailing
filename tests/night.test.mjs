import test from 'node:test'
import assert from 'node:assert/strict'
import {lunarVector} from '../src/solar.ts'
import {starsAt} from '../src/stars.ts'
import {beacons,shining,vesselLight} from '../src/beacons.ts'

const vigo=[42.244,-8.728],degrees=180/Math.PI
test('Luna · llena el 26 de septiembre de 2026 y nueva en el eclipse del 12 de agosto',()=>{
  const full=lunarVector(Date.UTC(2026,8,26,20,30),...vigo)
  assert.ok(full.lit>.99&&full.x>0&&full.y>.3)
  assert.ok(Math.abs(Math.hypot(full.x,full.y,full.z)-1)<1e-9)
  // The eclipse seen from Galicia: low in the west just before sunset.
  const eclipse=lunarVector(Date.UTC(2026,7,12,18,28),...vigo)
  assert.ok(eclipse.lit<.001&&eclipse.x<-.9)
  assert.ok(Math.abs(Math.asin(eclipse.y)*degrees-11)<3)
})
test('Estrellas · la Polar marca el norte a la altura de la latitud',()=>{
  for(const hour of [0,6,20]){
    const sky=starsAt(Date.UTC(2026,8,26,hour),...vigo)
    assert.ok(sky.length>75&&sky.every(({id,...s})=>id&&Object.values(s).every(Number.isFinite)))
    const polar=sky.find(s=>s.id==='polar')
    assert.ok(Math.abs(Math.asin(polar.y)*degrees-42.2)<1&&polar.z<-.7&&Math.abs(polar.x)<.02)
  }
})
test('Faros · cada uno repite su ritmo y su número de destellos',()=>{
  const count=(name,period)=>{
    const {rhythm}=beacons.find(b=>b.name===name)
    let on=false,n=0
    for(let t=0;t<period;t+=.02){
      const lit=shining(rhythm,t)>.5
      if(lit&&!on)n++
      on=lit
      assert.ok(Math.abs(shining(rhythm,t)-shining(rhythm,t+period))<1e-6)
    }
    return n
  }
  assert.equal(count('Monte Faro',8),2)
  assert.equal(count('Punta Canabal',22),3)
  assert.equal(count('Illa Boeiro',7),2)
  assert.equal(count('Punta Robaleira',7.5),2)
  assert.equal(count('Cangas',5),1)
  assert.equal(count('Cabo Silleiro',15),3)
  assert.equal(count('Monte Agudo',5),1)
  assert.equal(shining([[1,0]],3.99),1)
})
test('Luces de navegación · verde por estribor, roja por babor, blanca por la popa',()=>{
  assert.equal(vesselLight(0,60),'green')
  assert.equal(vesselLight(0,300),'red')
  assert.equal(vesselLight(90,270),'white')
  assert.equal(vesselLight(350,20),'green')
})
