import test from 'node:test'
import assert from 'node:assert/strict'
import {randeField} from '../src/rande-audio.ts'
import {rande} from '../src/navigation.ts'

// Segundo 27 del rodaje a 30 Hz, control a viento fijo y mirada ya automática.
// Momento en que la inclinación de la cámara aún separa izquierda y derecha.
const q=[-.20286176265738648,.7507188612139299,-.4196074496791606,-.4681857375475561]
const camera={x:5554.391618707869,y:2.8887430231052167,z:-4936.990066971891}
const sight=111.46502876095667
const listener=rotation=>randeField(27,sight,{...camera,rotation})

test('El camión exterior cruza el oído al inclinarse el Oceanis, sin cambiar nivel ni frecuencia',()=>{
 const before=listener(),after=listener(q)
 const voice=after.voices[5]
 assert.ok(voice.truck>.95&&voice.level>1.8)
 assert.ok(before.voices[5].pan<-.06)
 assert.ok(voice.pan>.03&&voice.pan<.06)
 assert.deepEqual(after,listener(q.map(value=>-value)))
 assert.deepEqual(after,listener(q.map(value=>value*2)))
 // Solo se proyecta de nuevo la dirección. El sonido ya ha cruzado
 // la distancia desde la calzada. Mantener retardo, eco y Doppler.
 for(const [i,v] of after.voices.entries())v.pan=before.voices[i].pan
 assert.deepEqual(after,before)
})

test('Eje lateral horizontal, oído inclinado y trazas antiguas sin orientación',()=>{
 const old=listener()
 for(const q of [[],[1,0,0],[0,0,0,0],[0,NaN,0,1]])assert.deepEqual(listener(q),old)
 const p={...rande,y:2.75}
 const vertical=Math.SQRT1_2
 const f=randeField(27,0,{...p,rotation:[0,0,vertical,vertical]})
 const b=randeField(27,0,{...p,rotation:[0,0,-vertical,vertical]})
 const flat=randeField(27,0,{...p,rotation:[0,0,0,1]})
 for(const [i,a] of f.voices.entries()){
  assert.ok(a.pan>0&&a.pan<=1)
  assert.ok(Math.abs(a.pan+b.voices[i].pan)<1e-12)
  assert.ok(Math.abs(flat.voices[i].pan-randeField(27,0,p).voices[i].pan)<1e-12)
 }
})
