import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,signed} from '../src/sim.ts'
import {anchorWords,keepAnchor,layStern,letGo,opposed,readAnchor,roller,secondRefusal,sternRefusal,streamRode,swinging,windlass} from '../src/anchor.ts'
import {awake,forecast,hoursIn,keepWatch,night,turnIn} from '../src/night-watch.ts'
import {streamNow} from '../src/tidal-stream.ts'
import {boardAgain,pack,unpack} from '../src/saved.ts'
import {idle} from '../src/engine.ts'
import {setTo} from '../src/reef.ts'

const ground={depth:6,bottom:'sand'}
const ready=(boat,wind,astern=false,rode='chain')=>{
  const s=Object.assign(start(boat),{heading:40,speed:.3,rig:setTo('down'),engine:idle()}),c={...defaults(),wind,from:15}
  letGo(s,ground,rode,astern)
  return {s,c}
}
// Someone who only reads the notice and does what it says.
function obey(s,c,hint=anchorWords(s,c).hint){
  if(/^Larga (cadena|cabo)? ?hasta/.test(hint))windlass(s,5)
  else if(/^Da atrás/.test(hint))s.engine.lever=-.4
  else if(/^Da avante/.test(hint))s.engine.lever=.4
  else if(/punto muerto/.test(hint))s.engine.lever=0
}
function sail(s,c,seconds,each){
  for(let i=0;i<seconds*60;i++){
    step(s,c,1/60)
    if(each&&i%60===0&&s.anchor)each(s,c)
  }
}
// Follows the button until it lays the stern anchor, and then the notice.
function between(boat,wind,rode='chain'){
  const {s,c}=ready(boat,wind,false,rode)
  sail(s,c,400,obey)
  for(let i=0;i<400&&!s.anchor.second;i++){
    const no=sternRefusal(s,c,ground)
    s.engine.lever=0
    if(no)obey(s,c,no)
    else layStern(s,ground)
    sail(s,c,1)
  }
  s.engine.lever=0
  sail(s,c,300,obey)
  return {s,c}
}
test('Por popa · obedecer los avisos la clava con avante y deja la popa al viento',()=>{
  for(const boat of ['j80','oceanis'])for(const wind of [6,12,20])for(const rode of ['chain','rope']){
    const {s,c}=ready(boat,wind,true,rode),label=[boat,wind,rode].join(' ')
    const seen=new Set()
    sail(s,c,wind<10?420:300,()=>{obey(s,c);seen.add(anchorWords(s,c).hint)})
    const end=roller(s,true),a=s.anchor
    assert.match(anchorWords(s,c).title,/^Fondeado por popa/,label)
    assert.ok(![...seen].some(h=>/^Da atrás/.test(h)),label)
    assert.ok(Math.abs(signed(s.heading+180-c.from))<40,label+' '+s.heading)
    assert.ok(a.drag===0&&Math.hypot(end.x-a.x,end.z-a.z)<a.out,label)
    assert.equal(secondRefusal(s,c,ground),undefined)
    assert.equal(sternRefusal(s,c,ground),undefined)
  }
})
test('Por popa · se leva igual que la de proa',()=>{
  const {s,c}=ready('j80',10,true)
  sail(s,c,200,obey)
  s.engine.lever=0
  while(s.anchor.goal)windlass(s,-5)
  sail(s,c,200)
  assert.equal(s.anchor,undefined)
})
test('Proa y popa · con los avisos queda entre las dos y no bornea al rolar el viento',()=>{
  for(const boat of ['j80','oceanis'])for(const wind of [6,12]){
    const {s,c}=between(boat,wind),label=boat+' '+wind,heading=s.heading
    assert.ok(opposed(s.anchor),label)
    assert.match(anchorWords(s,c).title,/proa y popa/,label)
    for(const from of [60,105,150,195,240,285,330,15]){
      c.from=from
      sail(s,c,100,()=>assert.ok(Math.abs(signed(s.heading-heading))<45,label+' '+from+' '+s.heading))
    }
    assert.ok(s.anchor.dragged<1&&s.anchor.second.dragged<1,label)
  }
})
test('Proa y popa · antes pide clavar la primera, largar y caer atrás; con mucho viento o fondo, no',()=>{
  const {s,c}=ready('j80',12)
  sail(s,c,20)
  assert.match(sternRefusal(s,c,ground),/Clava antes|Largando/)
  sail(s,c,240,obey)
  assert.match(sternRefusal(s,c,ground),/^Larga hasta \d+ m$/)
  assert.match(sternRefusal(s,c,{depth:12,bottom:'sand'}),/Máximo/)
  assert.match(sternRefusal(s,{...c,wind:22},ground),/demasiado viento/)
})
test('Proa y popa · la de popa se leva primero y la de proa sigue clavada',()=>{
  const {s,c}=between('j80',10),{x,z}=s.anchor
  windlass(s,-5)
  assert.match(anchorWords(s,c).title,/Levando el ancla de popa/)
  sail(s,c,200)
  assert.equal(s.anchor.second,undefined)
  assert.ok(Math.hypot(s.anchor.x-x,s.anchor.z-z)<1)
})
test('Corriente · sin viento el barco se aproa a ella y al dar la vuelta bornea dentro del círculo',()=>{
  for(const boat of ['j80','oceanis']){
    const {s,c}=ready(boat,10)
    sail(s,c,300,obey)
    const {x,z}=s.anchor
    c.wind=0
    for(const to of [60,240,60]){
      c.stream={to,speed:.3}
      sail(s,c,600,()=>assert.ok(Math.hypot(s.x-x,s.z-z)<=swinging(s)+1))
      assert.ok(Math.abs(signed(s.heading-to-180))<30,boat+' '+to+' '+s.heading)
    }
    assert.ok(Math.hypot(s.anchor.x-x,s.anchor.z-z)<3,boat)
  }
})
test('Corriente · contra poco viento manda ella, y con viento fresco manda el viento',()=>{
  for(const [wind,ruled] of [[4,true],[20,false]]){
    const {s,c}=ready('j80',wind)
    sail(s,c,400,obey)
    c.stream={to:15,speed:.5}
    sail(s,c,600)
    assert.equal(streamRode(s,c),ruled,wind+' '+s.heading)
    assert.equal(Math.abs(signed(s.heading-c.from))<45,!ruled,wind+' '+s.heading)
  }
})
test('Corriente · por popa es la popa la que mira a la corriente',()=>{
  const {s,c}=ready('j80',10,true)
  sail(s,c,300,obey)
  s.engine.lever=0
  c.wind=0
  c.stream={to:100,speed:.3}
  sail(s,c,600)
  assert.ok(Math.abs(signed(s.heading-100))<30,String(s.heading))
})
test('Noche · la corriente da la vuelta con el reloj y el barco bornea con ella',()=>{
  const {s,c}=ready('j80',10),flood={to:55,speed:.35}
  sail(s,c,300,obey)
  s.engine.lever=0
  c.wind=2
  c.stream=flood
  sail(s,c,300)
  assert.equal(awake(s),undefined)
  assert.equal(hoursIn(undefined),0)
  assert.ok(Math.abs(signed(s.heading-235))<40,String(s.heading))
  const w=turnIn(s,2,15)
  for(let i=0;i<night.seconds*60*.72;i++){
    c.stream=streamNow(flood,'flood',hoursIn(w))
    step(s,c,1/60)
    assert.equal(keepWatch(w,s,1/60),undefined)
  }
  assert.ok(Math.abs(signed(s.heading-55))<40,String(s.heading))
  assert.ok(w.swung>120,String(w.swung))
  assert.ok(!forecast(w).done)
})
const extras={place:0,tide:'0',light:'noon',assist:'auto'}
test('Guardado · el ancla de popa vuelve con la travesía y lo extraño se descarta',()=>{
  const {s,c}=between('j80',10),back=boardAgain(unpack(JSON.stringify(pack(s,c,{...extras,stream:'ebb'}))))
  assert.ok(opposed(back.anchor))
  assert.ok(Math.abs(back.anchor.second.x-s.anchor.second.x)<1e-9)
  const alone=ready('oceanis',10,true).s
  assert.equal(readAnchor(JSON.parse(JSON.stringify(keepAnchor(alone.anchor))),'oceanis').astern,true)
  assert.equal(readAnchor({...keepAnchor(alone.anchor),astern:'x'},'oceanis'),undefined)
})
test('Guardado · una partida anterior, sin popa ni corriente, abre igual y sigue quieta',()=>{
  // As version 0.41.0 wrote it: two anchors off the bow, no stream.
  const old={version:1,at:Date.now(),boat:'j80',trapeze:'auto',weight:'auto',sails:'down',
    anchor:{x:0,z:0,depth:6,bottom:'sand',out:30,goal:30,set:1,bearing:15,second:{x:12,z:-3,depth:6,bottom:'sand',out:32,goal:32,set:.9,bearing:350,rode:'rope'}},
    damage:0,pose:{x:-5,z:30,heading:10,speed:0,boom:0,heel:0,board:1,time:500,chop:1,chopFrom:15,crewSide:0},trim:{wind:10,from:15,sheet:33},...extras}
  const voyage=unpack(JSON.stringify(old)),s=boardAgain(voyage)
  assert.equal(voyage.stream,undefined)
  assert.equal(s.anchor.astern,undefined)
  assert.equal(s.anchor.second.astern,undefined)
  assert.ok(!opposed(s.anchor))
  s.engine=idle()
  sail(s,{...defaults(),...old.trim},120)
  assert.match(anchorWords(s,{...defaults(),...old.trim}).title,/dos anclas/)
  assert.ok(s.anchor.dragged<1)
})
