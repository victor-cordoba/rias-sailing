import test from 'node:test'
import assert from 'node:assert/strict'
import {airmass,compass,constellationOf,constellations,moonAt,planetAt,planets,refraction,seenMagnitude,star,starAt,starColour,stars,sunAt,vigo} from '../src/firmament.ts'

import {glint} from '../src/stars.ts'

const rad=Math.PI/180
/** Degrees between a computed direction and an azimuth and altitude. */
const apart=(v,azimuth,altitude)=>Math.acos(Math.min(1,v.x*Math.cos(altitude*rad)*Math.sin(azimuth*rad)
  +v.y*Math.sin(altitude*rad)-v.z*Math.cos(altitude*rad)*Math.cos(azimuth*rad)))/rad
// Azimuth and altitude without refraction from 42.244 N 8.728 W, asked to JPL
// Horizons (https://ssd.jpl.nasa.gov/horizons/) on 31 December 2026.
const horizons=[
  ['sol','2026-08-12T18:28Z',279.13,12.05],
  ['sol','2026-12-31T22:00Z',287.75,-52.06],
  ['sol','2027-03-20T05:30Z',77.77,-13.49],
  ['sol','2028-07-01T00:15Z',353.98,-24.45],
  ['luna','2026-08-12T18:28Z',279.16,12.06],
  ['luna','2026-12-31T22:00Z',63.75,-44.67],
  ['luna','2027-03-20T05:30Z',284.31,-0.82],
  ['luna','2028-07-01T00:15Z',244.23,2.75],
  ['venus','2026-08-12T18:28Z',233.25,29.15],
  ['venus','2026-12-31T22:00Z',20.17,-61.83],
  ['venus','2027-03-20T05:30Z',111.4,1.92],
  ['venus','2028-07-01T00:15Z',33.09,-24.04],
  ['marte','2026-08-12T18:28Z',321.32,-13.73],
  ['marte','2026-12-31T22:00Z',74.55,-0.7],
  ['marte','2027-03-20T05:30Z',293.55,0.73],
  ['marte','2028-07-01T00:15Z',19.31,-22.37],
  ['jupiter','2026-08-12T18:28Z',288.48,6.98],
  ['jupiter','2026-12-31T22:00Z',81.57,10.98],
  ['jupiter','2027-03-20T05:30Z',295.98,-3.41],
  ['jupiter','2028-07-01T00:15Z',282.05,-6.01],
  ['saturno','2026-08-12T18:28Z',44.15,-34.41],
  ['saturno','2026-12-31T22:00Z',243.91,27.24],
  ['saturno','2027-03-20T05:30Z',62.97,-21.29],
  ['saturno','2028-07-01T00:15Z',58.04,-14.38],
  ['mercurio','2026-08-12T18:28Z',292.26,4.73],
  ['mercurio','2026-12-31T22:00Z',285.87,-53.42],
  ['mercurio','2027-03-20T05:30Z',103.48,-3.09],
  ['mercurio','2028-07-01T00:15Z',17.86,-25.42],
]
// The same from Hipparcos positions and proper motions with Astropy 8.0.3.
const astropy=[
  ['polar','2026-08-12T18:28Z',0.04,41.62],
  ['polar','2026-12-31T22:00Z',359.79,42.84],
  ['polar','2027-03-20T05:30Z',0.35,41.68],
  ['polar','2028-07-01T00:15Z',0.61,41.82],
  ['sirio','2026-08-12T18:28Z',283.56,-39.0],
  ['sirio','2026-12-31T22:00Z',138.96,20.45],
  ['sirio','2027-03-20T05:30Z',305.34,-53.7],
  ['sirio','2028-07-01T00:15Z',344.68,-63.82],
  ['vega','2026-08-12T18:28Z',77.98,52.41],
  ['vega','2026-12-31T22:00Z',331.42,-1.96],
  ['vega','2027-03-20T05:30Z',89.69,68.42],
  ['vega','2028-07-01T00:15Z',131.18,84.95],
  ['arturo','2026-08-12T18:28Z',213.83,63.44],
  ['arturo','2026-12-31T22:00Z',28.36,-23.7],
  ['arturo','2027-03-20T05:30Z',245.01,51.05],
  ['arturo','2028-07-01T00:15Z',264.93,34.43],
  ['dubhe','2026-08-12T18:28Z',320.07,48.62],
  ['dubhe','2026-12-31T22:00Z',32.13,30.12],
  ['dubhe','2027-03-20T05:30Z',322.75,38.5],
  ['dubhe','2028-07-01T00:15Z',328.98,28.76],
  ['antares','2026-08-12T18:28Z',162.71,19.22],
  ['antares','2026-12-31T22:00Z',340.32,-73.46],
  ['antares','2027-03-20T05:30Z',183.38,21.19],
  ['antares','2028-07-01T00:15Z',204.96,16.94],
  ['schedar','2026-08-12T18:28Z',20.88,14.22],
  ['schedar','2026-12-31T22:00Z',312.15,54.8],
  ['schedar','2027-03-20T05:30Z',30.97,21.31],
  ['schedar','2028-07-01T00:15Z',39.75,31.32],
]
test('Firmamento · Sol, Luna y planetas donde los pone la NASA',()=>{
  for(const [body,when,azimuth,altitude] of horizons){
    const utc=Date.parse(when),v=body==='sol'?sunAt(utc):body==='luna'?moonAt(utc):planetAt(body,utc)
    assert.ok(apart(v,azimuth,altitude)<(body==='saturno'?.1:.05),body+' '+when)
    assert.ok(Math.abs(Math.hypot(v.x,v.y,v.z)-1)<1e-9)
  }
})
test('Firmamento · las estrellas, a menos de dos minutos y medio de Astropy',()=>{
  for(const [id,when,azimuth,altitude] of astropy)
    assert.ok(apart(starAt(id,Date.parse(when)),azimuth,altitude)<.04,id+' '+when)
})
test('Firmamento · fases de la Luna',()=>{
  assert.equal(moonAt(Date.UTC(2026,7,12,18,28)).phase,'Luna nueva')
  assert.equal(moonAt(Date.UTC(2026,8,26,20,30)).phase,'Luna llena')
  const now=moonAt(Date.UTC(2026,11,31,22))
  assert.ok(Math.abs(now.lit-.381)<.01&&!now.waxing)
})
test('Firmamento · la Polar da la latitud y apenas se mueve en toda la noche',()=>{
  for(const lat of [28.1,42.244,60])for(let h=0;h<24;h+=3){
    const p=starAt('polar',Date.UTC(2027,5,1,h),lat,vigo[1])
    assert.ok(Math.abs(p.altitude-lat)<.7)
    assert.ok(Math.min(p.azimuth,360-p.azimuth)<1.4)
  }
})
test('Firmamento · catálogo y figuras completos, con ids estables',()=>{
  assert.equal(new Set(stars.map(s=>s.id)).size,stars.length)
  assert.ok(stars.length>1300&&stars.every((s,i)=>!i||s.magnitude>=stars[i-1].magnitude))
  assert.equal(stars[0].id,'sirio')
  for(const id of ['polar','dubhe','merak','phecda','megrez','alioth','mizar','alkaid','kochab','caph','schedar','navi','ruchbah','segin'])
    assert.ok(star(id).named)
  // Ten of the 57 stars of the Almanac never rise over Vigo.
  assert.equal(stars.filter(s=>s.almanac).length,47)
  assert.equal(constellations.length,60)
  for(const c of constellations){
    assert.ok(c.name!==c.latin||c.id==='leo',c.id)
    for(const line of c.lines)assert.ok(line.length>1&&line.every(star))
  }
  assert.equal(constellationOf('dubhe').name,'Osa Mayor')
  assert.equal(constellationOf('polar').name,'Osa Menor')
  assert.throws(()=>star('nada'))
})
test('Firmamento · las guardas del Carro apuntan a la Polar',()=>{
  const at=id=>starAt(id,Date.UTC(2027,2,1,22)),a=at('merak'),b=at('dubhe'),p=at('polar')
  const u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[p.x-b.x,p.y-b.y,p.z-b.z]
  const dot=u.reduce((n,c,i)=>n+c*v[i],0)/Math.hypot(...u)/Math.hypot(...v)
  assert.ok(dot>.93)
  assert.ok(Math.abs(Math.hypot(...v)/Math.hypot(...u)-5.3)<.4)
})
test('Firmamento · refracción y rumbos',()=>{
  assert.ok(Math.abs(refraction(0)*60-28.9)<1&&Math.abs(refraction(45)*60-1)<.05)
  assert.deepEqual([0,44,181,359].map(compass),['N','NE','S','N'])
  assert.equal(planets.length,5)
})
// Visual magnitudes from the centre of the Earth, asked to JPL Horizons on 31
// December 2026: 12-8-2026 18:28, 31-12-2026 22:00, 20-2-2027 0:00,
// 18-10-2027 4:00, 1-7-2028 0:15 and 24-12-2032 0:00.
const moments=['2026-08-12T18:28Z','2026-12-31T22:00Z','2027-02-20T00:00Z','2027-10-18T04:00Z','2028-07-01T00:15Z','2032-12-24T00:00Z']
const brightness={
  mercurio:[-1.029,-1.293,4.985,5.232,.079,-.643],
  venus:[-4.405,-4.566,-4.131,-3.889,-4.714,-4.375],
  marte:[1.268,-.151,-1.341,1.352,1.496,1.399],
  jupiter:[-1.785,-2.408,-2.547,-1.754,-1.879,-1.995],
  saturno:[.572,.732,.794,.088,.444,-.536]}
