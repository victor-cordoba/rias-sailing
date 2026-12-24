import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,clearLeg,emptyPassage,passageLength,passageWords,readMarks} from '../src/route.ts'

const at=(x,z)=>({x,z})
test('la ruta avanza al llegar a cada punto y al dejarlo por el través',()=>{
  const p={marks:[at(0,-500),at(500,-500),at(500,0)],done:0}
  assert.equal(passageLength(at(0,0),p.marks),1500)
  assert.ok(!advance(p,at(0,0))&&!advance(p,at(0,-400)))
  assert.ok(advance(p,at(20,-470)))
  assert.deepEqual([p.done,p.marks.length],[1,2])
  assert.ok(!advance(p,at(380,-480)))
  assert.ok(advance(p,at(500,-420)),'ya rebasado, camino del siguiente')
  assert.ok(advance(p,at(490,-30)))
  assert.deepEqual([p.done,p.marks.length],[3,0])
})
test('una marca suelta sigue siendo solo una demora',()=>{
  const p={marks:[at(0,0)],done:0}
  assert.ok(!advance(p,at(0,0))&&p.marks.length===1)
  assert.equal(passageWords(emptyPassage(),{...at(0,0),speed:2,heading:0}),undefined)
})
test('las indicaciones dan banda, distancia que queda y tiempo',()=>{
  const p={marks:[at(926,0),at(926,1852)],done:1},s={...at(0,0),speed:2.5,heading:0}
  assert.deepEqual(passageWords(p,s),{title:'Punto 2 de 3 · 0,50 M',hint:'90° estribor · Quedan 1,50 M · 19 min'})
  assert.equal(passageWords(p,{...s,speed:.1,heading:180}).hint,'90° babor · Quedan 1,50 M')
  assert.match(passageWords(p,{...s,speed:.6}).hint,/1 h 18$/)
})
test('un tramo que cruza tierra se detecta y lo guardado se valida',()=>{
  const open=p=>Math.hypot(p.x-300,p.z)>20
  assert.ok(!clearLeg(at(0,0),at(600,0),open)&&clearLeg(at(0,60),at(600,60),open))
  assert.deepEqual(readMarks([{x:1,z:2}]),[at(1,2)])
  for(const bad of [undefined,'x',[{x:1}],Array(13).fill(at(0,0)),[null]])assert.deepEqual(readMarks(bad),[])
})
