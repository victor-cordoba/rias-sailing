import test from 'node:test'
import assert from 'node:assert/strict'
import {calls,gasparPlayer,gasparSong,songRate} from '../src/gaspar-song.ts'
import {SeascapeAudio} from '../src/seascape-audio.ts'

test('Cuatro llamadas distintas de Gaspar, duración de la ayuda y margen para mezclar',()=>{
  const a=gasparSong(),b=gasparSong()
  assert.deepEqual(a,b)
  assert.equal(a.length/songRate,2.65)
  assert.equal(calls.length,4)
  assert.ok(calls[3]+.55<a.length/songRate)
  let top=0
  for(const v of a)top=Math.max(top,Math.abs(v))
  assert.ok(top>.6&&top<.75)
  assert.equal(a[0],0)
  assert.equal(a[a.length-1],0)
  for(const t of calls){
    const part=a.subarray(Math.floor((t+.28)*songRate),Math.floor((t+.4)*songRate))
    assert.ok(part.reduce((sum,v)=>sum+v*v,0)/part.length>.001)
  }
})

function mixer(){
  const sources=[]
  const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(){}})
  const node=()=>({
    gain:param(),frequency:param(),Q:param(),playbackRate:param(),
    connect(to){return to},disconnect(){this.gone=true}
  })
  const ctx={
    state:'running',destination:node(),sampleRate:24000,currentTime:0,
    createGain:node,createBiquadFilter:node,
    createBuffer(channels,length,hz){
      const data=new Float32Array(length)
      return {channels,length,hz,getChannelData:()=>data}
    },
    createBufferSource(){
      const s={...node(),start(){sources.push(this)},stop(){this.stopped=true}}
      return s
    },
    async resume(){this.state='running'},
    async suspend(){this.state='suspended'}
  }
  return {ctx,sources}
}

test('Un solo aviso por aparición aunque lleguen fotogramas, una pausa o un final tardío',()=>{
  const {ctx,sources}=mixer(),guest=gasparPlayer(ctx,ctx.destination),event={}
  guest.signal()
  assert.equal(sources.length,0)
  for(let i=0;i<60;i++)guest.signal(event)
  assert.equal(sources.length,1)
  guest.stop()
  guest.signal(event)
  assert.equal(sources.length,1)
  assert.ok(sources[0].gone&&sources[0].stopped)
  guest.signal({})
  sources[0].onended()
  guest.signal()
  assert.equal(sources.length,2)
  assert.ok(sources[1].gone&&sources[1].stopped)
})

test('En la ría solo se oye a Gaspar con sonido activo y sin duplicarlo tras el silencio',async()=>{
  const {ctx,sources}=mixer()
  const doc=globalThis.document,audio=globalThis.AudioContext
  try{
    globalThis.document={hidden:false,addEventListener(){}}
    globalThis.AudioContext=class{constructor(){return ctx}}
    const mix=new SeascapeAudio(),gaspar={kind:'gaspar'}
    const count=()=>sources.filter(s=>!s.loop).length
    mix.update(.4,false,5,12,0,gaspar)
    assert.equal(sources.length,0)
    assert.ok(await mix.enable())
    mix.update(.4,false,5,12,0,{kind:'arroaces'})
    assert.equal(count(),0)
    mix.update(0,false,5,12,0,gaspar)
    assert.equal(count(),0)
    mix.update(.4,false,5,12,0,gaspar)
    assert.equal(count(),1)
    globalThis.document.hidden=true
    mix.update(.4,false,5,12,0,gaspar)
    assert.equal(ctx.state,'suspended')
    assert.ok(sources.at(-1).stopped)
    globalThis.document.hidden=false
    mix.update(.4,false,5,12,0,gaspar)
    assert.equal(count(),1)
    mix.update(.4,false,5,12,0,{kind:'gaspar'})
    assert.equal(count(),2)
    mix.update(.4,true,5,12,0,gaspar)
    assert.ok(sources.at(-1).stopped)
  }finally{
    if(doc===undefined)delete globalThis.document
    else globalThis.document=doc
    if(audio===undefined)delete globalThis.AudioContext
    else globalThis.AudioContext=audio
  }
})
