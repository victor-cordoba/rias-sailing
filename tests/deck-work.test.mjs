import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,knot,signed,apparent} from '../src/sim.ts'
import {coach} from '../src/assistance.ts'
import {deckStart,deckTack,haul,jibWork,leeSide,other,runOut,verdict} from '../src/deck-work.ts'

// Una mano que sigue las indicaciones, con errores a elegir.
function lesson({releaseAt=6,wait=0,wind=12,seconds=150}={}){
  const c={...defaults(),wind},s={...start(),...deckStart(c.from)},m=deckTack()
  const letGo={port:false,starboard:false}
  let side=0,crossed=0,course=0
  for(let i=0;i<seconds*60&&!m.score.done;i++){
    const angle=signed(c.from-s.heading),aw=apparent(s,c).angle
    c.sheet=coach(s,c).sheet
    if(m.phase==='gather'){side=Math.sign(angle);crossed=0;course=side*50;c.tiller=Math.max(-1,Math.min(1,(course-angle)*-.06))
    }else{
      const old=leeSide(side),into=side*angle
      if(into<releaseAt&&s.deck[old])letGo[old]=true
      if(into<-3&&!crossed)crossed=s.time
      if(crossed&&s.time-crossed>wait&&!s.deck[old]&&s.deck[other(old)]<1)haul(s.deck,other(old),aw,1/60)
      const off=signed(angle+side*52)
      c.tiller=Math.max(-.8,Math.min(.8,off*.05))*-1
    }
    runOut(s.deck,letGo,1/60)
    step(s,c,1/60)
    m.update(s,c)
  }
  return {m,s}
}
test('dos viradas bien hechas, una por amura, salen limpias',()=>{
  for(const wind of [8,12,16]){
    const {m,s}=lesson({wind})
    assert.ok(m.score.done,wind+' '+m.phase+' '+m.score.task+' '+s.speed/knot)
    assert.deepEqual(m.reviews.map(r=>r.side),['port','starboard'])
    assert.ok(m.reviews.every(r=>verdict(r).clean),JSON.stringify(m.reviews))
  }
})
test('largar pronto, tarde o cazar con retraso se dice',()=>{
  assert.match(verdict(lesson({releaseAt:40}).m.reviews[0]).text,/pronto/)
  const late=lesson({releaseAt:-30}).m.reviews[0]
  assert.match(verdict(late).text,/tarde/)
  const slow=lesson({wait:8}).m.reviews[0],good=lesson().m.reviews[0]
  assert.match(verdict(slow).text,/cazar/)
  assert.ok(slow.least<=good.least+.01)
})
test('sin largar, el foque acuartelado empuja la proa a sotavento y frena',()=>{
  const c={...defaults(),wind:12}
  const run=deck=>{const s={...start(),...deckStart(c.from),deck};for(let i=0;i<240;i++){c.sheet=coach(s,c).sheet;step(s,c,1/60)}return s}
  const good=run({port:1,starboard:0}),back=run({port:0,starboard:1}),loose=run({port:0,starboard:0})
  assert.ok(signed(back.heading-good.heading)<-4,'cae a babor')
  assert.ok(back.speed<good.speed-.2&&loose.speed<good.speed-.2)
  assert.ok(back.jibBack<-.9)
})
test('cazada a sotavento, la escota no cambia el barco del resto del juego',()=>{
  const c=defaults(),a=start(),b={...start(),deck:{port:1,starboard:0}}
  for(let i=0;i<600;i++){step(a,c,1/60);step(b,c,1/60)}
  assert.equal(a.speed,b.speed)
  assert.equal(a.heading,b.heading)
})
test('con el foque lleno, el final se caza despacio con la manivela',()=>{
  const free={port:.5,starboard:0},loaded={port:.5,starboard:0}
  haul(free,'port',8,.5);haul(loaded,'port',35,.5)
  assert.ok(free.port-.5>3*(loaded.port-.5))
  assert.equal(jibWork({port:1,starboard:0},40).back,0)
})
test('siguiendo solo las indicaciones escritas se termina la práctica',()=>{
  for(const wind of [8,12,16]){
    const c={...defaults(),wind},s={...start(),...deckStart(c.from)},m=deckTack(),letGo={port:false,starboard:false}
    const which=name=>name==='babor'?'port':'starboard'
    let task=''
    for(let i=0;i<200*60&&!m.score.done;i++){
      // Quien juega lee y responde unas dos veces por segundo.
      if(i%30===0)task=m.score.task
      const helm=/aña a (babor|estribor)/.exec(task),ease=/arga (?:la escota de )?(babor|estribor)/.exec(task),pull=/(?:Cazar en|Caza la escota de) (babor|estribor)/.exec(task)
      c.tiller=helm?(helm[1]==='babor'?-.55:.55):0
      c.sheet=coach(s,c).sheet
      if(ease)letGo[which(ease[1])]=true
      if(pull)haul(s.deck,which(pull[1]),apparent(s,c).angle,1/60)
      runOut(s.deck,letGo,1/60)
      step(s,c,1/60)
      m.update(s,c)
    }
    assert.ok(m.score.done,wind+' kn: '+m.phase+' · '+m.score.task+' · '+(s.speed/knot).toFixed(1)+' kn, rumbo '+signed(c.from-s.heading).toFixed(0))
  }
})
