import test from 'node:test'
import assert from 'node:assert/strict'
import {altitude,apart,azimuth,beyond,courseName,figures,helm,itemIds,key,legs,lessonIds,lessons,merge,parse,polarisSide,progress,sitting,tend,toVec,touched,unfit} from '../src/estrellas.ts'
import {sky} from '../src/estrellas-cielo.ts'
import {nightOf,eveningOf} from '../src/firmament-tour.ts'
import {apparent,defaults,signed,start,step} from '../src/sim.ts'

const questions=lessons.flatMap(l=>l.questions)
const memory=text=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v},get text(){return saved}}}
const moments=[...questions.map(q=>q.utc),...legs.map(l=>l.utc)]

test('La Polar está sobre el norte, a la altura de la latitud, toda la noche',()=>{
  for(const utc of moments)for(let h=0;h<12;h++){
    const p=sky.at('polar',utc+h*3600e3)
    assert.ok(Math.abs(signed(azimuth(p)))<1.3)
    assert.ok(Math.abs(altitude(p)-42.244)<1)
  }
})
test('Todas las preguntas y travesías ocurren de noche cerrada',()=>{
  const ends=[...questions.map(q=>[q.id,q.utc,q.utc+(q.run??0)*3600e3]),...legs.map(l=>[l.id,l.utc,l.utc+2*3600e3])]
  for(const [id,from,to] of ends){
    const night=nightOf(eveningOf(from))
    assert.ok(from>=night.from&&to<=night.to,id)
  }
})
test('Merak y Dubhe llevan a la Polar a cinco veces su distancia',()=>{
  const utc=moments[0],end=beyond(sky.at('merak',utc),sky.at('dubhe',utc),5),polar=sky.at('polar',utc)
  assert.ok(apart(end,polar)<3)
  // Nothing as bright as Polaris stands closer to the end of the line.
  const near=sky.bright(utc).filter(s=>s.magnitude<2.6&&apart(s,end)<8)
  assert.deepEqual(near.map(s=>s.id),['polar'])
})
test('La W se abre hacia la Polar, a unas dos veces su ancho, enfrente del Carro',()=>{
  const utc=moments[0],at=id=>sky.at(id,utc),polar=at('polar'),wide=apart(at('caph'),at('segin'))
  assert.ok(Math.abs(apart(at('navi'),polar)/wide-2)<.25)
  for(const low of ['schedar','ruchbah'])assert.ok(apart(at(low),polar)>apart(at('navi'),polar))
  assert.ok(Math.abs(apart(at('navi'),polar)+apart(polar,at('alioth'))-apart(at('navi'),at('alioth')))<1)
})
test('En cada pregunta de tocar se ven la estrella pedida y las de su dibujo',()=>{
  for(const q of questions){
    if(q.kind!=='toca')continue
    const end=q.utc+(q.run??0)*3600e3
    assert.ok(altitude(sky.at(q.target,end))>12,q.id)
    for(const id of new Set((q.figure?figures[q.figure].lines:[]).flat()))assert.ok(altitude(sky.at(id,end))>12,q.id+' '+id)
    assert.equal(touched(sky,end,sky.at(q.target,end))?.id,q.target)
  }
  // The Plough really is low on the autumn nights of the second lesson.
  const autumn=lessons[1].questions[0].utc
  assert.ok(altitude(sky.at('merak',autumn))<12)
})
test('Un toque lejos de cualquier estrella no elige ninguna',()=>{
  assert.equal(touched(sky,moments[0],toVec(0,-60)),undefined)
})
test('Rumbo y banda de la Polar se corresponden en los ocho rumbos',()=>{
  assert.equal(polarisSide(0),'por la proa')
  assert.equal(polarisSide(90),'por el través de babor')
  assert.equal(polarisSide(180),'por la popa')
  assert.equal(polarisSide(270),'por el través de estribor')
  assert.equal(polarisSide(45),'por la amura de babor')
  assert.equal(polarisSide(225),'por la aleta de estribor')
  assert.equal(courseName(359),'norte')
})
test('Cada pregunta de elegir ofrece tres respuestas distintas y una buena',()=>{
  const places=new Set()
  for(const q of questions){
    if(q.kind!=='elige')continue
    assert.equal(new Set(q.options).size,3,q.id)
    assert.equal(q.options.filter(o=>o===q.answer).length,1,q.id)
    places.add(q.options.indexOf(q.answer))
  }
  assert.ok(places.size>1,'La buena sale siempre en el mismo sitio')
  assert.equal(new Set(itemIds).size,itemIds.length)
})
test('Lo que se cuenta del giro es verdad: 15 grados por hora y deriva al norte',()=>{
  const q=questions.find(q=>q.id==='desvio')
  const stars=sky.bright(q.utc).filter(s=>s.magnitude<2&&Math.abs(signed(azimuth(s)-270))<12&&altitude(s)>12&&altitude(s)<38)
  assert.ok(stars.length)
  for(const s of stars){
    const later=sky.at(s.id,q.utc+3600e3)
    assert.ok(signed(azimuth(later)-azimuth(s))>6,'No se corre al norte')
    assert.ok(later.y<s.y,'No baja')
  }
  // A star on the celestial equator covers the whole 15 degrees.
  const most=Math.max(...sky.bright(q.utc).map(s=>apart(s,sky.at(s.id,q.utc+3600e3))))
  assert.ok(most>14.5&&most<15.1)
  assert.ok(apart(sky.at('polar',q.utc),sky.at('polar',q.utc+4*3600e3))<1.1)
})
test('Un fallo vuelve dos preguntas después y la lección termina',()=>{
  const turn=sitting(lessons[2]),first=turn.current
  assert.equal(turn.answer('nada'),false)
  let seen=0
  for(;!turn.done&&seen<20;seen++)turn.answer(turn.current.kind==='toca'?turn.current.target:turn.current.answer)
  assert.equal(seen,lessons[2].questions.length)
  assert.equal(turn.misses,1)
  assert.equal(turn.progress,1)
  assert.ok(first)
})

