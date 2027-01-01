import {gasparPlayer} from './gaspar-song.ts'
import {gasparTrack,songHook} from './gaspar-track.ts'
import type {GameSound} from './audio-output.ts'
import type {Visit} from './arroaces.ts'
import {sound as speedOfSound,squall,strike} from './storm.ts'
import {randeAudio,type RandeListener} from './rande-audio.ts'
import {waterHearing} from './submarina-audio.ts'
import {waveGain,type WaveContact} from './ola-sonido.ts'

// Paisaje sonoro sintético. El reloj de audio evita agudos al acelerar el paseo.
export function mix(ctx:AudioContext,out:AudioNode){
  const master=ctx.createGain()
  master.gain.value=0
  const hull=ctx.createGain()
  const passage=randeAudio(ctx,hull,master)
  // Conserva la mezcla directa. El envío solo tiene salida cerca de Rande.
  function aboard(node:AudioNode){
    node.connect(master)
    node.connect(hull)
  }
  const hearing=waterHearing(ctx,master,out)
  const guest=gasparPlayer(ctx,master),song=gasparTrack(ctx,out,.62)
  const noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate)
  for(let channel=0;channel<2;channel++){
    const a=noise.getChannelData(channel)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  const waves=waveGain(ctx)
  function layer(hz:number,rate:number,local=false,pulse?:GainNode){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    source.buffer=noise
    source.loop=true
    source.playbackRate.value=rate
    filter.type='bandpass'
    filter.frequency.value=hz
    filter.Q.value=.75
    gain.gain.value=0
    source.connect(filter).connect(gain)
    if(local)aboard(pulse?gain.connect(pulse):gain)
    else gain.connect(master)
    source.start()
    return gain.gain
  }
  const sea=layer(220,.79,true,waves.body),wake=layer(1700,1,true,waves.spray),air=layer(510,1.09)
  // Rain: the hiss of the drops on the sea and their patter on deck. The
  // squall also howls in the rigging, a narrow band that rises with it.
  const hiss=layer(5200,1.31),patter=layer(1350,.93,true)
  const whistle=ctx.createBiquadFilter(),howl=ctx.createGain()
  {
    const source=ctx.createBufferSource()
    source.buffer=noise
    source.loop=true
    source.playbackRate.value=.87
    whistle.type='bandpass'
    whistle.frequency.value=430
    whistle.Q.value=7
    howl.gain.value=0
    source.connect(whistle).connect(howl).connect(master)
    source.start()
  }
  // Thunder is brown noise that rolls: seven seconds made once, the first
  // time a storm sounds, and read from a different point by every clap.
  let roll:AudioBuffer|undefined
  function rolling(){
    const made=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate),a=made.getChannelData(0)
    const beat=Math.round(ctx.sampleRate*.13)
    let last=0,from=.6,to=.6,peak=0
    for(let i=0;i<a.length;i++){
      if(i%beat===0){from=to;to=.25+.75*Math.random()}
      last=(last+.02*(Math.random()*2-1))/1.02
      const k=i%beat/beat
      a[i]=last*(from+(to-from)*k*k*(3-2*k))
      peak=Math.max(peak,Math.abs(a[i]))
    }
    for(let i=0;i<a.length;i++)a[i]/=peak
    return made
  }
  /** A clap `delay` seconds from now. Near, it cracks and then rolls; far,
      only the low roll arrives, softer and slower. `side` is -1 to 1. */
  function thunder(delay:number,distance:number,side:number,bolt:boolean){
    roll??=rolling()
    const t=ctx.currentTime+delay,near=Math.min(1,Math.max(0,1-(distance-500)/5000))
    const bus=ctx.createGain(),pan=ctx.createStereoPanner()
    pan.pan.value=Math.max(-.8,Math.min(.8,side*(.35+.45*near)))
    // A close clap must hit hard without ever clipping the output.
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-9
    limit.ratio.value=12
    limit.attack.value=.002
    // The compressor adds make-up gain of its own: take it back.
    const trim=ctx.createGain()
    trim.gain.value=.42
    bus.connect(limit).connect(trim).connect(pan).connect(master)
    const loud=(.34+.62*near*near)*(bolt?1:.6)
    let end=t
    // The clap itself and its echo off the hills of the ría.
    for(const [after,share] of [[0,1],[1.1+Math.random()*.9,.5],[2.9+Math.random()*1.4,.28]]){
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
      const at=t+after,length=4.6+2.6*(1-near)+Math.random()
      source.buffer=roll
      source.loop=true
      filter.type='lowpass'
      filter.frequency.setValueAtTime(90+(after?260:900)*near,at)
      filter.frequency.exponentialRampToValueAtTime(110,at+length)
      level.gain.setValueAtTime(.0001,at)
      const rise=.03+.5*(1-near),top=loud*share*2.3
      level.gain.exponentialRampToValueAtTime(top,at+rise)
      // It holds while it rolls and only then dies away.
      level.gain.linearRampToValueAtTime(top*.42,at+rise+length*.45)
      level.gain.exponentialRampToValueAtTime(.0001,at+length)
      source.connect(filter).connect(level).connect(bus)
      source.start(at,Math.random()*6)
      source.stop(at+length)
      end=Math.max(end,at+length)
    }
    if(bolt&&near>.4){
      // The crack of a close bolt: the air tears in three or four snaps.
      const crack=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),level=ctx.createGain()
      crack.buffer=noise
      filter.type='highpass'
      filter.frequency.value=700
      level.gain.setValueAtTime(0,t)
      let at=t
      for(let i=0;i<4;i++){
        level.gain.setValueAtTime(.0001,at)
        level.gain.exponentialRampToValueAtTime(.2*near*near*(1-i*.18),at+.004)
        level.gain.exponentialRampToValueAtTime(.0001,at+.05+Math.random()*.07)
        at+=.07+Math.random()*.1
      }
      crack.connect(filter).connect(level).connect(bus)
      crack.start(t,Math.random()*3,at-t+.2)
    }
    const done=ctx.createConstantSource()
    done.onended=()=>pan.disconnect()
    done.start(t)
    done.stop(end+.1)
  }
  function gull(at:number,pan:number,hz:number){
    const voice=ctx.createOscillator(),level=ctx.createGain(),pos=ctx.createStereoPanner()
    voice.type='triangle'
    pos.pan.value=pan
    const f=voice.frequency
    f.setValueAtTime(hz*.74,at)
    f.exponentialRampToValueAtTime(hz*1.19,at+.08)
    f.exponentialRampToValueAtTime(hz,at+.19)
    f.exponentialRampToValueAtTime(hz*.62,at+.45)
    const a=level.gain
    a.setValueAtTime(0,at)
    a.linearRampToValueAtTime(.032,at+.06)
    a.exponentialRampToValueAtTime(.0001,at+.49)
    voice.connect(level).connect(pos).connect(master)
    voice.start(at)
    voice.stop(at+.5)
  }
  // Auxiliary diesel: a low firing note with its harmonics and exhaust splutter.
  let diesel:{notes:OscillatorNode[],level:GainNode,throb:GainNode}|undefined
  function engine(power?:number){
    const t=ctx.currentTime
    if(power===undefined){
      diesel?.level.gain.setTargetAtTime(0,t,.25)
      return
    }
    if(!diesel){
      const level=ctx.createGain(),throb=ctx.createGain(),tone=ctx.createBiquadFilter()
      level.gain.value=0
      throb.gain.value=.6
      tone.type='lowpass'
      tone.frequency.value=420
      const notes=[1,2,3.02,.5].map((_,i)=>{
        const note=ctx.createOscillator(),part=ctx.createGain()
        note.type=i<2?'sawtooth':'triangle'
        part.gain.value=[.5,.26,.2,.35][i]
        note.connect(part)
        if(i===3)part.connect(throb.gain)
        else part.connect(throb)
        note.start()
        return note
      })
      throb.connect(tone).connect(level)
      aboard(level)
      diesel={notes,level,throb}
    }
    const hz=27+31*Math.abs(power)
    diesel.notes.forEach((n,i)=>n.frequency.setTargetAtTime(hz*[1,2,3.02,.5][i],t,.2))
    diesel.level.gain.setTargetAtTime(.1+.13*Math.abs(power),t,.2)
  }
  let next=ctx.currentTime+2.3,last=-1
  function play(volume:number,speed:number,wind:number,time:number,gust?:number,sight=0,ear?:RandeListener,contact?:WaveContact){
    const t=ctx.currentTime
    if(!ear)passage.stop()
    waves.update(time,last>=0,contact)
    if(t-last<.05)return
    last=t
    hearing.update(ear?.depthBelowWave)
    if(ear)passage.update(time,sight,ear)
    const surge=.5+.3*Math.sin(time*2*Math.PI/7.6)+.2*Math.sin(time*2*Math.PI/5.3)
    const breeze=Math.min(1,wind/25),run=Math.min(1,Math.abs(speed)/9)
    master.gain.setTargetAtTime(Math.min(1,volume),t,.025)
    sea.setTargetAtTime(.44+.34*surge+.18*breeze,t,.18)
    wake.setTargetAtTime(.028+(.18+.31*surge)*run,t,.12)
    air.setTargetAtTime((.24+.095*Math.sin(t*.73))*breeze,t,.4)
    const wet=gust===undefined?0:.55+.45*gust
    hiss.setTargetAtTime(.2*wet,t,.5)
    patter.setTargetAtTime(.17*wet,t,.5)
    howl.gain.setTargetAtTime(gust===undefined?0:(.05+.3*gust)*breeze,t,.6)
    whistle.frequency.setTargetAtTime(390+230*(gust??0)+26*Math.sin(t*1.9),t,.3)
    // No gull flies in a storm.
    if(t>=next&&gust===undefined){
      const pan=Math.random()*1.4-.7,hz=840+Math.random()*280
      gull(t,pan,hz)
      if(Math.random()<.6)gull(t+.61,pan+.11,hz*.92)
      next=t+15+Math.random()*26
    }
  }
  let strike:GainNode|undefined
  // A hollow hull knock or the longer scrape of a grounding. Short-lived
  // sources share the ambient gain and exist only after explicit opt-in.
  // A ballasted keel lands with a deep thud and grinds on for a second.
  function knock(ground:boolean,closing:number,heavy=false){
    const t=ctx.currentTime,d=heavy?1.25:ground ? .46 : .22
    const body=ctx.createOscillator(),grit=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter(),ring=ctx.createGain()
    strike?.disconnect()
    const out=strike=ctx.createGain()
    aboard(out)
    out.gain.setValueAtTime(0,t)
    out.gain.linearRampToValueAtTime(.05+(heavy?.5:.29)*Math.min(1,closing/(heavy?2.6:4)),t+.005)
    out.gain.exponentialRampToValueAtTime(.0001,t+d)
    body.frequency.setValueAtTime(heavy?88:ground?105:175,t)
    body.frequency.exponentialRampToValueAtTime(heavy?38:55,t+(heavy?.3:.14))
    ring.gain.value=heavy?.9:ground ? .22 : .65
    body.connect(ring).connect(out)
    grit.buffer=noise
    filter.type='bandpass'
    filter.frequency.value=heavy?420:ground?1350:640
    filter.Q.value=.7
    grit.connect(filter).connect(out)
    body.start(t)
    body.stop(t+d)
    grit.start(t,Math.random()*3,d)
    grit.onended=()=>{out.disconnect();if(strike===out)strike=undefined}
  }
  let splashBus:GainNode|undefined
  function splash(side:number,vault:boolean){
    const t=ctx.currentTime,d=vault?.65:.42
    if(!splashBus){
      splashBus=ctx.createGain()
      aboard(splashBus)
    }
    const wave=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    const level=ctx.createGain(),pan=ctx.createStereoPanner()
    pan.pan.value=Math.min(.85,Math.max(-.85,side*.18))
    filter.type='bandpass'
    filter.Q.value=.65
    filter.frequency.setValueAtTime(2250,t)
    filter.frequency.exponentialRampToValueAtTime(362,t+d)
    level.gain.setValueAtTime(.001,t)
    level.gain.exponentialRampToValueAtTime(vault?.44:.29,t+.032)
    level.gain.exponentialRampToValueAtTime(.0001,t+d)
    wave.buffer=noise
    wave.connect(filter).connect(level).connect(pan).connect(splashBus)
    wave.start(t,Math.random()*3,d)
    wave.onended=()=>pan.disconnect()
  }
  let signal:GainNode|undefined
  function horn(){
    const now=ctx.currentTime
    signal?.disconnect()
    signal=ctx.createGain()
    aboard(signal)
    const gain=signal.gain
    gain.setValueAtTime(0,now)
    gain.linearRampToValueAtTime(.115,now+.03)
    gain.linearRampToValueAtTime(.089,now+.55)
    gain.linearRampToValueAtTime(0,now+.74)
    for(const hz of [266,399,531]){
      const note=ctx.createOscillator()
      note.frequency.setValueAtTime(hz*.975,now)
      note.frequency.linearRampToValueAtTime(hz,now+.04)
      note.connect(signal)
      note.start(now)
      note.stop(now+.75)
    }
  }
  function mute(){
    passage.stop()
    signal?.disconnect()
    signal=undefined
    guest.stop()
    splashBus?.disconnect()
    splashBus=undefined
    strike?.disconnect()
    strike=undefined
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setValueAtTime(0,ctx.currentTime)
    hearing.clear()
    waves.clear()
    last=-1
  }
  return {play,engine,mute,knock,splash,guest,song,horn,thunder}
}

