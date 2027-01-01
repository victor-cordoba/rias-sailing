import test from 'node:test'
import assert from 'node:assert/strict'
import {waveReport,waveGain} from '../src/ola-sonido.ts'

test('Se ignora el primer ajuste sobre el agua, y el histórico no genera otro golpe tras una pausa o un salto',()=>{
  const flow=waveReport(),ride={impacts:[],sterns:[]}
  flow.observe(24,ride)
  const send=(t,a,b)=>{
    if(a)ride.impacts.unshift({time:t,strength:a})
    if(b)ride.sterns.unshift({time:t,strength:b})
    flow.observe(t,ride)
    return flow.read()
  }
  assert.equal(send(24+2/30,.09),undefined)
  assert.deepEqual(send(24+6/30,.4),{time:24.2,bow:.4,stern:0})
  assert.equal(send(24+7/30),undefined)
  assert.deepEqual(send(25,0,.31),{time:25,bow:0,stern:.31})
  assert.equal(send(40,.2),undefined)
  assert.equal(send(4,.45),undefined)
  flow.observe(4.2,undefined)
  assert.equal(flow.read(),undefined)
  assert.equal(send(4.4,.27),undefined)
})

function mock(){
 const changes=[]
 const ctx={currentTime:0,createGain:()=>({gain:{
   cancelScheduledValues(){},setValueAtTime(v,t){changes.push([v,t,0])},setTargetAtTime(...args){changes.push(args)}
 }})}
 return {ctx,changes,fx:waveGain(ctx)}
}

test('El golpe entra en el siguiente fotograma aunque no hayan pasado 50 ms, sin duplicar llamadas',()=>{
 const {ctx,fx,changes}=mock()
 fx.update(29,false)
 ctx.currentTime=1/30
 const event={time:29+1/30,bow:.5,stern:0}
 fx.update(event.time,true,event)
 assert.equal(changes.length,4)
 assert.deepEqual(changes[0],[1.44,1/30,.009])
 assert.equal(changes[1][0],1)
 assert.ok(Math.abs(changes[1][1]-(1/30+.027))<1e-10)
 assert.equal(changes[2][1],1/30)
 fx.update(event.time,true,event)
 fx.update(30,true,event)
 assert.equal(changes.length,4)
 fx.clear()
 assert.deepEqual(changes.slice(4),[[1,1/30,0],[1,1/30,0]])
 fx.update(30.5,false,{...event,time:30.5})
 fx.update(30.5,true,{...event,time:30.5})
 assert.equal(changes.length,6)
})

test('A 24, 30 o 60 fps el reloj es el instante de la simulación y la intensidad queda acotada',()=>{
 for(const fps of [24,30,60]){
  const {ctx,fx,changes}=mock()
  for(let i=0;i<fps*2;i++){
   ctx.currentTime=i/fps
   const time=24+Math.round(i*60/fps)/60
   const hit=i===fps+1?{time,bow:1,stern:1}:undefined
   fx.update(time,i>0,hit)
  }
  assert.equal(changes.length,4)
  assert.equal(changes[0][0],1.6)
  assert.equal(changes[2][0],1.75)
  assert.equal(changes[0][1],(fps+1)/fps)
 }
})
