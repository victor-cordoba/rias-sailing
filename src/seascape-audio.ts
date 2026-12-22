import {gasparPlayer} from './gaspar-song.ts'
import type {Visit} from './arroaces.ts'

// Paisaje sonoro sintético. El reloj de audio evita agudos al acelerar el paseo.
function mix(ctx:AudioContext){
  const master=ctx.createGain()
  master.gain.value=0
  master.connect(ctx.destination)
  const guest=gasparPlayer(ctx,master)
  const noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate)
  for(let channel=0;channel<2;channel++){
    const a=noise.getChannelData(channel)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  function layer(hz:number,rate:number){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    source.buffer=noise
    source.loop=true
    source.playbackRate.value=rate
    filter.type='bandpass'
    filter.frequency.value=hz
    filter.Q.value=.75
    gain.gain.value=0
    source.connect(filter).connect(gain).connect(master)
    source.start()
    return gain.gain
  }
  const sea=layer(220,.79),wake=layer(1700,1),air=layer(510,1.09)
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
  let next=4,last=-1
  function play(volume:number,speed:number,wind:number,time:number){
    const t=ctx.currentTime
    if(t-last<.05)return
    last=t
    const surge=.5+.3*Math.sin(time*2*Math.PI/7.6)+.2*Math.sin(time*2*Math.PI/5.3)
    const breeze=Math.min(1,wind/25),run=Math.min(1,Math.abs(speed)/9)
    master.gain.setTargetAtTime(Math.min(1,volume),t,.025)
    sea.setTargetAtTime(.26+.22*surge+.14*breeze,t,.18)
    wake.setTargetAtTime((.1+.23*surge)*run,t,.12)
    air.setTargetAtTime((.18+.08*Math.sin(t*.73))*breeze,t,.4)
    if(t>=next){
      const pan=Math.random()*1.4-.7,hz=840+Math.random()*280
      gull(t,pan,hz)
      if(Math.random()<.6)gull(t+.61,pan+.11,hz*.92)
      next=t+15+Math.random()*26
    }
  }
  let strike:GainNode|undefined
  // A hollow hull knock or the longer scrape of a grounding. Short-lived
  // sources share the ambient gain and exist only after explicit opt-in.
  function knock(ground:boolean,closing:number){
    const t=ctx.currentTime,d=ground ? .46 : .22
    const body=ctx.createOscillator(),grit=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter(),ring=ctx.createGain()
    strike?.disconnect()
    const out=strike=ctx.createGain()
    out.connect(master)
    out.gain.setValueAtTime(0,t)
    out.gain.linearRampToValueAtTime(.05+.29*Math.min(1,closing/4),t+.005)
    out.gain.exponentialRampToValueAtTime(.0001,t+d)
    body.frequency.setValueAtTime(ground?105:175,t)
    body.frequency.exponentialRampToValueAtTime(55,t+.14)
    ring.gain.value=ground ? .22 : .65
    body.connect(ring).connect(out)
    grit.buffer=noise
    filter.type='bandpass'
    filter.frequency.value=ground?1350:640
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
      splashBus.connect(master)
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
    signal.connect(master)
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
    signal?.disconnect()
    signal=undefined
    guest.stop()
    splashBus?.disconnect()
    splashBus=undefined
    strike?.disconnect()
    strike=undefined
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.value=0
    last=-1
  }
  return {play,mute,knock,splash,guest,horn}
}

export class SeascapeAudio{
  private ctx?:AudioContext
  private sound?:ReturnType<typeof mix>
  private active=false
  private unlocked=false
  private readonly aboard={}

  knock(ground:boolean,closing:number){
    if(this.active&&this.unlocked&&this.ctx?.state==='running'&&!document.hidden)
      this.sound?.knock(ground,closing)
  }

  splash(side:number,vault:boolean){
    if(this.active&&this.unlocked&&this.ctx?.state==='running'&&!document.hidden)
      this.sound?.splash(side,vault)
  }

  horn(){
    if(this.active&&this.unlocked&&this.ctx?.state==='running'&&!document.hidden)this.sound?.horn()
  }
  async enable():Promise<boolean>{
    try{
      const ctx=this.ctx??=new AudioContext()
      if(!this.sound){
        this.sound=mix(ctx)
        document.addEventListener('visibilitychange',()=>{
          if(document.hidden)this.update(0,true,0,0,0)
        })
      }
      await ctx.resume()
      this.unlocked=this.active=ctx.state==='running'
      return this.active
    }catch{return false}
  }
  update(volume:number,paused:boolean,speedKnots:number,windKnots:number,time:number,visit?:Visit,gasparAboard=false){
    const ctx=this.ctx,sound=this.sound
    if(!ctx||!sound||!this.unlocked)return
    if(paused||volume<=0||document.hidden){
      if(this.active){
        this.active=false
        sound.mute()
        void ctx.suspend().catch(()=>{})
      }
      return
    }
    if(!this.active){
      this.active=true
      void ctx.resume().catch(()=>{this.active=false})
    }
    sound.play(volume,speedKnots,windKnots,time)
    sound.guest.signal(gasparAboard?this.aboard:visit?.kind==='gaspar'?visit:undefined)
  }
}