/** A student at the tiller who knows only what the screen says and shows. */
function student(leg,{checks=true}={}){
  const run=helm(leg,sky),s=start('j80'),c={...defaults(),from:leg.wind,wind:12}
  s.heading=leg.heading
  let t=0,worst=0,way=0
  const words=new Set()
  while(run.stage!=='fin'&&t<900){
    const text=run.text()
    words.add(run.stage)
    let want
    if(run.stage==='rumbo'||run.stage==='comprueba'){
      if(run.stage==='comprueba'&&!checks)return {run,s,t,worst}
      // Reads the side for Polaris in the order, and turns until she is there.
      const side=['por la proa','por la amura de estribor','por el través de estribor','por la aleta de estribor','por la popa','por la aleta de babor','por el través de babor','por la amura de babor'].findIndex(x=>text.includes(x))
      assert.ok(side>=0,text)
      want=signed(azimuth(sky.at('polar',run.utc))-s.heading-side*45)
    }else if(run.stage==='estrella'){
      const ahead=sky.bright(run.utc).filter(x=>x.magnitude<2.7&&!unfit(x,s.heading))
        .sort((a,b)=>Math.abs(signed(azimuth(a)-s.heading))-Math.abs(signed(azimuth(b)-s.heading)))
      assert.ok(ahead.length,leg.id+': no hay estrella por la proa a la hora '+run.hours)
      assert.equal(run.choose(ahead[0].id,s.heading),undefined)
      want=0
    }else want=run.off(s.heading)
    // Two buttons, as on the screen, and a hand that is not quick.
    if(Math.floor(t*4)!==Math.floor((t-1/60)*4))way=Math.abs(want-s.yaw*.8)<2.5?0:Math.sign(want-s.yaw*.8)
    c.tiller=tend(c.tiller,way)
    c.sheet=Math.max(8,Math.min(88,Math.abs(apparent(s,c).angle)*.48))
    step(s,c,1/60)
    run.update(s.heading,1/60)
    t+=1/60
    if(run.stage==='comprueba')worst=Math.max(worst,Math.abs(signed(s.heading-leg.course)))
  }
  return {run,s,t,worst,words}
}
for(const leg of legs)test('Un alumno que solo obedece el texto hace dos horas al '+courseName(leg.course),()=>{
  const {run,s,t,worst}=student(leg)
  assert.equal(run.stage,'fin','Se queda en '+run.stage+' a los '+Math.round(t)+' s')
  assert.ok(Math.abs(signed(s.heading-leg.course))<8)
  assert.ok(t<240,'Tarda '+Math.round(t)+' s')
  assert.ok(worst>7,'La estrella no le desvía: '+worst.toFixed(1))
})
test('El botón de estribor lleva la proa a estribor',()=>{
  const s=start('j80'),c={...defaults(),from:0}
  s.heading=270
  for(let i=0;i<180;i++){c.tiller=tend(c.tiller,1);step(s,c,1/60)}
  assert.ok(signed(s.heading-270)>8)
})
test('Solo se puede gobernar con una estrella baja y por la proa',()=>{
  assert.match(unfit(toVec(270,60),270),/muy alta/)
  assert.match(unfit(toVec(300,20),270),/lejos de la proa/)
  assert.match(unfit(toVec(270,4),270),/muy baja/)
  assert.equal(unfit(toVec(264,20),270),undefined)
})
test('El tiempo no pasa si se pierde la estrella',()=>{
  const run=helm(legs[0],sky)
  for(let i=0;i<300;i++)run.update(270,1/60)
  const star=sky.bright(run.utc).find(x=>!unfit(x,270))
  run.choose(star.id,270)
  const before=run.utc
  run.update(200,1)
  assert.equal(run.utc,before)
})
test('El progreso se guarda, se junta y descarta lo dañado',()=>{
  const store=memory(),p=progress(store,()=>5)
  p.note('dubhe',false);p.note('dubhe',true);p.pass('carro',2);p.pass('carro',1)
  assert.deepEqual(JSON.parse(store.text),{v:1,items:{dubhe:{ok:1,ko:1,at:5}},lessons:{carro:{at:5,best:1}}})
  assert.equal(progress(store).passed('carro'),true)
  for(const bad of [null,'{','[]','{"v":2}','{"v":1,"items":{"dubhe":{"ok":-1,"ko":0,"at":1},"x":{}},"lessons":{"carro":{"at":"a"}}}'])
    assert.deepEqual(parse(bad),{v:1,items:{},lessons:{}})
  const other={v:1,items:{dubhe:{ok:4,ko:0,at:1}},lessons:{carro:{at:9,best:3},giro:{at:2,best:0}}}
  assert.deepEqual(merge(p.record,other),{v:1,items:{dubhe:{ok:4,ko:0,at:1}},lessons:{carro:{at:9,best:1},giro:{at:2,best:0}}})
  assert.equal(key,'ria-estrellas')
  assert.equal(lessonIds.length,5)
})
