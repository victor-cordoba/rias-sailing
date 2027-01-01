import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {behindLand,landmarks} from '../src/landmarks.ts'
import {beacons} from '../src/beacons.ts'
import {compassHeading,deviation,deviationCard,signedText,toCompass,toTrue,totalOn,variation,variationText} from '../src/magnetic.ts'
import {readSurvey} from '../src/soundings.ts'
import {aboard,clock,compassSheet,along,apart,at,caseIds,coordText,courseText,courseTo,cut,distance,fix,key,lessonIds,lessons,lights,merge,mile,milesText,minute,parse,place,progress,sitting,slack,tideDays,waterOver,waters} from '../src/carta.ts'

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
  assert.equal(by['Faro de Cíes'],'Fl(2) 8s 185m 16M')
  assert.equal(by['Monte Agudo'],'Fl G 5s 24m 5M')
  assert.equal(by['Cabo Vicos'],'Fl(3) R 9s 94m 5M')
  assert.equal(by['Punta Subrido'],'Oc 6s 53m 10M')
  assert.equal(by['A Guía'],'Oc(2+1) 20s 37m 20M')
  assert.equal(by['Cabo Silleiro'],'Fl(2+1) 15s 85m 30M')
  assert.equal(by['Punta Canabal'],'Fl(3) 22s 63m 5M')
  assert.equal(by['Illa Boeiro'],'Fl(2) R 7s 23m 5M')
  assert.equal(by['Punta Robaleira'],'Fl(2) WR 7,5s 29m 10/7M')
  assert.equal(by['Morro de Cangas'],'Fl R 5s 5M')
  for(const half of ['W','E']){
    assert.equal(by['Rande N'+half],'Q R 7m 5M')
    assert.equal(by['Rande S'+half],'Q G 7m 5M')
  }
  assert.equal(by['Museo do Mar'],undefined,'La luz del museo no es oficial')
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
    const a=c.a??(Array.isArray(c.course)?c.course[0]:undefined)
    if(!a)continue
    const end=c.b??(c.a?c.target??along(a,c.course,5000):c.course[1])
    for(let i=0;i<=200;i++)afloat({x:a.x+(end.x-a.x)*i/200,z:a.z+(end.z-a.z)*i/200},c.id)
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
  assert.equal(lessonIds.length,10)
  for(const bad of [null,'','{','[]','{"v":2}','{"v":1,"cases":{"luz-verde":{"ok":-1}},"lessons":{"nada":{"at":1,"best":0}}}'])
    assert.deepEqual(parse(bad),{v:1,cases:{},lessons:{}})
  const both=merge(saved,{v:1,cases:{'luz-verde':{ok:3,ko:0,at:2}},lessons:{simbolos:{at:3,best:0}}})
  assert.deepEqual([both.cases['luz-verde'].ok,both.lessons.simbolos],[3,{at:7,best:0}])
})

