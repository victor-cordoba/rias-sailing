import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sightFrame,visualFix,chartMark} from '../src/chart-sight.ts'
import {landmarks} from '../src/landmarks.ts'
import {starts} from '../src/navigation.ts'

test('Demoras de paisaje · perfiles de Cíes desde la boca',()=>{
  const boat=starts.find(s=>s.name==='Boca de la ría')
  for(const [name,degrees,miles] of [['Monteagudo',278,5.09],['Illa do Faro',257,5.29],['San Martiño',243,4.93]]){
    const p=landmarks.find(l=>l.name===name)
    const {bearing,range}=visualFix(boat,p)
    assert.equal(Math.round(bearing),degrees)
    assert.ok(Math.abs(range/1852-miles)<.01)
  }
})

test('Carta · barco y referencia caben al abrir sin cambiar la marca',()=>{
  for(const boat of starts)for(const ref of landmarks)for(const [w,h] of [[360,490],[680,96],[854,515]]){
    const {center,zoom}=sightFrame(boat,ref,w,h)
    const scale=18520/(Math.min(w,h)*2**zoom)
    for(const p of [boat,ref]){
      assert.ok(Math.abs(p.x-center.x)/scale<=w/2-20)
      assert.ok(Math.abs(p.z-center.z)/scale<=h/2-20)
    }
  }
  assert.equal(sightFrame(landmarks[0],landmarks[0],350,400).zoom,5)
})

test('Una marca próxima muestra metros y en el centro no inventa demora',()=>{
  assert.equal(chartMark(0,0),'Marca · 0 m · Demora —')
  assert.equal(chartMark(.32,.25),'Marca · 0 m · Demora —')
  assert.equal(chartMark(3,0),'Marca · 3 m · Demora 090°')
  assert.equal(chartMark(-124,0),'Marca · 124 m · Demora 270°')
  assert.equal(chartMark(0,-185.2),'Marca · 0,10 M · Demora 000°')
  assert.equal(chartMark(0,1852),'Marca · 1,00 M · Demora 180°')
})
