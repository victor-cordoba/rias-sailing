import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {atlantic,islandSea,nominalSwell,setSwellShare,swellShare} from '../src/swell.ts'
import {riaStarts} from '../src/navigation.ts'
import {areaAt,areas,controlsFor,easeWind,lightFor,nowIn,readReport,seaFor,wordsFor} from '../src/real-weather.ts'

// 29 de diciembre de 2026 en Vigo: amanece hacia las 9:05 y anochece hacia las 18:10.
const hour=h=>Date.parse('2026-12-29T'+String(h).padStart(2,'0')+':00:00+01:00')
const row=(h,kmh,from,sky)=>[hour(h)/1000,kmh,from,sky,12,0,.88,16,13]
const sample=()=>({version:1,made:hour(7)/1000,source:'MeteoGalicia · MeteoSIX',
  hours:[row(12,18.5,243,'SUNNY'),row(13,20.4,250,'PARTLY_CLOUDY'),row(14,55.6,262,'RAIN')],
  tide:[[hour(12)/1000,1.4],[hour(12)/1000+1800,1.1],[hour(13)/1000,.9],[hour(13)/1000+1800,1],[hour(14)/1000,1.3]]})

test('Tiempo real · un parte bien formado se lee y uno dañado se descarta entero',()=>{
  assert.equal(readReport(sample()).hours.length,3)
  assert.equal(readReport(null),undefined)
  assert.equal(readReport({...sample(),version:2}),undefined)
  const broken=sample()
  broken.hours[1][1]='20'
  assert.equal(readReport(broken),undefined)
  const shuffled=sample()
  shuffled.hours.reverse()
  assert.equal(readReport(shuffled),undefined)
  // Un cielo con otra forma no llega a la pantalla.
  const odd=sample()
  odd.hours[0][3]='<b>x</b>'
  assert.equal(readReport(odd).hours[0].sky,null)
})
test('Tiempo real · se toma la hora más cercana y fuera del parte no hay tiempo real',()=>{
  const report=readReport(sample())
  const now=nowIn(report,hour(13)+20*60000)
  assert.ok(Math.abs(now.knots-20.4/1.852)<1e-9)
  assert.equal(now.from,250)
  assert.equal(nowIn(report,hour(16)),undefined)
  assert.equal(nowIn(report,hour(10)),undefined)
})
test('Tiempo real · la marea se interpola y dice si sube o baja',()=>{
  const report=readReport(sample())
  const ebb=nowIn(report,hour(12)+15*60000).tide
  assert.ok(Math.abs(ebb.height-1.25)<1e-9&&!ebb.rising)
  assert.ok(nowIn(report,hour(13)+45*60000).tide.rising)
})
test('Tiempo real · los mandos reciben nudos, rumbo de cinco en cinco y el tope del juego',()=>{
  const report=readReport(sample())
  const calm=controlsFor(nowIn(report,hour(12)),hour(12))
  assert.deepEqual([calm.wind,calm.from,calm.capped],[10,245,false])
  const gale=controlsFor(nowIn(report,hour(14)),hour(14))
  assert.deepEqual([gale.wind,gale.capped],[25,true])
  // Bajamar de 0,9 m: el juego se queda en su orilla normal o un escalón.
  assert.ok(['0','0.4'].includes(controlsFor(nowIn(report,hour(13)),hour(13)).tide))
  assert.equal(controlsFor({...nowIn(report,hour(13)),tide:{height:3.9,rising:true}},hour(13)).tide,'1.2')
  assert.equal(controlsFor({...nowIn(report,hour(13)),from:358},hour(13)).from,0)
})
test('Tiempo real · el cielo sigue al sol de Vigo y al parte',()=>{
  assert.equal(lightFor('SUNNY',hour(3)),'night')
  assert.equal(lightFor('SUNNY',hour(9)+25*60000),'dawn')
  assert.equal(lightFor('SUNNY',hour(12)),'noon')
  assert.equal(lightFor('PARTLY_CLOUDY',hour(16)),'afternoon')
  assert.equal(lightFor('SUNNY',hour(17)+50*60000),'sunset')
  assert.equal(lightFor('RAIN',hour(12)),'mist')
  assert.equal(lightFor('RAIN',hour(3)),'night')
  assert.equal(lightFor('FOG_BANK',hour(12)),'fog')
  assert.equal(lightFor('STORMS',hour(3)),'storm')
  assert.equal(lightFor(null,hour(12)),'noon')
})
test('Tiempo real · la línea de Ajustes cuenta el parte en cristiano',()=>{
  const report=readReport(sample())
  assert.equal(wordsFor(nowIn(report,hour(12)+15*60000)),
    'Viento del oestesuroeste, 10 nudos · Despejado · 12 °C · agua a 13 °C · olas de 0,9 m · marea bajando, 1,3 m en Vigo')
  assert.match(wordsFor({...nowIn(report,hour(12)),knots:.3}),/^Calma · /)
})
test('Tiempo real · la ola del parte sube y baja el mar de fondo, con topes, y 1 es el mar de siempre',()=>{
  const sea=islandSea(()=>-10),spot=[-9000,2000,3.7]
  const still=sea.surface(...spot)
  try{
    setSwellShare(2.2/nominalSwell)
    assert.equal(swellShare(),2)
    const tall=sea.surface(...spot)
    // Solo crece el mar de fondo: el mar corto del viento es el mismo.
    const local=still-sea.exposure(spot[0],spot[1])*atlantic(...spot)
    assert.ok(Math.abs(tall-local-2*(still-local))<1e-9)
    assert.ok(Math.abs(still-local)>.01)
    setSwellShare(9)
    assert.equal(swellShare(),2.5)
    setSwellShare(0)
    assert.equal(swellShare(),.25)
  }finally{setSwellShare(1)}
  assert.equal(sea.surface(...spot),still)
})

