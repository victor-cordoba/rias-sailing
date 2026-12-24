import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,defaults,signed} from '../src/sim.ts'
import {anchorWords,catenary,hanging,keepAnchor,letGo,readAnchor,refusal,roller,swinging,windlass} from '../src/anchor.ts'
import {idle} from '../src/engine.ts'
import {setTo} from '../src/reef.ts'

const ready=(boat,wind,bottom='sand',depth=6)=>{
  const s=Object.assign(start(boat),{heading:40,speed:.3,rig:setTo('down'),engine:idle()}),c={...defaults(),wind,from:15}
  letGo(s,{depth,bottom})
  return {s,c}
}
// Someone who only reads the notice and does what it says.
function obey(s,c){
  const {hint}=anchorWords(s,c)
  if(/^Larga cadena/.test(hint))windlass(s,5)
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