// Independent reference, worked out apart with GeographicLib and the meridian
// arc of WGS84: rhumb line distance and course between real coordinates.
const spots={home:[42.25325,-8.87326],cies:[42.214143,-8.914913],vicos:[42.19167,-8.89076],silleiro:[42.1044,-8.8965],guia:[42.25954,-8.70211],agudo:[42.24321,-8.90315]}
const reference=[['home','cies',5540,218.363],['guia','agudo',16689.5,263.76],['guia','silleiro',23555.5,222.982],['vicos','silleiro',9705.2,182.802],['silleiro','home',16644.9,6.624]]
const spot=([lat,lon])=>at(0,lat*60,0,-lon*60)
test('Distancias y rumbos coinciden con la loxodrómica del elipsoide WGS84',()=>{
  for(const [from,to,metres,course] of reference){
    const a=spot(spots[from]),b=spot(spots[to])
    assert.ok(Math.abs(distance(a,b)/metres-1)<.003,from+'-'+to+': '+distance(a,b))
    // The local grid makes east-west some 0.24 % short: up to 0.14° at 45°.
    assert.ok(apart(courseTo(a,b),course)<.15,from+'-'+to+': '+courseTo(a,b))
    // A tenth of a mile and a degree is what the lessons ask for.
    assert.ok(Math.abs(distance(a,b)-metres)<.05*mile)
  }
})
test('Una situación con demoras de referencia cae a menos de una décima de milla',()=>{
  // Seen from Silleiro, the two marks lie on their reference bearings.
  const p=fix(spot(spots.home),6.624,spot(spots.guia),42.982)
  assert.ok(distance(p,spot(spots.silleiro))<.1*mile,String(distance(p,spot(spots.silleiro))))
})
test('Los faros de la carta son los del juego y están donde la ortofoto',()=>{
  for(const [name,key] of [['Cabo Home','home'],['Faro de Cíes','cies'],['Cabo Vicos','vicos'],['Cabo Silleiro','silleiro'],['A Guía','guia'],['Monte Agudo','agudo']])
    assert.ok(distance(place(name),spot(spots[key]))<5,name)
  for(const l of lights){
    const b=beacons.find(b=>b.code===l.code)
    assert.deepEqual([b.x,b.z],[l.x,l.z])
    // Los cuatro postes se apoyan sobre defensas exentas. La prueba de
    // Rande comprueba la posición del vidrio a partir de su propia malla.
    if(['05100','05105','05110','05115'].includes(b.code)){
      assert.equal(height(l.x,l.z),0,l.name)
      assert.equal(b.y,7)
      continue
    }
    if(!['Illa Boeiro','Morro de Cangas'].includes(l.name))assert.ok(height(l.x,l.z)>3,l.name+': '+height(l.x,l.z))
  }
})
test('Declinación, desvío y corrección total con su signo',()=>{
  // NOAA, WMM-2025, 1 January 2027 at 42.22 N 8.80 W.
  assert.equal(variation(),-.8674)
  assert.ok(Math.abs(variation(2029)-(-.8674+2*.16236))<1e-9)
  assert.equal(variation(2050),variation(2030))
  assert.equal(variationText(-.8674),"0° 52' W")
  assert.equal(variationText(1.5),"1° 30' E")
  assert.equal(signedText(-4),'−4°')
  assert.equal(deviation(22),-3);assert.equal(deviation(23),-4);assert.equal(deviation(350),-3);assert.equal(deviation(337),0)
  assert.equal(totalOn(45),-5);assert.equal(totalOn(225),3)
  for(let c=0;c<360;c+=7)for(const [h] of deviationCard)assert.ok(apart(toCompass(toTrue(c,totalOn(h)),totalOn(h)),c)<1e-9)
  for(let r=0;r<360;r+=5)assert.ok(apart(toTrue(compassHeading(r),totalOn(compassHeading(r))),r)<=4,'proa '+r)
})
test('Los ejercicios de aguja dan lo mismo que la cuenta hecha a mano',()=>{
  const by=Object.fromEntries(cases.map(c=>[c.id,c]))
  assert.deepEqual(['declinacion','total','a-verdadero','a-aguja','demora-aguja'].map(id=>by[id].options[0]),["0° 22' W",'−5°','228°','180°','256°'])
  const f=by['fijo-aguja']
  for(const m of f.marks)assert.equal((m.compass+2)%360,m.bearing)
  for(const w of waters){
    const k=compassSheet(w.heading,2027)
    assert.equal(k.total,k.variation+k.deviation)
    assert.equal(toTrue(k.heading,k.total),w.heading)
    assert.equal(k.options.length,3)
    assert.equal(k.options[0],signedText(k.total))
  }
})
const byId=Object.fromEntries(cases.map(c=>[c.id,c]))
test('La estima da lo mismo que la cuenta hecha a mano',()=>{
  const plain=byId['estima-verdadero'],compass=byId['estima-aguja']
  // 5 knots for 30 minutes and 6 knots for 40.
  assert.ok(Math.abs(distance(plain.a,plain.target)/mile-2.5)<1e-9)
  assert.ok(Math.abs(distance(compass.a,compass.target)/mile-4)<1e-9)
  assert.ok(Math.abs(courseTo(compass.a,compass.target)-60)<1e-9)
  // 065° by compass: row of 045°, deviation −4°, variation −1°.
  assert.equal(compass.card,65)
  assert.match(compass.ask,/a las 12:15 con rumbo de aguja 065°, a 6 nudos.*a las 12:55\?/)
  assert.match(compass.why,/= −5°, y 065° − 5° = 060° verdadero/)
  const leg=byId['estima-rumbo']
  assert.match(leg.ask,/184° verdadero y 4,5 M/)
  assert.deepEqual([...leg.options],['182°, 16:45','186°, 16:45','182°, 17:15'])
  assert.equal(clock(9+59.6/60),'10:00')
})
test('La enfilación es la de la carta, con los faros a la vista y la línea por los dos',()=>{
  const lead=byId['fijo-enfilacion'],between=byId['fijo-oposicion'],boat=lead.target
  assert.equal(courseText(lead.marks[0].bearing),'129°')
  assert.ok(apart(courseTo(boat,place('Cabo Home')),courseTo(boat,place('Punta Subrido')))<.01)
  assert.ok(distance(boat,place('Cabo Home'))<distance(boat,place('Punta Subrido')))
  assert.ok(Math.abs(apart(courseTo(between.target,place('Cabo Home')),courseTo(between.target,place('Monteferro')))-180)<.01)
  // The rear light shows to the right of the front one from the right of the line.
  const off=along(boat,lead.marks[0].bearing+90,200)
  assert.ok(courseTo(off,place('Punta Subrido'))>courseTo(off,place('Cabo Home')))
  const seen=(eye,name)=>{const l=landmarks.find(l=>l.name===name),b=beacons.find(b=>b.code===lights.find(l=>l.name===name)?.code);return !behindLand({...eye,y:3},l??{x:b.x,y:b.y,z:b.z},height)}
  for(const c of [lead,between])for(const m of c.marks)for(const name of [m.name,m.lined].filter(Boolean))assert.ok(seen(c.target,name),c.id+': '+name+' tapado')
  assert.equal(byId['total-enfilacion'].options[0],'−3°')
})
test('La sonda suma la marea, y la que asoma se resta',()=>{
  assert.deepEqual(['sonda-pleamar','sonda-bajamar','sonda-seca'].map(id=>byId[id].options[0]),['7,3 m','2,1 m','1,2 m'])
  for(const day of Object.values(tideDays)){
    for(const [i,t] of day.tides.slice(1).entries()){
      const before=day.tides[i]
      assert.notEqual(t.high,before.high)
      assert.ok(Math.abs(t.at-before.at-6.2)<.15,'Entre pleamar y bajamar van unas 6 h 12 min')
      assert.equal(t.height>before.height,t.high)
    }
  }
  const {tides}=tideDays.springs,need=2
  for(const t of tides)assert.equal(waterOver(byId.calado.tide.chart,t.height)>=need,t.high)
  for(const c of cases.filter(c=>c.tide&&c.id!=='calado'))assert.ok(c.ask.includes(clock(tideDays[c.tide.day].tides[c.tide.row].at)),c.id)
})
test('La sonda de San Simón se lee, descubre donde debe y no sale de su ensenada',async()=>{
  const file=await readFile(new URL('../public/geodata/sansimon.bin',import.meta.url))
  const sound=await readSurvey(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))
  // Read from the original 10 m grid at the same places.
  for(const [x,z,depth] of [[6000,-5300,17.6],[7000,-6500,2.7],[8000,-7600,1.8],[8200,-9800,-2.6],[9000,-6000,-0.3]]){const s=sound(x,z);assert.ok(s.measured&&Math.abs(s.depth-depth)<.6,x+' '+z+': '+s.depth)}
  // The tide exercises quote the figure printed on the chart at that place.
  for(const c of cases.filter(c=>c.tide||c.figure)){const s=sound(c.spot.x,c.spot.z);assert.ok(s.measured&&Math.abs(s.depth-(c.tide?.chart??c.figure))<1e-9,c.id+': '+s.depth);afloat(c.spot,c.id)}
  assert.equal(sound(-8200,1500),undefined)
  assert.equal(sound(5290,-12090),undefined)
  await assert.rejects(readSurvey(new ArrayBuffer(9)))
})
