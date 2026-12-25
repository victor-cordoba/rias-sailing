import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,signed} from '../src/sim.ts'
import {anchorWords,catenary,hanging,heft,keepAnchor,laySecond,letGo,readAnchor,refusal,roller,secondRefusal,spread,swinging,tackle,windlass} from '../src/anchor.ts'
import {idle} from '../src/engine.ts'
import {setTo} from '../src/reef.ts'

const ready=(boat,wind,bottom='sand',depth=6,rode='chain')=>{
  const s=Object.assign(start(boat),{heading:40,speed:.3,rig:setTo('down'),engine:idle()}),c={...defaults(),wind,from:15}
  letGo(s,{depth,bottom},rode)
  return {s,c}
}
// Someone who only reads the notice and does what it says.
function obey(s,c){
  const {hint}=anchorWords(s,c)
  if(/^Larga (cadena|cabo) hasta/.test(hint))windlass(s,5)
  else if(/^Da atrás/.test(hint))s.engine.lever=-.4
  else if(/punto muerto/.test(hint))s.engine.lever=0
  else if(/^Avante|: avante/.test(hint))s.engine.lever=.2
}
function sail(s,c,seconds,each){
  for(let i=0;i<seconds*60;i++){
    step(s,c,1/60)
    if(each&&i%60===0&&s.anchor)each(s,c)
  }
}
test('Cadena · más viento la levanta y un largo corto tira hacia arriba',()=>{
  assert.ok(hanging(7,1000)>hanging(7,200))
  assert.equal(catenary(7,40,250).lift,0)
  assert.ok(catenary(7,14,1200).lift>20)
  assert.ok(catenary(7,30,200).reach<catenary(7,30,900).reach&&catenary(7,30,9000).reach<30)
})
test('Fondeo · obedecer solo los avisos deja el barco clavado y aproado',()=>{
  for(const boat of ['j80','oceanis'])for(const wind of [6,12,20,28])for(const bottom of ['sand','mud']){
    const {s,c}=ready(boat,wind,bottom),label=[boat,wind,bottom].join(' ')
    sail(s,c,wind<10?420:240,obey)
    const bow=roller(s),a=s.anchor
    assert.match(anchorWords(s,c).title,/^Fondeado/,label)
    assert.equal(a.drag,0,label)
    assert.ok(Math.abs(signed(s.heading-c.from))<40,label)
    assert.ok(Math.hypot(bow.x-a.x,bow.z-a.z)<a.out,label)
  }
})
test('Borneo · al rolar el viento el barco gira alrededor del ancla sin salirse del círculo',()=>{
  const {s,c}=ready('j80',14)
  sail(s,c,200,obey)
  const {x,z}=s.anchor
  c.from=140
  sail(s,c,260,()=>assert.ok(Math.hypot(s.x-x,s.z-z)<=swinging(s)))
  assert.ok(Math.abs(signed(s.heading-140))<45)
  assert.ok(Math.hypot(s.anchor.x-x,s.anchor.z-z)<6)
})
test('Garreo · con poca cadena o sobre roca el ancla se arrastra y avisa',()=>{
  for(const [bottom,chain] of [['sand',10],['rock',40]]){
    const {s,c}=ready('j80',24,bottom)
    s.anchor.goal=chain
    let warned=false
    sail(s,c,150,()=>{warned||=/garrea/.test(anchorWords(s,c).title)})
    assert.ok(warned&&s.anchor.dragged>10,bottom)
  }
})
test('Levar · el ancla sube hasta la proa y desaparece',()=>{
  const {s,c}=ready('oceanis',10)
  sail(s,c,150,obey)
  while(s.anchor.goal)windlass(s,-5)
  sail(s,c,200)
  assert.equal(s.anchor,undefined)
})
test('Antes de fondear · velas abajo, parado y con cadena suficiente',()=>{
  const s=start('j80'),ground={depth:6,bottom:'sand'}
  assert.match(refusal(s,ground),/Arría/)
  s.rig=setTo('down')
  assert.match(refusal(s,ground),/Para/)
  s.speed=.2
  assert.equal(refusal(s,ground),undefined)
  assert.match(refusal(s,{depth:30,bottom:'mud'}),/Fondo 30 m · Máximo 18/)
  assert.match(refusal(start('ilca'),ground),/no lleva/)
})
test('El fondeo se guarda con la travesía y lo extraño se descarta',()=>{
  const {s,c}=ready('j80',12)
  sail(s,c,100,obey)
  const kept=JSON.parse(JSON.stringify(keepAnchor(s.anchor)))
  assert.ok(Math.abs(readAnchor(kept,'j80').out-s.anchor.out)<1e-9)
  for(const bad of [undefined,'x',{...kept,bottom:'lava'},{...kept,out:900},{...kept,x:null}])assert.equal(readAnchor(bad,'j80'),undefined)
  assert.equal(readAnchor(kept,'cat16'),undefined)
})