test('Firmamento · los planetas brillan lo que dice la NASA, anillos incluidos',()=>{
  for(const [id,list] of Object.entries(brightness))list.forEach((m,i)=>
    assert.ok(Math.abs(planetAt(id,Date.parse(moments[i])).magnitude-m)<(id==='marte'?.1:.02),id+' '+moments[i]))
})
test('Firmamento · cinco magnitudes son cien veces más luz en la pantalla',()=>{
  const flux=m=>{const {light,size}=glint(m);return light*size*size}
  for(const m of [-4.4,-1.44,0,2])assert.ok(Math.abs(flux(m)/flux(m+5)-100)<1e-6)
})
test('Firmamento · el aire apaga las estrellas bajas y enrojece las frías',()=>{
  assert.ok(Math.abs(airmass(90)-1)<.001&&Math.abs(airmass(30)-2)<.03&&Math.abs(airmass(0)-40)<.1)
  // A star of the first magnitude five degrees up looks like one of the third.
  assert.ok(Math.abs(seenMagnitude(1,5)-3.3)<.1&&Math.abs(seenMagnitude(1,60)-1)<.05)
  const [rigel,sun,antares]=[-.03,.65,1.87].map(starColour)
  assert.ok(rigel[2]>rigel[0]&&antares[0]>4*antares[2])
  for(const c of [rigel,sun,antares])assert.ok(Math.abs(c[0]*.2126+c[1]*.7152+c[2]*.0722-1)<.01)
})
