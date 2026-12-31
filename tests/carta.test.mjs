import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {behindLand,landmarks} from '../src/landmarks.ts'
import {aboard,along,apart,at,caseIds,coordText,courseText,courseTo,cut,distance,fix,key,lessonIds,lessons,lights,merge,mile,milesText,minute,parse,place,progress,sitting,slack,waters} from '../src/carta.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),(await Promise.all(['harbours','cies','alcabre','toralla','baiona','cabos'].map(read))).join('\n'))
const memory=text=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v},get text(){return saved}}}
const cases=lessons.flatMap(l=>l.cases)
const afloat=(p,what)=>assert.equal(height(p.x,p.z),0,what+' cae en tierra')

test('Coordenadas de ida y vuelta, con el paso de minutos bien escrito',()=>{
  assert.equal(coordText({x:0,z:0}),"42° 14,6' N · 008° 43,7' W")
  assert.equal(coordText(at(42,12.2,8,50.4)),"42° 12,2' N · 008° 50,4' W")
  assert.equal(coordText(at(42,59.98,8,59.99)),"43° 00,0' N · 009° 00,0' W")
})
test('Un minuto de latitud es una milla y el de longitud mide menos',()=>{
  assert.ok(Math.abs(minute.lat-mile)<3)
  assert.ok(Math.abs(minute.lon/minute.lat-Math.cos(42.244*Math.PI/180))<1e-9)
  assert.equal(milesText(distance(at(42,10,8,50),at(42,13,8,50))),'3,0 M')
})
test('Rumbos desde el norte y en el sentido del reloj',()=>{
  const o={x:0,z:0}
  for(const [p,c] of [[{x:0,z:-1},0],[{x:1,z:0},90],[{x:0,z:1},180],[{x:-1,z:0},270]])assert.equal(courseTo(o,p),c)
  assert.equal(courseText(359.7),'000°')
  assert.equal(apart(355,5),10)
  assert.equal(cut(256,76),0)
  assert.ok(Math.abs(courseTo(o,along(o,245,900))-245)<1e-9)
})
test('Dos demoras se cruzan donde está el barco, y dos paralelas no dan situación',()=>{
  const boat={x:-8200,z:1500},a=place('Faro de Cíes'),b=place('Torre de Toralla')
  assert.ok(distance(fix(a,courseTo(boat,a),b,courseTo(boat,b)),boat)<1e-6)
  assert.equal(fix(a,256,b,76),undefined)
})
test('Los faros llevan su característica como en una carta',()=>{
  const by=Object.fromEntries(lights.map(l=>[l.name,l.text]))
  assert.equal(by['Faro de Cíes'],'Fl(2) 8s 185m')
  assert.equal(by['Monte Agudo'],'Fl G 5s 24m')
  assert.equal(by['Cabo Vicos'],'Fl(3) R 9s 94m')
  assert.equal(by['Punta Subrido'],'Oc 6s 53m')
  assert.equal(by['A Guía'],'Oc(2+1) 20s 37m')
  assert.equal(by['Cabo Silleiro'],'Fl(2+1) 15s 85m')
  assert.equal(by['Museo do Mar'],'F 18m')
})
test('Cada ejercicio tiene una sola respuesta buena y explicación',()=>{
  assert.equal(new Set(caseIds).size,caseIds.length)
  for(const c of cases){
    assert.ok(c.why.endsWith('.'),c.id)
    if(c.options)assert.equal(new Set(c.options).size,c.options.length,c.id)
    if(c.kind==='tap'){
      const text=lights.find(l=>l.name===c.light).text
      assert.equal(lights.filter(l=>l.text===text).length,1,c.id)
      assert.ok(c.why.includes(text.split(' ')[0]),c.id)
    }
    if(c.kind==='distance')assert.equal(c.options[0],milesText(distance(place(c.from),place(c.to))),c.id)
    if(c.kind==='measure')assert.equal(c.options[0],courseText(courseTo(c.a,c.b)))
  }
})
test('Los puntos y las derrotas de los ejercicios van por el agua',()=>{
  for(const c of cases){
    if(c.target)afloat(c.target,c.id)
    if(c.kind!=='measure'&&c.kind!=='trace')continue
    const end=c.b??along(c.a,c.course,5000)
    for(let i=0;i<=200;i++)afloat({x:c.a.x+(end.x-c.a.x)*i/200,z:c.a.z+(end.z-c.a.z)*i/200},c.id)
  }
})
test('Las demoras redondeadas al grado siguen dando la situación por buena',()=>{
  for(const c of cases.filter(c=>c.kind==='fix')){
    const [a,b]=c.marks,p=fix(place(a.name),a.bearing,place(b.name),b.bearing)
    assert.ok(distance(p,c.target)<slack.fix/2,c.id)
    assert.ok(cut(a.bearing,b.bearing)>45,c.id+': corte pobre')
  }
})
test('A bordo se ven los tres puntos por encima de la tierra y cualquier pareja sitúa',()=>{
  for(const w of waters){
    // Up to four minutes of sailing before the second bearing.
    for(let m=0;m<=600;m+=50)afloat(along(w,w.heading,m),w.id)
    for(const name of aboard.marks)
      assert.ok(!behindLand({...w,y:3},landmarks.find(l=>l.name===name),height),w.id+': '+name+' tapado')
    const bearings=aboard.marks.map(name=>({at:place(name),b:courseTo(w,place(name))}))
    for(const [i,p] of bearings.entries())for(const q of bearings.slice(i+1)){
      assert.ok(cut(p.b,q.b)>35,w.id)
      // One degree off in both, in opposite senses, still passes.
      assert.ok(distance(fix(p.at,p.b+1,q.at,q.b-1),w)<slack.aboard,w.id)
    }
  }
})
test('Un fallo vuelve a salir hasta acertarlo',()=>{
  const list=lessons[1].cases,s=sitting(list)
  const first=s.current.id
  s.answer(false)
  assert.notEqual(s.current.id,first)
  let n=0
  while(!s.done&&n++<20)s.answer(true)
  assert.equal(n,list.length)
  assert.equal(s.misses,1)
  assert.equal(s.progress,1)
})
test('El progreso se guarda, se lee con cuidado y se junta con otro',()=>{
  const store=memory(),p=progress(store,()=>7)
  p.note('luz-verde',false);p.note('luz-verde',true);p.pass('simbolos',2);p.pass('simbolos',1)
  const saved=JSON.parse(store.text)
  assert.deepEqual(saved,{v:1,cases:{'luz-verde':{ok:1,ko:1,at:7}},lessons:{simbolos:{at:7,best:1}}})
  assert.equal(key,'ria-per-carta')
  assert.ok(progress(memory(store.text)).passed('simbolos'))
  assert.equal(lessonIds.length,6)
  for(const bad of [null,'','{','[]','{"v":2}','{"v":1,"cases":{"luz-verde":{"ok":-1}},"lessons":{"nada":{"at":1,"best":0}}}'])
    assert.deepEqual(parse(bad),{v:1,cases:{},lessons:{}})
  const both=merge(saved,{v:1,cases:{'luz-verde':{ok:3,ko:0,at:2}},lessons:{simbolos:{at:3,best:0}}})
  assert.deepEqual([both.cases['luz-verde'].ok,both.lessons.simbolos],[3,{at:7,best:0}])
})
