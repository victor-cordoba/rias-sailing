import test from 'node:test'
import assert from 'node:assert/strict'
import {coach} from '../src/assistance.ts'
import {fleet} from '../src/fleet.ts'
import {beatAngle,drawing,polarSpeed} from '../src/polar.ts'
import {defaults,knot,signed,start,step} from '../src/sim.ts'

// Settle on a true wind angle with the coach on the mainsheet.
function settle(id,twa,wind,seconds=60){
  const s={...start(id),heading:15-twa},c={...defaults(),wind}
  for(let i=0;i<seconds*60;i++){
    const error=signed(15-twa-s.heading)
    c.tiller=Math.max(-1,Math.min(1,(-error+.45*s.yaw)/15))
    c.sheet=coach(s,c).sheet
    step(s,c,1/60)
  }
  return {s,c}
}
// Put the helm over from close-hauled and hold it until the new tack.
function tack(id,wind,helm){
  const angle=beatAngle(id,wind),{s,c}=settle(id,angle,wind)
  const entry=s.speed
  c.tiller=-helm
  let seconds=0,slowest=entry
  for(;seconds<30&&signed(s.heading-15)<angle;seconds+=1/60){
    c.sheet=coach(s,c).sheet
    step(s,c,1/60)
    slowest=Math.min(slowest,s.speed)
  }
  return {seconds,entry,slowest}
}

for(const id of Object.keys(fleet)){
  test(id+' · vira por avante desde la ceñida y conserva arrancada',()=>{
    for(const wind of [8,12,16]){
      const full=tack(id,wind,1),eased=tack(id,wind,.6)
      assert.ok(full.seconds<15,'A fondo con '+wind+' nudos')
      assert.ok(eased.seconds<27,'Con 60 % de caña y '+wind+' nudos')
      assert.ok(full.slowest>0&&full.slowest<full.entry*.9)
    }
  })
  test(id+' · sin arrancada no vira, y no hay empuje proa al viento',()=>{
    assert.equal(drawing(id,15),0)
    assert.equal(polarSpeed(id,0,12),0)
    const s={...start(id),heading:15-beatAngle(id,12),speed:.3},c={...defaults(),tiller:-1}
    let crossed=false
    for(let i=0;i<600;i++){step(s,c,1/60);crossed||=signed(s.heading-15)>30}
    assert.equal(crossed,false)
  })
}

test('J/80 · ceñida y través a menos del 10 % de las referencias de rating',()=>{
  // Rounded public ORC figures without spinnaker, in knots.
  for(const [wind,vmg,reach] of [[6,3.24,5.26],[8,3.93,undefined],[12,4.55,6.59],[16,4.63,6.73]]){
    const {s}=settle('j80',beatAngle('j80',wind),wind)
    const angle=(beatAngle('j80',wind))*Math.PI/180
    assert.ok(Math.abs(s.speed/knot*Math.cos(angle)/vmg-1)<.1,'VMG con '+wind)
    if(reach)assert.ok(Math.abs(settle('j80',60,wind).s.speed/knot/reach-1)<.1,'60° con '+wind)
  }
})

test('Abatimiento · unos grados a sotavento ciñendo, casi nada en popa',()=>{
  for(const id of ['j80','oceanis']){
    const beat=settle(id,beatAngle(id,12),12).s.leeway,run=settle(id,170,12).s.leeway
    // Wind over the starboard bow pushes the hull to port.
    assert.ok(beat<-2&&beat>-6)
    assert.ok(Math.abs(run)<1)
  }
})
