import test from 'node:test'
import assert from 'node:assert/strict'
import {exam,length,merge,parse,progress,questions} from '../src/per-test.ts'
import {lessonWith,parts,termOf} from '../src/per.ts'

const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
const memory=text=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v}}}

test('Cada pregunta tiene cuatro respuestas distintas, una explicación y un término de su apartado',()=>{
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length)
  assert.equal(new Set(questions.map(q=>q.ask)).size,questions.length)
  for(const q of questions){
    assert.equal(new Set([q.right,...q.wrong]).size,4,q.id)
    assert.ok(q.ask.endsWith('?')&&q.why.endsWith('.'),q.id)
    assert.ok(termOf(q.term),q.id)
    assert.equal(lessonWith(q.term).part,q.part,q.id)
  }
})
test('Un test son diez preguntas distintas, con los siete apartados',()=>{
  for(let seed=1;seed<60;seed++){
    const t=exam({},seeded(seed))
    assert.equal(new Set(t.list).size,length)
    assert.deepEqual([...new Set(t.list.map(q=>q.part))].sort(),Object.keys(parts))
    while(t.current){
      assert.deepEqual([...t.options].sort(),[t.current.right,...t.current.wrong].sort())
      assert.equal(t.answer(t.number===3?t.current.wrong[1]:t.current.right),t.number!==4)
    }
    assert.equal(t.right,length-1)
    assert.equal(t.missed.length,1)
    assert.equal(t.progress,1)
    assert.equal(t.answer('x'),false)
  }
})
test('Lo fallado vuelve en el test siguiente y lo no visto va antes que lo sabido',()=>{
  const marks=Object.fromEntries(questions.map(q=>[q.id,{ok:2,ko:0,at:1,last:true}]))
  marks.pique={ok:3,ko:1,at:2,last:false}
  delete marks.bao
  for(let seed=1;seed<30;seed++){
    const ids=exam(marks,seeded(seed)).list.map(q=>q.id)
    assert.ok(ids.includes('pique')&&ids.includes('bao'))
  }
})
test('El resultado se guarda, conserva el mejor y descarta lo dañado',()=>{
  const store=memory(),marks=progress(store,()=>50)
  marks.note('bao',false);marks.note('bao',true)
  marks.finish(8);marks.finish(6)
  assert.deepEqual(progress(store).record,{v:1,cases:{bao:{ok:1,ko:1,at:50,last:true}},best:{right:8,at:50}})
  for(const bad of ['{','null','[]','{"v":2}','{"v":1,"cases":7,"best":3}','{"v":1,"best":{"right":99,"at":1},"cases":{"bao":{"ok":1,"ko":0,"at":1},"nada":{"ok":1,"ko":0,"at":1,"last":true}}}'])
    assert.deepEqual(parse(bad),{v:1,cases:{}},bad)
  const a=parse('{"v":1,"cases":{"bao":{"ok":1,"ko":0,"at":1,"last":true}},"best":{"right":7,"at":9}}')
  const b=parse('{"v":1,"cases":{"bao":{"ok":1,"ko":2,"at":1,"last":false}},"best":{"right":9,"at":3}}')
  assert.deepEqual(merge(a,b),merge(b,a))
  assert.deepEqual(merge(a,b),{v:1,cases:b.cases,best:b.best})
  const broken=progress({getItem(){throw new Error('x')},setItem(){throw new Error('x')}})
  broken.finish(4)
  assert.equal(broken.record.best.right,4)
})
