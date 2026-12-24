import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {pack,unpack,boardAgain} from '../src/saved.ts'

// Rumbo sostenido con caña fina: devuelve lo que ve el jugador al cabo de un rato.
function sail(weight,wind,side=1,seconds=40,hold=true){
  const s={...start('ilca'),weight},c={...defaults(),wind},course=s.heading
  c.from=(course+side*80+360)%360
  let steady=0
  for(let i=0;i<seconds*60;i++){
    c.sheet=coach(s,c).sheet
    const off=((s.heading-course+540)%360)-180
    c.tiller=hold?Math.max(-1,Math.min(1,off*.07+s.yaw*.02)):0
    step(s,c,1/60)
    if(i>=(seconds-5)*60)steady+=s.speed/300/knot
  }
  return {...s,off:((s.heading-course+540)%360)-180,knots:steady}
}
test('sacar el peso adriza el ILCA y meterlo lo escora y frena',()=>{
  for(const side of [-1,1]){
    const [auto,inside,out]=['auto','in','out'].map(w=>sail(w,13,side))
    const lee=s=>-side*s.heel
    assert.ok(lee(inside)>lee(auto)+4,`${lee(inside)} ${lee(auto)}`)
    assert.ok(lee(out)<lee(auto)+.01)
    assert.ok(inside.knots<auto.knots-.1&&out.knots>=auto.knots-.02,`${inside.knots} ${auto.knots} ${out.knots}`)
  }
})
test('colgarse con poco viento escora a barlovento y el barco arriba',()=>{
  for(const side of [-1,1]){
    const s=sail('out',4,side)
    assert.ok(side*s.heel>4,'escora '+s.heel)
    assert.ok(side*sail('out',6,side,6,false).off<-2,'cae a sotavento')
    assert.ok(side*sail('in',13,side,4,false).off>2,'orza')
  }
})
test('el peso se guarda con la partida y una guardada antes sigue valiendo',()=>{
  const v=pack({...start('ilca'),weight:'seat'},defaults(),{place:0,tide:'0',light:'day',assist:'auto'})
  assert.equal(boardAgain(unpack(JSON.stringify(v))).weight,'seat')
  delete v.weight
  assert.equal(boardAgain(unpack(JSON.stringify(v))).weight,'auto')
})