// Un parte con zonas: cada una con su viento y su ola.
const zoned=()=>({...sample(),point:[-8.8,42.23],
  tides:{'Vilagarcía':[[hour(12)/1000,2],[hour(12)/1000+1800,2.4]]},
  zones:[
    {id:'cies',point:[-8.95,42.2],port:'Vigo',hours:[[hour(12)/1000,35,278,'RAIN',14,1,5.27,13,14]]},
    {id:'san-simon',point:[-8.645,42.305],port:'Vigo',hours:[[hour(12)/1000,17,272,'CLOUDY',12,0,.15,null,12]]},
    {id:'muros',point:[-9,42.76],port:'Vilagarcía',hours:[[hour(12)/1000,8,171,'CLOUDY',14,0,1.7,null,14]]}
  ]})
test('Tiempo real · los puntos del servidor son las zonas del juego y caben en una petición',async()=>{
  const php=await readFile(new URL('../servidor/tiempo-real.php',import.meta.url),'utf8')
  const points=[...php.matchAll(/^ {4}'([a-z-]+)' => '(-\d\.\d+),(\d\d\.\d+)',$/gm)]
  assert.deepEqual(points.map(p=>p[1]),Object.keys(areas))
  assert.ok(points.length<=20)
  for(const {sea} of Object.values(areas))assert.equal(areas[sea].sea,sea)
  // Cada salida del juego cae en la zona que se espera.
  const rows=sample().hours
  const report=readReport({...sample(),point:[+points[0][2],+points[0][3]],
    zones:points.slice(1).map(([,id,lon,lat])=>({id,point:[+lon,+lat],port:'Vigo',hours:rows}))})
  assert.equal(report.areas.length,points.length)
  const of=name=>{
    const s=riaStarts.find(s=>s.name===name)
    return areaAt(report,s.x,s.z).id
  }
  for(const [name,id] of Object.entries({'Vigo · Náutico':'vigo','Cangas':'vigo','Ante las Cíes':'vigo','Puente de Rande':'san-simon',
    'Atlántico · Faro de Cíes':'cies','Baiona · Monterreal':'baiona','Combarro':'pontevedra','Sanxenxo':'pontevedra','Illa de Ons':'ons',
    'Vilagarcía':'arousa','Rianxo':'arousa','Illa de Sálvora':'salvora','Corrubedo':'corrubedo','Noia · Testal':'muros','Monte Louro':'louro'}))
    assert.equal(of(name),id,name)
})
test('Tiempo real · cada zona tiene su parte, y en la linde no va y viene',()=>{
  const report=readReport(zoned())
  assert.deepEqual(report.areas.map(a=>a.id),['vigo','cies','san-simon','muros'])
  const muros=areaAt(report,-22000,-57000)
  assert.equal(muros.id,'muros')
  assert.match(wordsFor(nowIn(muros,hour(12)),muros.port),/^Viento del sur, 4 nudos · .*marea subiendo, 2,0 m en Vilagarcía$/)
  const [vigo,cies]=report.areas,mid=[(vigo.x+cies.x)/2-300,(vigo.z+cies.z)/2]
  assert.equal(areaAt(report,...mid).id,'cies')
  assert.equal(areaAt(report,...mid,'vigo').id,'vigo')
  assert.equal(areaAt(report,cies.x,cies.z,'vigo').id,'cies')
})
test('Tiempo real · el mar de fondo es el de mar abierto, también desde dentro de la ría',()=>{
  const report=readReport(zoned()),find=id=>report.areas.find(a=>a.id===id)
  assert.equal(seaFor(report,find('san-simon'),hour(12)),5.27)
  // Falta la boca de Muros en este parte: vale la ola de la zona.
  assert.equal(seaFor(report,find('muros'),hour(12)),1.7)
})
test('Tiempo real · un parte antiguo vale en todas partes y una zona dañada lo descarta',()=>{
  const old=readReport(sample())
  assert.deepEqual(old.areas.map(a=>a.id),['vigo'])
  assert.equal(areaAt(old,-22000,-57000).id,'vigo')
  assert.equal(seaFor(old,old.areas[0],hour(12)),.88)
  const broken=zoned()
  broken.zones[1].hours[0][1]=-4
  assert.equal(readReport(broken),undefined)
  assert.equal(readReport({...zoned(),zones:[null]}),undefined)
  // Una zona futura o con un nombre raro se pasa por alto.
  const odd=zoned()
  odd.zones[0].id='constructor'
  odd.zones[1].port='<b>'
  assert.deepEqual(readReport(odd).areas.map(a=>a.id+' '+a.port),['vigo Vigo','san-simon Vigo','muros Vilagarcía'])
})
test('Tiempo real · al cambiar de zona el viento rola poco a poco y por el lado corto',()=>{
  assert.deepEqual(easeWind({wind:16,from:355},{wind:10,from:20}),{wind:15,from:0})
  assert.deepEqual(easeWind({wind:9.5,from:3},{wind:10,from:0}),{wind:10,from:0})
  let air={wind:20,from:280},steps=0
  while(air.wind!==4||air.from!==170){air=easeWind(air,{wind:4,from:170});steps++}
  assert.equal(steps,22)
})
