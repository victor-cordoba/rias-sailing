import test from 'node:test'
import assert from 'node:assert/strict'
import {atlantic,islandSea,nominalSwell,setSwellShare,swellShare} from '../src/swell.ts'
import {controlsFor,lightFor,nowIn,readReport,wordsFor} from '../src/real-weather.ts'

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
