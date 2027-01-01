import test from 'node:test'
import assert from 'node:assert/strict'
import {wheelStep} from '../src/launch-turn.ts'

function point(angle,r=66){
  const a=angle*Math.PI/180
  return {x:r*Math.sin(a),y:-r*Math.cos(a)}
}
const step=(a,b)=>wheelStep(a,b,20)

test('A Voadora mantiene el timón al tocar el centro y al volver al aro',()=>{
  for(let a=0;a<360;a+=5){
    const start=point(a),hub=point(a,1),out=point(a+180)
    assert.equal(step(start,hub),0)
    assert.equal(step(hub,point(a+180,1)),0)
    assert.equal(step(hub,out),0)
    assert.equal(step(start,out),0,'un evento agrupado atravesó el eje')
    assert.equal(step(start,point(a+159)),0,'cruce oblicuo del buje')
    assert.equal(step(start,start),0)
    assert.ok(step(out,point(a+190))>0,'el giro se reanuda desde el aro')
  }
})

test('El arco útil conserva el sentido al pasar por abajo y la amplitud con distinto diámetro',()=>{
  for(const diameter of [64,104,172,288,384]){
    const r=.39*diameter
    for(let a=-180;a<180;a+=15)for(const swing of [-90,-30,-1,1,30,90]){
      const by=wheelStep(point(a,r),point(a+swing,r),diameter/8)
      assert.ok(Math.abs(by-swing*Math.PI/180)<1e-12)
    }
  }
})
