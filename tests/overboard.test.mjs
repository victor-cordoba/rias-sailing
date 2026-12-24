import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults} from '../src/sim.ts'
import {overboardDrill,overboardStart,overTheRail,rescueWords} from '../src/overboard.ts'

// Solo lee el texto, mueve la caña a medias y reacciona cada 0,7 s.
function rescue(boat,wind,{asleep=0,seconds=300}={}){
  const s=Object.assign(start(boat),overboardStart(15,boat)),c={...defaults(),wind},m=overboardDrill()
  const texts=new Set(),wheel=boat==='oceanis'?-1:1
  for(let i=0;i<60*seconds&&!m.score.done;i++){
    step(s,c,1/60)
    m.update(s,c)
    const text=m.score.task
    texts.add(text.split(':')[0])
    if(i%42||s.time<asleep)continue
    c.tiller=wheel*(/a babor/.test(text)?-.55:/a estribor/.test(text)?.55:0)*(/a tope/.test(text)?1.8:1)
    c.sheet=/Amolla|Aguanta/.test(text)?88:/arrancada/.test(text)?40:/Caza un poco/.test(text)?25:m.phase==='stop'&&c.sheet<60?30:m.phase==='stop'?88:33
  }
  return {s,m,texts}
}
test('leyendo solo las indicaciones se recoge a la persona a la primera',()=>{
  for(const boat of ['j80','oceanis'])for(const wind of [8,12,16]){
    const {s,m}=rescue(boat,wind),at=boat+' '+wind
    assert.ok(m.score.done,at+' '+m.phase+' '+m.score.task)
    assert.equal(s.overboard,undefined)
    assert.deepEqual([m.result.passes,m.result.struck],[0,false],at)
    assert.ok(m.result.seconds<130&&m.result.seconds>30,at)
    assert.match(m.score.task,/A la primera. A bordo en 1 min/)
  }
})
test('quien no hace nada se aleja y la práctica no se da por buena',()=>{
  const {s,m}=rescue('j80',12,{asleep:1e9,seconds:90})
  assert.ok(!m.score.done&&s.overboard&&m.phase==='back')
  assert.match(m.score.hint,/¡Persona al agua! \d+ m · \d+° (Bab|Estr)\./)
})
test('la persona cae fuera del casco y deriva despacio a sotavento',()=>{
  const s=Object.assign(start('j80'),overboardStart(15,'j80')),c=defaults(),m=overboardDrill()
  while(!s.overboard){step(s,c,1/60);m.update(s,c)}
  assert.ok(overTheRail(s,s.overboard).clear>.2)
  const {x,z}=s.overboard
  for(let i=0;i<60*20;i++){step(s,c,1/60);m.update(s,c)}
  const drift=Math.hypot(s.overboard.x-x,s.overboard.z-z),down=(s.overboard.x-x)*-Math.sin(15*Math.PI/180)+(s.overboard.z-z)*Math.cos(15*Math.PI/180)
  assert.ok(drift>.5&&drift<4&&down>drift*.99)
  assert.match(rescueWords({seconds:65,passes:1,struck:false}),/^A bordo en 1 min 05 s/)
})
