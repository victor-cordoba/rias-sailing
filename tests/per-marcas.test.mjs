import test from 'node:test'
import assert from 'node:assert/strict'
import {caseIds,drawn,key,lessonOf,lessons,merge,parse,progress,sitting} from '../src/per-marcas.ts'
import {lasts,notes,span,words} from '../src/per-pito.ts'

const seeded=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647
const memory=text=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v},get text(){return saved}}}
const all=lessons.flatMap(l=>l.cases)
const q=id=>all.find(c=>c.id===id)

test('Tres lecciones con tres opciones distintas por pregunta, y la buena entre ellas',()=>{
  assert.deepEqual(lessons.map(l=>[l.id,l.cases.length]),[['marcas',8],['pitadas',8],['niebla',7]])
  assert.equal(new Set(caseIds).size,23)
  for(const c of all){
    assert.equal(new Set(c.options).size,3,c.id)
    assert.ok(c.options.includes(c.right),c.id)
    assert.match(c.cite,/^Regla (2[4-8]|3[0-5])( |$)/,c.id)
    assert.ok(c.why.length&&c.why.every(w=>w.endsWith('.')),c.id)
    assert.ok(!/[«.]$/.test(c.quote),c.id)
  }
  assert.equal(lessonOf('nada'),undefined)
})
test('Cada marca es la que manda el RIPA (reglas 24 a 30)',()=>{
  const hoists={fondeado:['bola'],singobierno:['bola','bola'],varado:['bola','bola','bola'],restringida:['bola','bicono','bola'],
    calado:['cilindro'],pesca:['conos'],motorsailer:['cono-abajo'],remolque:['bicono']}
  for(const [id,hoist] of Object.entries(hoists))assert.deepEqual(q('marca-'+id).hoist,hoist,id)
  assert.ok(q('marca-remolque').tow)
  // En la niebla, quien está fondeado o varado lleva además su marca.
  assert.deepEqual(q('niebla-fondeado').hoist,hoists.fondeado)
  assert.deepEqual(q('niebla-varado').hoist,hoists.varado)
})
test('Las pitadas son las de las reglas 34 y 35',()=>{
  const signals={'pito-estribor':'c','pito-babor':'cc','pito-atras':'ccc','pito-duda':'rrrrr','pito-paso-estribor':'LLc','pito-paso-babor':'LLcc',
    'pito-conforme':'LcLc','pito-recodo':'L','niebla-motor':'L','niebla-parado':'LL','niebla-vela':'Lcc','niebla-remolcado':'Lccc',
    'niebla-fondeado':'b','niebla-varado':'gggbggg','niebla-practico':'cccc'}
  assert.deepEqual(Object.fromEntries(all.filter(c=>c.signal).map(c=>[c.id,c.signal])),signals)
  // Cada uno hace lo que dice su pitada.
  assert.deepEqual(['estribor','babor','atras'].map(id=>q('pito-'+id).move),['estribor','babor','atras'])
  for(const id of ['parado','fondeado','varado'])assert.equal(q('niebla-'+id).move,'quieto')
})
test('La corta dura un segundo y la larga de cuatro a seis (regla 32)',()=>{
  for(const c of all.filter(c=>c.signal)){
    const list=notes(c.signal)
    for(const [i,n] of list.entries()){
      if(n.kind==='larga')assert.ok(n.long>=4&&n.long<=6,c.id)
      if(n.kind==='corta')assert.ok(n.long<=1,c.id)
      if(n.kind==='repique')assert.equal(n.long,5)
      if(i)assert.ok(n.at>list[i-1].at+list[i-1].long,c.id+' no se pisan')
    }
    assert.ok(lasts(c.signal)<=span,c.id+' cabe en la banda')
  }
  const [a,b]=notes('LL')
  assert.equal(b.at-a.at-a.long,2)
})
test('Las señales se cuentan con palabras y las marcas se dibujan una bajo otra',()=>{
  assert.equal(words('Lcc'),'una larga y dos cortas')
  assert.equal(words('LcLc'),'una larga, una corta, una larga y una corta')
  assert.equal(words('rrrrr'),'cinco cortas y rápidas')
  assert.equal(words('gggbggg'),'tres campanadas, repique de campana y tres campanadas')
  const one=drawn(['bola']),three=drawn(['bola','bicono','bola'])
  assert.equal(one.height,20)
  assert.equal(three.body.match(/<g /g).length,3)
  assert.ok(three.height>3*one.height)
})
test('Lo que se falla vuelve a salir hasta acertarlo',()=>{
  const s=sitting(lessons[0],seeded(5)),first=s.current
  assert.equal(s.answer('otra cosa'),false)
  let turns=0,back=false
  while(s.current&&turns++<20){
    if(s.current===first)back=true
    assert.deepEqual([...s.choices(s.current)].sort(),[...s.current.options].sort())
    assert.equal(s.answer(s.current.right),true)
  }
  assert.ok(back)
  assert.equal(turns,8)
  assert.deepEqual([s.misses,s.progress],[1,1])
})
test('El progreso se guarda, se limpia si está dañado y se junta',()=>{
  const store=memory(),marks=progress(store,()=>1000)
  marks.note('marca-varado',true)
  marks.note('marca-varado',false)
  marks.pass('marcas',3)
  marks.pass('marcas',1)
  assert.equal(marks.known(),1)
  assert.deepEqual(parse(store.text),{v:1,cases:{'marca-varado':{ok:1,ko:1,at:1000}},lessons:{marcas:{at:1000,best:1}}})
  const empty={v:1,cases:{},lessons:{}}
  for(const bad of [null,'no','{"v":2}','{"v":1,"cases":null,"lessons":null}','{"v":1,"cases":{"marca-varado":{"ok":-1,"ko":0,"at":1},"x":{"ok":1,"ko":0,"at":1}}}'])assert.deepEqual(parse(bad),empty)
  const joined=merge(marks.record,{v:1,cases:{'marca-varado':{ok:4,ko:0,at:5}},lessons:{marcas:{at:2000,best:2},niebla:{at:7,best:0}}})
  assert.deepEqual(joined.cases['marca-varado'],{ok:4,ko:0,at:5})
  assert.deepEqual(joined.lessons,{marcas:{at:2000,best:1},niebla:{at:7,best:0}})
  assert.equal(key,'ria-per-marcas')
})
