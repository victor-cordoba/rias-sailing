import test from 'node:test'
import assert from 'node:assert/strict'
import {deckTalk,lines,crewName} from '../src/deck-talk.ts'
import {crewOrder} from '../src/skipper.ts'
import {chatter,pace,reading} from '../src/speech.ts'

test('En la ría se habla poco: una frase corta por visita o llegada',()=>{
  for(const id of crewOrder){
    assert.ok(crewName[id])
    assert.deepEqual(Object.keys(lines[id]),['arroaces','chegada'])
    for(const text of Object.values(lines[id]))assert.ok(text&&text.length<=32,`${id}: ${text}`)
  }
  const talk=deckTalk()
  talk.hear('gaspar','nemo')
  assert.equal(talk.line.name,'Gaspar')
  talk.step(4)
  assert.equal(talk.line,undefined)
  talk.hear('gaspar','gaspar')
  assert.equal(talk.line.name,'El primo de Gaspar')
  talk.hush()
  talk.hear('arroaces','gabi')
  assert.equal(talk.line.name,'Gabi')
})

test('Cada frase dura lo que se tarda en leerla',()=>{
  const chat=chatter(),a={name:'A',text:'Una frase cualquiera',tone:'patron'},b={...a,text:'Otra'}
  chat.say(a,b)
  const need=a.text.length/pace+reading(a.text)
  chat.step(need-.01)
  assert.equal(chat.line,a)
  chat.step(.02)
  assert.equal(chat.line,b)
  assert.equal(chat.time,0)
})
