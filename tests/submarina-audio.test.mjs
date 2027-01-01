import assert from 'node:assert/strict'
import test from 'node:test'
import {rande} from '../src/navigation.ts'
import {randeField} from '../src/rande-audio.ts'
import {earMix,submergedLevel,waterHearing} from '../src/submarina-audio.ts'

test('El oído cruza siete centímetros sin cambios de signo ni saltos',()=>{
  for(const invalid of [undefined,NaN,Infinity,-Infinity]){
    assert.equal(earMix(invalid),0)
    assert.deepEqual(submergedLevel(invalid),{dry:1,low:0,cutoff:1080})
  }
  assert.equal(earMix(-.035),0)
  assert.equal(earMix(0),.5)
  assert.equal(earMix(.035),1)
  let last=0
  for(let i=-50;i<=50;i++){
    const mix=earMix(i/1000)
    assert.ok(mix>=last&&mix-last<.022)
    assert.ok(Math.abs(mix+earMix(-i/1000)-1)<1e-12)
    last=mix
  }
})

test('La pérdida de brillo aumenta con la inmersión sin anular la señal grave',()=>{
  let last=submergedLevel(.035)
  for(const depth of [.04,.5,1,1.25,4,9,12]){
    const now=submergedLevel(depth)
    assert.equal(now.dry,0)
    assert.ok(now.low>0&&now.low<last.low)
    assert.ok(now.cutoff>=340&&now.cutoff<last.cutoff)
    last=now
  }
  assert.equal(last.cutoff,340)
})

test('El paso bajo Rande cede gradualmente al agua y respeta el abrigo del camarote',()=>{
  const at=(depthBelowWave,extra)=>randeField(28,rande.bearing-90,{...rande,depthBelowWave,...extra})
  const air=at(-1),line=at(0),wet=at(.08)
  assert.equal(air.transmission,1)
  assert.equal(line.transmission,.55)
  assert.equal(at(0,{interior:true}).transmission,.48)
  assert.equal(at(undefined,{submerged:true}).transmission,.1)
  assert.equal(at(.08,{interior:true}).transmission,wet.transmission)
  assert.ok(Math.abs(wet.transmission-.1)<1e-10)
  for(const [i,v] of air.voices.entries()){
    assert.ok(Math.abs(line.voices[i].level/v.level-.55)<1e-10)
    assert.ok(Math.abs(wet.voices[i].level/v.level-.10)<1e-10)
    assert.equal(wet.voices[i].pan,v.pan)
  }
})

function graph(){
  const all=[]
  function param(){
    return {changes:[],setTargetAtTime(...args){this.changes.push(args)}}
  }
  function node(){
    const bus={gain:param(),Q:param(),frequency:param(),next:[],
      connect(n){this.next.push(n);return n},
      disconnect(){this.next=[]}}
    all.push(bus)
    return bus
  }
  const ctx={currentTime:0,createGain:node,createBiquadFilter:node},master=node(),out=node()
  const {update,clear}=waterHearing(ctx,master,out)
  return {at(t,z){ctx.currentTime=t;update(z)},clear,all,master,out}
}

test('Con la cámara seca solo hay una salida. Al sumergirse, dos vías con rampas',()=>{
  const {at,all,master,out}=graph()
  for(let i=0;i<50;i++)at(i*.05,-2)
  assert.equal(all.length,2)
  assert.deepEqual(master.next,[out])
  at(3,.025)
  const [air,filter]=master.next
  assert.equal(filter.type,'lowpass')
  assert.equal(air.next[0],out)
  assert.equal(filter.next[0].next[0],out)
  at(3.1,1.25)
  assert.equal(all.length,5)
  assert.deepEqual(air.gain.changes.at(-1),[0,3.1,.032])
  assert.deepEqual(filter.gain.changes,[])
  assert.deepEqual(filter.frequency.changes.at(-1),[submergedLevel(1.25).cutoff,3.1,.055])
  at(5,-1)
  assert.equal(master.next.length,2,'No se corta al recuperar un fotograma lento')
  assert.deepEqual(air.gain.changes.at(-1),[1,5,.032])
  at(5.4,1)
  at(5.7)
  at(6.10)
  assert.equal(master.next.length,2)
  at(6.16)
  assert.deepEqual(master.next,[out])
  assert.ok(all.slice(2).every(n=>!n.next.length))
})

test('Pausar bajo el agua desconecta el filtro y permite volver a cubierta o al fondo',()=>{
  const {at,clear,all,master,out}=graph()
  for(let i=0;i<10;i++){
    at(i,1)
    assert.equal(master.next.length,2)
    clear()
    clear()
    assert.ok(all.every(n=>!n.next.length))
    at(i+.2)
    assert.deepEqual(master.next,[out])
  }
})
