import test from 'node:test'
import assert from 'node:assert/strict'
import {anchor,drill,lessons,merge,nextLesson,onPlate,parse,parts,progress,terms,viewsOf} from '../src/per.ts'
import {plates,plateSize} from '../src/per-laminas.ts'
import {fleet} from '../src/fleet.ts'

const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
const memory=(text)=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v},get text(){return saved}}}

test('Cada término del PER sale en una lección y solo en una',()=>{
  const used=lessons.flatMap(l=>l.terms)
  assert.equal(new Set(used).size,used.length)
  assert.deepEqual([...used].sort(),terms.map(t=>t.id).sort())
  for(const t of terms)assert.ok(t.name&&t.def.endsWith('.'),t.id)
})
test('Babor queda a la izquierda mirando a proa, en los cuatro barcos',()=>{
  for(const boat of Object.keys(fleet)){
    const {length,beam}=fleet[boat]
    assert.ok(anchor(boat,'proa')[2]<-length*.4&&anchor(boat,'popa')[2]>length*.4)
    for(const part of ['amura','traves','aleta']){
      const port=anchor(boat,part+'-babor'),starboard=anchor(boat,part+'-estribor')
      assert.ok(port[0]<0&&starboard[0]>0&&port[0]===-starboard[0]&&Math.abs(port[0])<=beam/2,boat+' '+part)
    }
    assert.ok(anchor(boat,'babor')[0]<0&&anchor(boat,'estribor')[0]>0)
    assert.ok(anchor(boat,'amura-babor')[2]<anchor(boat,'traves-babor')[2]&&anchor(boat,'traves-babor')[2]<anchor(boat,'aleta-babor')[2])
  }
})
test('Las partes del casco solo están en el Oceanis y cambian de banda con el viento',()=>{
  for(const l of lessons.filter(l=>l.boat))for(const id of l.terms){
    assert.equal(anchor('j80',id),undefined)
    const to=anchor('oceanis',id,1),lee=anchor('oceanis',id,-1)
    assert.ok(Math.abs(to[0])<=fleet.oceanis.beam/2&&Math.abs(to[2])<=fleet.oceanis.length/2,id)
    assert.deepEqual(lee,[-to[0]||0,to[1],to[2]].map((v,i)=>i?v:-to[0]))
  }
  const casco=lessons.find(l=>l.id==='casco')
  assert.deepEqual(viewsOf(casco,-1).map(v=>v[0]),casco.views.map(v=>-v[0]))
  assert.equal(viewsOf(lessons[0],-1),lessons[0].views)
})
test('Cada lámina señala todos sus términos, con sitio para el dedo y la pieza dibujada',()=>{
  const taught=lessons.filter(l=>l.plate)
  assert.deepEqual(taught.map(l=>l.plate).sort(),Object.keys(plates).sort())
  for(const l of taught){
    const {art,points}=plates[l.plate]
    assert.deepEqual(Object.keys(points).sort(),[...l.terms].sort(),l.id)
    for(const id of l.terms){
      const [x,y]=points[id]
      assert.ok(x>=10&&y>=10&&x<=plateSize[0]-10&&y<=plateSize[1]-10,id)
      assert.match(art,new RegExp('class="[^"]*\\bp-'+id+'"'),id+' no está dibujado')
      for(const o of l.terms)if(o!==id)assert.ok(Math.hypot(points[o][0]-x,points[o][1]-y)>=44,id+' y '+o)
    }
  }
})
test('Las lecciones recorren los siete apartados de la unidad 1, en orden',()=>{
  const order=lessons.map(l=>l.part)
  assert.deepEqual(order,[...order].sort())
  assert.deepEqual([...new Set(order)],Object.keys(parts))
  // What annex II asks for, apart from «roda», «borda» and the rest already on the hulls.
  const names=terms.map(t=>t.name+' '+t.def).join(' ').toLowerCase()
  for(const word of ['crujía','flotación','imbornal','manguerote','tragaluz','quilla','codaste','cuaderna','bao','regala','mamparo','plan','sentina','grifo de fondo','bomba de achique',
    'molinete','barbotén','embrague','freno','grillete de unión','arado','danforth','rezón','virar','filar','a la pendura','a pique','levar','zarpar','clara','libre',
    'caña del timón','rueda','mecha','limera','guardines','pala del timón','eje','bocina','núcleo','capacete','dextrógira','levógira','giro al exterior','palas abatibles',
    'eslora','manga máxima','puntal','franco bordo','calado de proa','calado de popa','calado medio','asiento','desplazamiento','escorar','adrizar','barlovento','sotavento'])
    assert.ok(names.includes(word),word)
})
test('Una sesión pregunta cada término dos veces y repite los fallos hasta acertarlos',()=>{
  for(const lesson of lessons){
    const boat=lesson.boat??'ilca',sitting=drill(lesson,boat,seeded(7))
    assert.deepEqual(sitting.terms,lesson.terms)
    const kinds={}
    let asked=0,missed=false
    while(!sitting.done){
      const q=sitting.current
      asked++
      kinds[q.term+q.kind]=1
      assert.ok(lesson.plate?onPlate(lesson,q.term):anchor(boat,q.term))
      if(q.kind==='name'){
        assert.equal(q.options.length,3)
        assert.equal(new Set(q.options).size,3)
        assert.ok(q.options.includes(q.term))
      }
      // The camera of the question stands on the side of the answer.
      const a=q.view[0]*Math.PI/180,p=anchor(boat,q.term)
      if(!lesson.plate)assert.ok(-Math.sin(a)*p[0]+Math.cos(a)*p[2]>-.35*fleet[boat].beam,lesson.id+' '+q.term+' '+q.view)
      if(!missed){
        missed=true
        const wrong=lesson.terms.find(id=>id!==q.term)
        assert.equal(sitting.answer(wrong),false)
        assert.equal(sitting.progress,0)
      }else assert.equal(sitting.answer(q.term),true)
    }
    assert.equal(Object.keys(kinds).length,lesson.terms.length*2)
    assert.equal(asked,lesson.terms.length*2+1)
    assert.equal(sitting.misses,1)
    assert.equal(sitting.progress,1)
  }
})
test('El progreso se guarda, sobrevive y descarta lo dañado',()=>{
  const store=memory(),marks=progress(store,()=>1000)
  assert.equal(nextLesson(marks.passed).id,'bandas')
  marks.note('proa',true)
  marks.note('proa',false)
  marks.pass('bandas',2)
  marks.pass('bandas',5)
  const again=progress(store)
  assert.deepEqual(again.record,{v:1,terms:{proa:{ok:1,ko:1,at:1000}},lessons:{bandas:{at:1000,best:2}}})
  assert.equal(again.known(),1)
  assert.equal(nextLesson(again.passed).id,'costados')
  for(const bad of ['{','null','[]','{"v":2,"terms":{"proa":{"ok":1,"ko":0,"at":1}}}','{"v":1,"terms":"x","lessons":7}'])
    assert.deepEqual(parse(bad),{v:1,terms:{},lessons:{}})
  assert.deepEqual(parse('{"v":1,"terms":{"proa":{"ok":-1,"ko":0,"at":1},"popa":{"ok":2,"ko":0,"at":5},"mesana":{"ok":1,"ko":0,"at":1}},"lessons":{"bandas":{"at":"ayer","best":0},"vela":{"at":1,"best":0}}}'),
    {v:1,terms:{popa:{ok:2,ko:0,at:5}},lessons:{}})
  // A store that throws must not break the game.
  const broken=progress({getItem(){throw new Error('x')},setItem(){throw new Error('x')}})
  broken.note('popa',true)
  assert.equal(broken.known(),1)
})
test('Dos dispositivos se pueden juntar término a término',()=>{
  const a=parse('{"v":1,"terms":{"proa":{"ok":3,"ko":1,"at":10},"popa":{"ok":1,"ko":0,"at":50}},"lessons":{"bandas":{"at":10,"best":3}}}')
  const b=parse('{"v":1,"terms":{"proa":{"ok":1,"ko":0,"at":90},"popa":{"ok":1,"ko":0,"at":60},"babor":{"ok":1,"ko":0,"at":5}},"lessons":{"bandas":{"at":90,"best":1},"costados":{"at":95,"best":0}}}')
  const both=merge(a,b)
  assert.deepEqual(both,merge(b,a))
  assert.deepEqual(both.terms,{proa:{ok:3,ko:1,at:10},popa:{ok:1,ko:0,at:60},babor:{ok:1,ko:0,at:5}})
  assert.deepEqual(both.lessons,{bandas:{at:90,best:1},costados:{at:95,best:0}})
})
