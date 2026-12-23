// Gaspar's own song, cut by scripts/cancion: two bars of music, the first
// chorus and a loop of thirty bars that comes round to his name again.
import {stamped} from './assets.ts'
export const songFile='./sonido/gaspar.m4a'
export const songLoop=81.817868
// The file repeats its first moments after the loop, so the padding that an
// encoder adds at either end is never heard.
export const songStart=6.135
// Just before the first «Gaspar», for the scenes where he only drops by.
export const songHook=4.93

let song:Promise<AudioBuffer>|undefined
async function load(ctx:AudioContext){
  const answer=await fetch(stamped(songFile))
  if(!answer.ok)throw Error('Canción '+answer.status)
  const data=await answer.arrayBuffer()
  // A minute and a half at 48 kHz takes 34 MB on a phone. At 32 kHz, 23.
  let decoder:BaseAudioContext=ctx
  try{decoder=new OfflineAudioContext(2,1,32000)}catch{/* An older browser keeps its own rate. */}
  return decoder.decodeAudioData(data)
}
export const forgetSong=()=>{song=undefined}

export function gasparTrack(ctx:AudioContext,target:AudioNode,level:number){
  let track:AudioBuffer|undefined,failed=false,asked=false
  let current:object|undefined,last:object|undefined,place=0
  let live:{source:AudioBufferSourceNode,volume:GainNode,at:number,from:number}|undefined
  function preload(){
    if(asked)return
    asked=true
    song??=load(ctx)
    // Nobody waits for the music. Without it he falls back on his short call.
    song.then(ready=>{track=ready;begin()},()=>{song=undefined;failed=true})
  }
  function begin(){
    if(!current||live||!track)return
    const source=ctx.createBufferSource(),volume=ctx.createGain(),at=ctx.currentTime,from=place
    source.buffer=track
    source.loop=true
    source.loopStart=songStart
    source.loopEnd=songStart+songLoop
    volume.gain.setValueAtTime(0,at)
    volume.gain.setTargetAtTime(level,at,.05)
    source.connect(volume).connect(target)
    source.onended=()=>volume.disconnect()
    source.start(at,from)
    live={source,volume,at,from}
  }
  function end(){
    if(!live)return
    const {source,volume,at,from}=live,t=ctx.currentTime,heard=from+t-at
    place=heard<songStart+songLoop?heard:songStart+(heard-songStart)%songLoop
    live=undefined
    volume.gain.cancelScheduledValues(t)
    volume.gain.setTargetAtTime(0,t,.07)
    source.stop(t+.5)
  }
  // One cue per reason to play. Repeating it changes nothing, dropping it
  // stops the song, and the same reason later carries on where it was.
  function cue(why?:object,from=0){
    if(why===current)return
    end()
    current=why
    if(!why)return
    if(why!==last){place=from;last=why}
    preload()
    begin()
  }
  return {cue,preload,get failed(){return failed},get ready(){return !!track}}
}