export class SeascapeAudio{
  private ctx?:AudioContext
  private sound?:ReturnType<typeof mix>
  private active=false
  private output:GameSound
  constructor(output:GameSound){this.output=output}
  private aboard?:object
  private star=false
  private heard=-1
  // On while Gaspar is on show in the crew selector, with the game paused.
  show(star:boolean){this.star=star}

  knock(ground:boolean,closing:number,heavy=false){
    if(this.active&&this.output.running&&this.ctx?.state==='running'&&!document.hidden)
      this.sound?.knock(ground,closing,heavy)
  }

  splash(side:number,vault:boolean){
    if(this.active&&this.output.running&&this.ctx?.state==='running'&&!document.hidden)
      this.sound?.splash(side,vault)
  }

  horn(){
    if(this.active&&this.output.running&&this.ctx?.state==='running'&&!document.hidden)this.sound?.horn()
  }
  update(paused:boolean,speedKnots:number,windKnots:number,time:number,visit?:Visit,gasparAboard=false,portrait=false,engine?:number,stormy=false,sight=0,ear?:RandeListener,contact?:WaveContact){
    const graph=this.output.graph,starring=this.star||portrait&&gasparAboard
    const silent=document.hidden||!this.output.running||!this.output.level||!graph
    if(silent||paused&&!starring){
      if(this.active)this.sound?.mute()
      this.active=false
      this.sound?.song.cue()
      return
    }
    if(!this.sound||this.ctx!==graph.ctx){
      this.ctx=graph.ctx
      this.sound=mix(graph.ctx,graph.out)
    }
    const {song,guest}=this.sound
    // His song plays for as long as he steers, poses or swims alongside. It
    // carries on from the selector to the boat, and starts again from the
    // top the next time he is chosen.
    this.aboard=starring||gasparAboard?this.aboard??{}:undefined
    const visitor=visit?.kind==='gaspar'&&!paused?visit:undefined
    song.cue(this.aboard??visitor,this.aboard?0:songHook)
    if(paused){
      if(this.active)this.sound.mute()
      this.active=false
      return
    }
    this.active=true
    this.sound.play(1,speedKnots,windKnots,time,stormy?squall(time):undefined,sight,ear,contact)
    // Thunder leaves with the flash and arrives when sound has crossed the
    // distance: count the seconds to know how far the bolt fell.
    const hit=stormy?strike(time):undefined
    if(hit&&hit.n!==this.heard&&hit.age<1){
      this.heard=hit.n
      this.sound.thunder(Math.max(0,hit.distance/speedOfSound-hit.age),hit.distance,Math.sin((hit.bearing-sight)*Math.PI/180),hit.bolt)
    }
    this.sound.engine(engine)
    guest.signal(song.failed?this.aboard??visitor:undefined)
  }
}
