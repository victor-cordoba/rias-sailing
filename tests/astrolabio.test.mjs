import test from 'node:test'
import assert from 'node:assert/strict'
import {angle,facts,key,latitude,lean,lessons,limit,merge,miles,parse,pendulum,points,printed,progress,sitting,slip} from '../src/astrolabio.ts'
import {altitude,around} from '../src/astrolabio-cielo.ts'

const sights=lessons.flatMap(l=>l.sights)
const memory=text=>{let saved=text;return {getItem:()=>saved??null,setItem:(_,v)=>{saved=v},get text(){return saved}}}

test('Con la altura exacta, el método da la latitud con 1 milla como mucho de redondeo',()=>{
  for(const s of sights){
    const f=facts(s),off=miles(latitude(s.body,f.height,printed(f.shift),printed(f.air)),s.at.lat)
    assert.ok(off<=1,s.id+': '+off)
  }
})
// Observatorio Naval de EE. UU., aa.usno.navy.mil/api/celnav, consultado el
// 31-12-2026: altura calculada, declinación y refracción para la hora y el lugar de cada medida.
const usno={'sol-abril':[59.336616,11.546636,.00993],'sol-noviembre':[30.6332,-17.156781,.028162],'polar-enero':[42.80841,89.382887,.017872],
  'polar-junio':[41.647199,89.375367,.018612],'sol-agosto':[65.778387,17.988392,.007546],'sol-febrero':[35.144292,-12.645675,.023714],
  'polar-diciembre':[42.825769,89.383462,.017862],'polar-julio':[41.769275,89.374616,.018533],'sur-lisboa':[69.457471,18.157481,.006294],
  ouessant:[49.021563,89.383364,.01439],canarias:[39.178369,-22.721629,.020498]}
test('Alturas, declinaciones y correcciones coinciden con el Observatorio Naval a medio minuto',()=>{
  for(const s of sights){
    const f=facts(s),[height,dec,air]=usno[s.id],near=(a,b,what)=>assert.ok(Math.abs(a-b)*60<.5,s.id+' '+what+': '+((a-b)*60).toFixed(2)+' minutos')
    near(f.height,height+air,'altura')
    near(f.air,air,'refracción')
    if(s.body==='sol')near(f.shift,dec,'declinación')
    else near(f.shift,s.at.lat-height,'corrección')
  }
})
test('El Sol se mide en lo más alto del día y al sur; la Polar, de noche cerrada',()=>{
  for(const s of sights){
    if(s.body==='sol'){
      const top=altitude('sol',s.utc,s.at)
      for(const m of [-20,-5,5,20])assert.ok(altitude('sol',s.utc+m*60000,s.at)<top,s.id)
      assert.ok(s.at.lat>facts(s).shift,s.id+' tendría el Sol al norte')
    }else assert.ok(altitude('sol',s.utc,s.at)<-15,s.id)
  }
})
test('La corrección de la Polar se ve: entre 20 y 40 minutos, y en las dos direcciones',()=>{
  for(const l of lessons.filter(l=>l.id.startsWith('polar'))){
    const shifts=l.sights.map(s=>facts(s).shift*60)
    for(const m of shifts)assert.ok(Math.abs(m)>20&&Math.abs(m)<40,l.id+' '+m)
    assert.ok(shifts.some(m=>m>0)&&shifts.some(m=>m<0),l.id)
  }
})
test('Cada prueba del Sol trae un día con declinación norte y otro con sur',()=>{
  for(const id of ['sol-calma','sol-marejada']){
    const shifts=lessons.find(l=>l.id===id).sights.map(s=>facts(s).shift)
    assert.ok(shifts.some(d=>d>5)&&shifts.some(d=>d<-5),id)
  }
})
test('Casiopea está del mismo lado que la Polar, como dice el dibujo',()=>{
  for(const s of sights.filter(s=>s.body==='polar')){
    const w=around(s.utc,s.at,50).find(q=>q.id==='navi'||q.id==='schedar'||q.id==='caph')
    assert.ok(w,'Falta Casiopea')
    assert.equal(Math.sign(w.y),-Math.sign(facts(s).shift),s.id)
  }
})
test('El astrolabio oscila alrededor de la plomada y más con marejada',()=>{
  let before=0
  for(const roll of [1.2,7,9]){
    const p=pendulum(roll)
    p.release()
    let most=0,sum=0,n=0
    for(let i=0;i<7200;i++){
      p.step(1/60)
      if(p.t<10)continue
      most=Math.max(most,Math.abs(p.swing));sum+=p.swing;n++
    }
    assert.ok(Math.abs(sum/n)<.1,'El centro del vaivén no es la vertical')
    assert.ok(most>before&&most<5.5,roll+': '+most)
    before=most
  }
  assert.ok(Math.abs(lean(3,7))<=7)
})
test('El péndulo da lo mismo a 60 y a 10 fotogramas por segundo',()=>{
  const a=pendulum(7),b=pendulum(7)
  a.release();b.release()
  for(let i=0;i<600;i++)a.step(1/60)
  for(let i=0;i<100;i++)b.step(1/10)
  assert.ok(Math.abs(a.swing-b.swing)<.06)
})
test('La puntuación baja con el error y repite lo que pasa del límite',()=>{
  assert.equal(points(0),100)
  assert.equal(points(limit),50)
  assert.ok(points(10)>points(30))
  const l=lessons[0],go=sitting(l),lat=l.sights[0].at.lat
  assert.equal(go.close(lat+2).ok,false)
  assert.equal(go.current.id,l.sights[0].id)
  go.wrong()
  assert.equal(go.close(lat).got,100-2*slip)
  assert.equal(go.close(lat).got,100)
  assert.ok(go.done)
  assert.equal(go.score,100-slip)
})
test('Los ángulos se escriben en grados y minutos',()=>{
  assert.equal(angle(42.21),'42° 13′')
  assert.equal(angle(-.6),'−0° 36′')
  assert.equal(angle(41.9999),'42° 00′')
})
test('El progreso se guarda, guarda lo mejor y descarta lo dañado',()=>{
  const store=memory(),p=progress(store,()=>5)
  p.pass('sol-calma',80)
  p.pass('sol-calma',60)
  assert.equal(progress(store).best('sol-calma'),80)
  assert.equal(JSON.parse(store.text).v,1)
  assert.equal(key,'ria-astrolabio')
  assert.deepEqual(parse('{"v":1,"lessons":{"sol-calma":{"at":1,"best":900},"otra":{"at":1,"best":5}}}').lessons,{})
  assert.deepEqual(parse('roto').lessons,{})
  const m=merge(parse('{"v":1,"lessons":{"travesia":{"at":1,"best":70}}}'),parse('{"v":1,"lessons":{"travesia":{"at":9,"best":60}}}'))
  assert.deepEqual(m.lessons.travesia,{at:9,best:70})
})
