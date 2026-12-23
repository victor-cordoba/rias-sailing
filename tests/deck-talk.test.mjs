import test from 'node:test'
import assert from 'node:assert/strict'
import {deckTalk,lines,crewName} from '../src/deck-talk.ts'
import {crewOrder} from '../src/skipper.ts'
import {balloon,chatter,pace,reading} from '../src/speech.ts'
import {shout,hail,sunk,stowed} from '../src/express-talk.ts'
import {pilots} from '../src/express-crew.ts'
import {patrols} from '../src/express.ts'

const wait=(talk,seconds)=>{for(let t=0;t<seconds;t+=1/60)talk.step(1/60)}

test('Cada tripulante tiene algo que decir en cada momento y cabe en un móvil',()=>{
  const moments=Object.keys(lines.capitan)
  for(const id of crewOrder){
    assert.ok(crewName[id])
    assert.deepEqual(Object.keys(lines[id]),moments)
    for(const m of moments){
      assert.ok(lines[id][m].length)
      for(const text of lines[id][m])assert.ok(text.length<=62,`${id}/${m}: ${text}`)
    }
  }
})

test('Gaspar saluda, le contestan y nadie repite sin descanso',()=>{
  const talk=deckTalk()
  assert.ok(talk.hear('gaspar','nemo'))
  assert.equal(talk.line.tone,'gaspar')
  const first=talk.line
  assert.ok(!talk.hear('bien','nemo'),'no se interrumpe una charla')
  wait(talk,first.text.length/pace+reading(first.text)+.1)
  assert.equal(talk.line.name,'Capitán Nemo')
  // A knock cannot wait for its turn.
  assert.ok(talk.hear('golpe','nemo'))
  const knock=talk.line.text
  assert.ok(!talk.hear('golpe','nemo'))
  wait(talk,20)
  assert.equal(talk.line,undefined)
  assert.ok(talk.hear('golpe','nemo'))
  assert.notEqual(talk.line.text,knock)
  talk.hush()
  assert.equal(talk.line,undefined)
  assert.equal((talk.hear('hola','gaspar'),wait(talk,30),talk.hear('gaspar','gaspar'),talk.line.name),'El primo de Gaspar')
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

test('En la carrera, gritos cortos y bajo el patrón para no tapar el rumbo',()=>{
  const cues=['salida','fardo','llena','falla','batea','peirao','cargueiro','tiro','grazas','aborda','chama','axuda','praia','entrega']
  for(const {id} of pilots)for(const cue of cues)for(let turn=0;turn<3;turn++){
    const {text}=shout(id,cue,turn)
    assert.ok(text&&text.length<=40,`${id}/${cue}`)
  }
  patrols.forEach((_,i)=>assert.ok(hail(i).text.length<=36&&sunk(i).text.length<=40))
  assert.ok(stowed(4).text.includes('4'))
  const b=balloon({x:195,y:430,r:12,seen:true},200,44,{left:14,right:376,top:0,bottom:690},26,true)
  assert.ok(b.below&&b.y>=430+12)
})
