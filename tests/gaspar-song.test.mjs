import test from 'node:test'
import assert from 'node:assert/strict'
import {calls,gasparPlayer,gasparSong,songRate} from '../src/gaspar-song.ts'
import {GameSound} from '../src/audio-output.ts'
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
  const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(value){this.value=value},setValueAtTime(value){this.value=value},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const node=()=>({
    gain:param(),frequency:param(),Q:param(),playbackRate:param(),
    connect(to){return to},disconnect(){this.gone=true}
  })
  const ctx={
    state:'running',destination:node(),sampleRate:24000,currentTime:0,
    createGain:node,createBiquadFilter:node,
    createAnalyser:()=>({...node(),getByteTimeDomainData(a){a.fill(128);a[0]+=this.sample||0}}),
    createOscillator:()=>({...node(),start(){},stop(){}}),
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
  const doc=globalThis.document,audio=globalThis.AudioContext,win=globalThis.window
  try{
    const listener={}
    globalThis.document={hidden:false,addEventListener(type,fn){listener[type]=fn}}
    globalThis.window={setTimeout,clearTimeout}
    globalThis.AudioContext=class{constructor(){return ctx}}
    const out=new GameSound()
    const mix=new SeascapeAudio(out),gaspar={kind:'gaspar'}
    const count=()=>sources.filter(s=>!s.loop).length
    mix.update(false,5,12,0,gaspar)
    assert.equal(sources.length,0)
    assert.ok(await out.enable())
    mix.update(false,5,12,0,{kind:'arroaces'})
    assert.equal(count(),0)
    out.setLevel(0)
    mix.update(false,5,12,0,gaspar)
    assert.equal(count(),0)
    out.setLevel(.4)
    mix.update(false,5,12,0,gaspar)
    // The short call is only for a song that cannot be downloaded.
    assert.equal(count(),0)
    await new Promise(r=>setTimeout(r,20))
    mix.update(false,5,12,0,gaspar)
    assert.equal(count(),1)
    globalThis.document.hidden=true
    listener.visibilitychange()
    mix.update(false,5,12,0,gaspar)
    assert.equal(ctx.state,'suspended')
    assert.ok(sources.at(-1).stopped)
    globalThis.document.hidden=false
    listener.visibilitychange()
    await Promise.resolve()
    mix.update(false,5,12,0,gaspar)
    assert.equal(count(),1)
    mix.update(false,5,12,0,{kind:'gaspar'})
    assert.equal(count(),2)
    mix.update(true,5,12,0,gaspar)
    assert.ok(sources.at(-1).stopped)
    // A paused game still allows the user to test the speaker.
    assert.ok(await out.enable())
    out.disable()
    assert.equal(out.running,false)
    assert.equal(ctx.state,'suspended')
    ctx.resume=async()=>{throw Error('bloqueado')}
    assert.equal(await out.enable(),false)
    assert.equal(out.failed,true)
    ctx.resume=async()=>{ctx.state='running'}
    assert.ok(await out.enable())
    assert.equal(out.failed,false)
  }finally{
    if(win===undefined)delete globalThis.window
    else globalThis.window=win
    if(doc===undefined)delete globalThis.document
    else globalThis.document=doc
    if(audio===undefined)delete globalThis.AudioContext
    else globalThis.AudioContext=audio
  }
})
