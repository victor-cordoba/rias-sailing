import assert from 'node:assert/strict'
import test from 'node:test'
import {bridgePoint,randeRafts} from '../src/rafts.ts'
import {rande,starts} from '../src/navigation.ts'
import {sightline,landmarks} from '../src/landmarks.ts'

test('El centro del recorte conserva el eje de Rande y la conversión de las 49 bateas',()=>{
  assert.deepEqual(bridgePoint(422.8,437.5),{x:rande.x,z:rande.z})
  assert.equal(randeRafts.length,49)
  assert.equal(randeRafts.filter(p=>p.x>=4320&&p.x<=6624&&p.z>=-6176&&p.z<=-3552).length,34)
})
test('Desde la salida del puente las referencias están a ambos lados del canal',()=>{
  const eye={...starts.find(s=>s.name==='Puente de Rande'),y:2}
  const dique=sightline(eye,landmarks.find(p=>p.name==='Domaio'))
  const east=sightline(eye,landmarks.find(p=>p.name==='Pantalán de Rande'))
  assert.ok(dique.bearing>294&&dique.bearing<326)
  assert.ok(east.bearing>78&&east.bearing<96)
})
