import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,signed} from '../src/sim.ts'
import {anchorWords,laySecond,letGo,roller,secondRefusal,windlass} from '../src/anchor.ts'
import {awake,forecast,keepWatch,morning,night,readWatch,turnIn,watchWords} from '../src/night-watch.ts'
import {pack,unpack} from '../src/saved.ts'
import {idle} from '../src/engine.ts'
import {setTo} from '../src/reef.ts'

const ground={depth:6,bottom:'sand'}
function obey(s,c){
  const {hint}=anchorWords(s,c)
  if(/^Larga (cadena|cabo) hasta/.test(hint))windlass(s,5)
  else if(/^Da atrás/.test(hint))s.engine.lever=-.4
  else if(/punto muerto/.test(hint))s.engine.lever=0
}
function sail(s,c,seconds,each){
  for(let i=0;i<seconds*60;i++){
    step(s,c,1/60)
    if(each&&i%60===0&&s.anchor)each(s,c)
  }
}
// Anchored by the notices alone, with chain, with rope or with two anchors.
function moored(boat,wind,kind,bottom='sand'){
  const s=Object.assign(start(boat),{heading:40,speed:.3,rig:setTo('down'),engine:idle()}),c={...defaults(),wind,from:15}
  letGo(s,{depth:6,bottom},kind==='rope'?'rope':'chain')
  sail(s,c,300,obey)
  if(kind==='two'){
    const a=s.anchor,need=Math.round(.45*a.out)+5,perp=(c.from+90)*Math.PI/180
    const goal={x:a.x+Math.sin(perp)*need,z:a.z-Math.cos(perp)*need}
    for(let i=0;i<120*60;i++){
      const bow=roller(s)
      if(Math.hypot(goal.x-bow.x,goal.z-bow.z)<2.5)break
      c.tiller=Math.max(-1,Math.min(1,-signed(Math.atan2(goal.x-bow.x,-(goal.z-bow.z))*180/Math.PI-s.heading)/30))
      s.engine.lever=.3
      step(s,c,1/60)
    }
    c.tiller=0
    s.engine.lever=0
    assert.equal(secondRefusal(s,c,ground),undefined)
    laySecond(s,c,ground)
    sail(s,c,240,obey)
  }
  s.engine.lever=0
  sail(s,c,20)
  return {s,c}
}
function sleep(s,c,w){
  const lights=new Set()
  for(let i=0;i<night.seconds*60+10;i++){
    const now=forecast(w)
    if(now.done)return {end:'dawn',lights:[...lights].join(' ')}
    lights.add(now.light)
    c.wind=now.wind
    c.from=now.from
    step(s,c,1/60)
    const woke=keepWatch(w,s,1/60)
    if(woke)return {end:woke,lights:[...lights].join(' ')}
  }
}
test('Noche al ancla · el reloj va de las diez a las siete y el cielo, de la puesta al amanecer',()=>{
  const {s,c}=moored('j80',10,'chain'),w=turnIn(s,c.wind,c.from)
  assert.equal(forecast(w).clock,'22:00')
  assert.deepEqual([forecast(w).wind,forecast(w).from],[10,15])
  assert.match(watchWords(w).title,/Noche al ancla · 22:00/)
  assert.equal(forecast({...w,t:night.seconds/2}).clock,'02:30')
  assert.equal(forecast({...w,t:night.seconds-.5}).clock,'06:50')
  assert.ok(Math.abs(w.veer)>=70&&Math.abs(w.veer)<=150&&w.fresh>=.25&&w.fresh<=.55)
  assert.ok(forecast({...w,wind:22,t:night.seconds*.62}).wind<=night.most)
  // The same anchorage gives the same night.
  assert.deepEqual(turnIn(s,c.wind,c.from),w)
})
test('Noche al ancla · con cadena, con cabo y con dos anclas el barco bornea con el role y amanece clavado',()=>{
  for(const boat of ['j80','oceanis'])for(const kind of ['chain','rope','two']){
    const {s,c}=moored(boat,10,kind),label=boat+' '+kind
    // A careful crew leaves rode to spare for the night.
    windlass(s,5);windlass(s,5)
    sail(s,c,40)
    assert.equal(awake(s),undefined,label)
    const w=turnIn(s,c.wind,c.from),{x,z}=s.anchor
    const slept=sleep(s,c,w)
    assert.equal(slept.end,'dawn',label)
    assert.equal(slept.lights,'sunset night dawn',label)
    assert.ok(w.peak>10,label)
    assert.ok(Math.abs(signed(s.heading-c.from))<60,label)
    assert.ok(Math.abs(signed(c.from-15))>=69,label)
    assert.ok(Math.hypot(s.anchor.x-x,s.anchor.z-z)<6,label)
    // One anchor lets her swing through the whole veer; two hold her in.
    if(kind==='two')assert.ok(w.swung<Math.abs(w.veer),label+' '+w.swung)
    else assert.ok(w.swung>Math.abs(w.veer)*.6,label+' '+w.swung)
    assert.match(morning(w).title,/Amanece/)
    assert.match(morning(w).hint,/Borneaste \d+° · hasta \d+ nudos/)
  }
})
test('Noche al ancla · con poco largo o sobre roca el garreo despierta a la tripulación',()=>{
  for(const [kind,bottom,rode] of [['chain','sand',15],['rope','sand',20],['chain','rock',40],['two','sand',15]]){
    const {s,c}=moored('j80',16,kind,bottom),label=kind+' '+bottom
    s.anchor.goal=rode
    if(s.anchor.second)s.anchor.second.goal=rode
    sail(s,c,60)
    c.wind=18
    const w=turnIn(s,c.wind,c.from)
    const slept=sleep(s,c,w)
    assert.equal(slept.end,'drag',label)
    assert.ok(w.t<night.seconds,label)
    assert.match(anchorWords(s,c).title,/garrea/,label)
  }
})
test('Noche al ancla · no se duerme sin fondear, largando, sin clavar ni con el motor metido',()=>{
  const s=Object.assign(start('j80'),{heading:40,speed:.3,rig:setTo('down'),engine:idle()}),c={...defaults(),wind:12,from:15}
  assert.match(awake(s),/Fondea antes/)
  letGo(s,ground)
  assert.match(awake(s),/Espera/)
  sail(s,c,30)
  assert.match(awake(s),/Clava antes/)
  sail(s,c,300,obey)
  s.engine.lever=0
  assert.equal(awake(s),undefined)
  s.engine.lever=.3
  assert.match(awake(s),/punto muerto/)
  const w=turnIn(s,c.wind,c.from)
  step(s,c,1/60)
  assert.equal(keepWatch(w,s,1/60),'engine')
  s.engine.lever=0
  while(s.anchor.goal)windlass(s,-5)
  assert.equal(keepWatch(w,s,1/60),'up')
})
test('Noche al ancla · se guarda con la travesía y sigue donde iba',()=>{
  const {s,c}=moored('oceanis',10,'rope'),w=turnIn(s,c.wind,c.from)
  for(let i=0;i<60*60;i++){step(s,c,1/60);keepWatch(w,s,1/60)}
  const text=JSON.stringify(pack(s,c,{place:0,tide:'0',light:'night',assist:'auto',night:w}))
  const back=readWatch(unpack(text).night)
  assert.deepEqual(back,w)
  assert.equal(forecast(back).clock,forecast(w).clock)
  for(const bad of [undefined,'x',{...w,t:-1},{...w,t:night.seconds},{...w,veer:900},{...w,wind:null}])assert.equal(readWatch(bad),undefined)
})