// Motors to one side of the first anchor and lays the second one there.
function second(s,c,side=1,ground={depth:6,bottom:'sand'}){
  const a=s.anchor,need=Math.round(.45*a.out)+5,perp=(c.from+90*side)*Math.PI/180
  const goal={x:a.x+Math.sin(perp)*need,z:a.z-Math.cos(perp)*need}
  for(let i=0;i<120*60;i++){
    const bow=roller(s),far=Math.hypot(goal.x-bow.x,goal.z-bow.z)
    if(far<2.5)break
    c.tiller=Math.max(-1,Math.min(1,-signed(Math.atan2(goal.x-bow.x,-(goal.z-bow.z))*180/Math.PI-s.heading)/30))
    s.engine.lever=.3
    step(s,c,1/60)
  }
  c.tiller=0
  s.engine.lever=0
  assert.equal(secondRefusal(s,c,ground),undefined)
  laySecond(s,c,ground)
}
test('Cabo · pesa poco: pide más largo que la cadena y aun así clava y aproa',()=>{
  assert.ok(heft('rope',40,tackle.j80)<4&&heft('chain',40,tackle.j80)===12)
  assert.match(refusal(Object.assign(start('j80'),{rig:setTo('down'),speed:.2}),{depth:16,bottom:'sand'},'rope'),/Máximo 13/)
  for(const boat of ['j80','oceanis'])for(const wind of [6,12,20,25])for(const bottom of ['sand','mud']){
    const rope=ready(boat,wind,bottom,6,'rope'),chain=ready(boat,wind,bottom),label=[boat,wind,bottom].join(' ')
    sail(rope.s,rope.c,wind<10?420:300,obey)
    sail(chain.s,chain.c,wind<10?420:300,obey)
    const a=rope.s.anchor
    assert.match(anchorWords(rope.s,rope.c).title,/^Fondeado · \d+ m de cabo/,label)
    assert.equal(a.drag,0,label)
    assert.ok(a.out>chain.s.anchor.out,label)
    assert.ok(Math.abs(signed(rope.s.heading-rope.c.from))<40,label)
  }
})
test('Cabo · bornea dentro de su círculo, que es mayor que el de la cadena',()=>{
  const rope=ready('j80',14,'sand',6,'rope'),chain=ready('j80',14)
  sail(rope.s,rope.c,300,obey)
  sail(chain.s,chain.c,300,obey)
  assert.ok(swinging(rope.s)>swinging(chain.s)+5)
  const {s,c}=rope,{x,z}=s.anchor
  c.from=140
  sail(s,c,260,()=>assert.ok(Math.hypot(s.x-x,s.z-z)<=swinging(s)))
  assert.ok(Math.abs(signed(s.heading-140))<45)
  assert.ok(Math.hypot(s.anchor.x-x,s.anchor.z-z)<6)
})
test('Cabo · con el mismo largo corto garrea antes que la cadena',()=>{
  const drag=rode=>{
    const {s,c}=ready('oceanis',8,'sand',6,rode)
    sail(s,c,420,obey)
    s.engine.lever=0
    s.anchor.goal=25
    sail(s,c,90)
    c.wind=23
    let warned=false
    sail(s,c,200,()=>{warned||=/garrea/.test(anchorWords(s,c).title)})
    return {warned,dragged:s.anchor.dragged,hint:anchorWords(s,c).hint}
  }
  const rope=drag('rope'),chain=drag('chain')
  assert.ok(rope.warned&&rope.dragged>10)
  assert.match(rope.hint,/^Larga cabo hasta/)
  assert.ok(!chain.warned&&chain.dragged<1)
})
test('Dos anclas · antes hay que clavar la primera y separarse de ella',()=>{
  const {s,c}=ready('j80',14),ground={depth:6,bottom:'sand'}
  assert.match(secondRefusal(s,c,ground),/Clava antes/)
  sail(s,c,240,obey)
  assert.match(secondRefusal(s,c,ground),/Avanza hacia el viento/)
  // Straight up to the first anchor there is no angle between the two.
  for(let i=0;i<60*60&&/Avanza/.test(secondRefusal(s,c,ground));i++){s.engine.lever=.25;step(s,c,1/60)}
  assert.match(secondRefusal(s,c,ground),/Ábrete a un lado/)
  second(s,c)
  assert.equal(secondRefusal(s,c,ground),undefined)
  sail(s,c,200,obey)
  assert.equal(s.anchor.second.rode,'rope')
  assert.match(anchorWords(s,c).title,/dos anclas/)
})
test('Dos anclas · se reparten el tiro y el barco bornea menos',()=>{
  for(const boat of ['j80','oceanis'])for(const side of [1,-1]){
    const one=ready(boat,14),two=ready(boat,14),label=boat+' '+side
    sail(one.s,one.c,240,obey)
    sail(two.s,two.c,240,obey)
    second(two.s,two.c,side)
    sail(two.s,two.c,240,obey)
    const a=two.s.anchor,b=a.second
    assert.ok(a.load>60&&b.load>60,label)
    assert.ok(a.load+b.load<one.s.anchor.load*1.25,label)
    // All the way round: the boat with two stays inside both circles, and
    // the boat with one goes where the second rode would not let her.
    const inside=(s,from,more=0)=>Math.hypot(s.x-from.x,s.z-from.z)<=swinging(two.s,from)+more
    let escaped=0
    for(const from of [60,105,150,195,240,285,330,15]){
      one.c.from=two.c.from=from
      sail(two.s,two.c,150,()=>assert.ok(inside(two.s,a,1)&&inside(two.s,b,1),label+' '+from))
      sail(one.s,one.c,150,()=>{escaped+=!inside(one.s,b)})
    }
    assert.ok(escaped>60,label+' '+escaped)
    assert.ok(a.dragged<1&&b.dragged<1,label)
  }
})
test('Dos anclas · aguantan el viento con el que una sola garrea, y la segunda avisa si se arrastra',()=>{
  const blow=(two,bottom='sand')=>{
    const {s,c}=ready('j80',10,'mud')
    sail(s,c,300,obey)
    if(two)second(s,c,1,{depth:6,bottom})
    sail(s,c,240,obey)
    c.wind=30
    const seen=new Set()
    sail(s,c,240,()=>seen.add(anchorWords(s,c).title))
    return {s,seen:[...seen].join(' | ')}
  }
  const one=blow(false),two=blow(true),rock=blow(true,'rock')
  assert.match(one.seen,/¡El ancla garrea!/)
  assert.ok(one.s.anchor.dragged>10)
  assert.doesNotMatch(two.seen,/garrea/)
  assert.ok(two.s.anchor.dragged<1&&two.s.anchor.second.dragged<1)
  assert.match(rock.seen,/segunda ancla garrea|¡El ancla garrea!/)
})
test('Dos anclas · primero se leva la segunda y después la primera',()=>{
  const {s,c}=ready('oceanis',12)
  sail(s,c,240,obey)
  second(s,c)
  sail(s,c,200,obey)
  const out=s.anchor.out
  windlass(s,-5)
  assert.equal(s.anchor.out,out)
  assert.match(anchorWords(s,c).title,/Levando la segunda/)
  sail(s,c,200)
  assert.equal(s.anchor.second,undefined)
  while(s.anchor.goal)windlass(s,-5)
  sail(s,c,200)
  assert.equal(s.anchor,undefined)
})
test('El cabo y la segunda ancla se guardan con la travesía',()=>{
  const {s,c}=ready('j80',12,'sand',6,'rope')
  sail(s,c,300,obey)
  second(s,c)
  sail(s,c,100,obey)
  const kept=JSON.parse(JSON.stringify(keepAnchor(s.anchor))),back=readAnchor(kept,'j80')
  assert.equal(back.rode,'rope')
  assert.ok(Math.abs(back.second.x-s.anchor.second.x)<1e-9&&back.second.rode==='rope')
  assert.equal(readAnchor({...kept,rode:'goma'},'j80'),undefined)
  assert.equal(readAnchor({...kept,second:{...kept.second,out:900}},'j80').second,undefined)
  // What was saved before rope existed is chain.
  const {rode,second:_,...old}=kept
  assert.equal(readAnchor(old,'j80').rode,'chain')
})

test('Dos anclas · si el cabo de la segunda queda flojo al dar atrás, se cobra y clava',()=>{
  // The Oceanis opened to port of the first anchor used to wait for ever at «Clavando la segunda: 0 %».
  for(const boat of ['j80','oceanis'])for(const tiller of [.8,-.8]){
    const {s,c}=ready(boat,12,'sand',5,'rope'),ground={depth:5,bottom:'sand'}
    sail(s,c,300,obey)
    s.engine.lever=.3
    c.tiller=tiller
    for(let i=0;i<400&&secondRefusal(s,c,ground);i++)sail(s,c,1)
    laySecond(s,c,ground)
    s.engine.lever=0
    c.tiller=0
    const laid=s.anchor.second.goal
    sail(s,c,600,obey)
    assert.ok(s.anchor.second.set>=.45,boat+' '+tiller)
    assert.ok(s.anchor.second.goal<=laid,boat+' '+tiller)
    assert.match(anchorWords(s,c).hint,/Se reparten/,boat+' '+tiller)
  }
})
