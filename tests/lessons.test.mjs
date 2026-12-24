import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults} from '../src/sim.ts'
import {beating,beatStart,gybing,gybeStart,trimming,trimStart} from '../src/lessons.ts'

// Solo lee el texto: mueve la caña a medias, la escota a lo que dice, y
// reacciona cada 0,7 s. `slow` es quien tarda el triple.
function obey(lesson,at,{wind=12,seconds=420,slow=1,asleep=false}={}){
  const s=Object.assign(start('j80'),at),c={...defaults(),wind},texts=new Set()
  for(let i=0;i<60*seconds&&!lesson.score.done;i++){
    step(s,c,1/60)
    lesson.update(s,c)
    const text=lesson.score.task
    texts.add(text)
    if(asleep||i%(42*slow))continue
    c.tiller=/a babor/.test(text)?-1:/a estribor/.test(text)?1:0
    c.tiller*=/[Vv]ira|girando/.test(text)?.9:.4
    // Interno negativo: caña a babor, y la proa se va a estribor.
    const set=/a (\d+)°/.exec(text)
    if(set)c.sheet+=Math.max(-20,Math.min(20,+set[1]-c.sheet))
    else if(/flamee/.test(text))c.sheet=Math.min(88,c.sheet+12)
  }
  return {s,c,texts,score:lesson.score}
}
const all=[['rumbos',trimming,trimStart],['trasluchar',gybing,gybeStart],['ceñir',beating,beatStart]]
for(const [name,make,from] of all){
  test(name+': quien solo obedece el texto la termina',()=>{
    for(const wind of [8,12,16])for(const slow of [1,2]){
      const {s,score,texts}=obey(make(),from(15),{wind,slow})
      assert.ok(score.done,`${wind} kn ×${slow}: ${score.hint} / ${score.task} a los ${s.time.toFixed(0)} s`)
      assert.match(score.task,/^✓/)
      assert.ok(s.time<300,`${s.time} s`)
      for(const text of texts)assert.ok(text&&text.length<64,text)
    }
  })
  test(name+': quien no hace nada no la supera',()=>{
    assert.ok(!obey(make(),from(15),{asleep:true,seconds:120}).score.done)
  })
}

test('el curso guarda lo superado y propone la siguiente lección',async()=>{
  const {lessons,nextLesson,progress}=await import('../src/course.ts')
  const saved=new Map(),store={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const marks=progress(store)
  assert.equal(nextLesson(marks.passed).id,'sail')
  marks.pass('gybe')
  marks.pass('sail')
  marks.pass('sail')
  assert.deepEqual(progress(store).passed,['sail','gybe'])
  assert.equal(nextLesson(progress(store).passed).id,'beat')
  assert.equal(nextLesson(lessons.map(l=>l.id)),undefined)
  // Un valor estropeado no impide abrir la escuela.
  saved.set('ria-escuela','{')
  assert.deepEqual(progress(store).passed,[])
  assert.deepEqual(progress(undefined).passed,[])
})
