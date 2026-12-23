import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {forgetSong,gasparTrack,songFile,songHook,songLoop,songStart} from '../src/gaspar-track.ts'
import {engine} from '../src/express-audio.ts'
import {SeascapeAudio} from '../src/seascape-audio.ts'

function context(){
  const sources=[],param=()=>new Proxy({value:0},{get:(o,k)=>k==='value'?o.value:()=>{}})
  const node=()=>({gain:param(),frequency:param(),Q:param(),playbackRate:param(),pan:param(),
    connect(to){return to},disconnect(){this.gone=true},start(...a){this.from=a[1]},stop(){this.stopped=true}})
  const ctx={state:'running',sampleRate:24000,currentTime:0,destination:node(),
    createGain:node,createBiquadFilter:node,createStereoPanner:node,createOscillator:node,
    createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
    createBufferSource(){const s=node();sources.push(s);return s},
    decodeAudioData:async()=>({song:true})}
  return {ctx,songs:()=>sources.filter(s=>s.buffer?.song),calls:()=>sources.filter(s=>s.buffer&&!s.buffer.song&&!s.loop&&s.from===undefined).length,on:()=>sources.filter(s=>s.buffer?.song&&!s.stopped).length}
}
const settle=()=>new Promise(r=>setTimeout(r,5))
const withFetch=async(answer,run)=>{
  const before=globalThis.fetch
  globalThis.fetch=answer
  forgetSong()
  try{await run()}finally{globalThis.fetch=before}
}
const served=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})


test('Canción de Gaspar · si la descarga falla se pide una sola vez y no rompe nada',()=>{
  let asked=0
  return withFetch(async()=>{asked++;return {ok:false,status:404}},async()=>{
    const {ctx,on}=context(),song=gasparTrack(ctx,ctx.destination,.5),why={}
    for(let i=0;i<60;i++)song.cue(why)
    await settle()
    for(let i=0;i<60;i++)song.cue(why)
    assert.equal(asked,1)
    assert.ok(song.failed)
    assert.equal(on(),0)
    // The next scene gets its own chance.
    gasparTrack(ctx,ctx.destination,.5).preload()
    await settle()
    assert.equal(asked,2)
  })
})

test('Canción de Gaspar · un solo bucle, que se para y sigue por donde iba',()=>withFetch(served,async()=>{
  assert.ok(statSync(new URL('../public/'+songFile,import.meta.url)).size<1200000)
  assert.ok(Math.abs(songLoop-30*4*60/88)<.001,'treinta compases a 88')
  const {ctx,songs,on}=context(),song=gasparTrack(ctx,ctx.destination,.5),helm={}
  song.cue(helm);song.cue()
  await settle()
  assert.equal(on(),0,'no arranca si ya se había parado')
  song.cue(helm)
  assert.equal(on(),1)
  const [first]=songs()
  assert.ok(first.loop&&first.from===0)
  assert.equal(first.loopStart,songStart)
  assert.equal(first.loopEnd,songStart+songLoop)
  ctx.currentTime=songStart+songLoop+10
  song.cue()
  assert.equal(on(),0)
  song.cue(helm)
  assert.ok(Math.abs(songs()[1].from-songStart-10)<1e-6)
  song.cue({},songHook)
  assert.equal(on(),1)
  assert.equal(songs()[2].from,songHook)
}))

test('Canción de Gaspar · en Fariña acompaña al patrón, y a los demás solo en el rescate',()=>withFetch(served,async()=>{
  for(const aboard of [false,true]){
    const {ctx,on,songs,calls}=context(),motor=engine(false,ctx,ctx.destination,aboard),n=Number(aboard)
    if(!aboard){motor.sonar();assert.equal(calls(),1,'llamada corta mientras descarga')}
    await settle()
    assert.equal(on(),n)
    motor.pause(true);assert.equal(on(),0)
    motor.pause(false);assert.equal(on(),n)
    const before=songs().length
    motor.sonar()
    assert.equal(songs().length,before+1-n)
    if(!aboard)assert.equal(songs().at(-1).from,songHook)
    motor.stop();assert.equal(on(),0)
  }
}))

test('Canción de Gaspar · en la ría calla con la pausa, el silencio o la pestaña oculta',()=>withFetch(served,async()=>{
  const doc=globalThis.document
  globalThis.document={hidden:false}
  try{
    const {ctx,on,songs}=context(),output={running:true,level:.6,graph:{ctx,out:ctx.destination}},gaspar={kind:'gaspar'}
    const mix=new SeascapeAudio(output),step=(aboard=true,paused=false,visit)=>mix.update(paused,5,12,0,visit,aboard)
    step(false,false,{kind:'arroaces'});await settle();assert.equal(on(),0)
    step();await settle();assert.equal(on(),1)
    for(let i=0;i<60;i++)step()
    assert.equal(on(),1)
    step(true,false,gaspar);assert.equal(songs().length,1,'ya está a bordo')
    step(true,true);assert.equal(on(),0)
    step();assert.equal(on(),1)
    output.level=0;step();assert.equal(on(),0)
    output.level=.6;step();assert.equal(on(),1)
    globalThis.document.hidden=true;step();assert.equal(on(),0)
    globalThis.document.hidden=false;ctx.currentTime=9;step();assert.equal(on(),1)
    step(false);assert.equal(on(),0)
    step(false,false,gaspar);assert.equal(songs().at(-1).from,songHook)
    step(false);assert.equal(on(),0)
    step();assert.equal(songs().at(-1).from,0,'vuelve a empezar al tomar el timón')
  }finally{
    if(doc===undefined)delete globalThis.document
    else globalThis.document=doc
  }
}))
