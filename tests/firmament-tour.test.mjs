import test from 'node:test'
import assert from 'node:assert/strict'
import {constellations,star,starAt,sunAt} from '../src/firmament.ts'
import {figureLore,planetLore,starLore,told} from '../src/firmament-lore.ts'
import {aimed,comesAndGoes,dayIn,eveningOf,guides,horizonMarks,hourIn,middle,nightOf,offLine,picked,within} from '../src/firmament-tour.ts'

test('Firmamento · la noche va de oscuro a oscuro en todo el año',()=>{
  for(const day of ['2026-06-21','2026-12-21','2027-03-28','2027-10-31']){
    const {from,to}=nightOf(day),hours=(to-from)/36e5
    assert.ok(hours>6&&hours<14,day+' '+hours)
    for(const t of [from,(from+to)/2,to])assert.ok(sunAt(t).altitude<=-9)
  }
})
test('Firmamento · hora de la ría y noche que toca en cada momento',()=>{
  assert.equal(hourIn(Date.UTC(2026,11,31,22)),'23:00')
  assert.equal(hourIn(Date.UTC(2026,6,1,22)),'00:00')
  // Half past two in the morning belongs to the night of the day before.
  assert.equal(eveningOf(Date.UTC(2027,0,1,1,30)),'2026-12-31')
  assert.equal(eveningOf(Date.UTC(2027,0,1,12)),'2027-01-01')
  assert.equal(dayIn(Date.UTC(2026,11,31,23,30)),'2027-01-01')
  const night=nightOf('2026-12-31')
  assert.equal(within(night,Date.UTC(2026,11,31,22)),Date.UTC(2026,11,31,22))
  assert.equal(within(night,Date.UTC(2026,11,31,12)),night.from+90*6e4)
})
test('Firmamento · por dónde sale y se pone cada estrella',()=>{
  assert.equal(horizonMarks(75),'always')
  assert.equal(horizonMarks(-60),'never')
  // Mintaka lies on the celestial equator: due east and due west.
  const m=horizonMarks(-.28)
  assert.ok(Math.abs(m.rise-90)<1&&Math.abs(m.set-270)<1)
  assert.match(comesAndGoes('dubhe',Date.UTC(2027,0,1)),/no se pone nunca/)
  const s=horizonMarks(starAt('sirio',Date.UTC(2027,0,1)).dec)
  assert.ok(Math.abs(s.rise-112)<1.5)
})
test('Firmamento · el dedo prefiere la estrella que brilla',()=>{
  const dots=[{id:'debil',x:100,y:100,magnitude:4},{id:'sirio',x:112,y:100,magnitude:-1.5}]
  assert.equal(picked(dots,104,100).id,'sirio')
  assert.equal(picked(dots,200,200),undefined)
  assert.equal(offLine(5,3,{x:0,y:0},{x:10,y:0}),3)
  assert.equal(offLine(-4,3,{x:0,y:0},{x:10,y:0}),5)
})
test('Firmamento · fichas con texto y ninguna para algo que no existe',()=>{
  for(const id of told.stars)assert.ok(star(id).named,id)
  for(const id of told.figures)assert.ok(constellations.some(c=>c.id===id),id)
  for(const c of constellations)assert.ok(figureLore(c.id,c.lines).length>20,c.id)
  assert.match(starLore(star('sirio')).join(' '),/sextante/)
  assert.ok(planetLore('venus'))
  for(const line of Object.values(guides))assert.ok(line.length>1)
})
test('Firmamento · el centro de la Osa Menor queda junto al polo',()=>{
  const c=constellations.find(c=>c.id==='umi'),utc=Date.UTC(2027,0,1)
  const {altitude,azimuth}=aimed(middle(c.lines.flat(),id=>starAt(id,utc)))
  assert.ok(Math.abs(altitude-42)<15&&Math.min(azimuth,360-azimuth)<20)
})
