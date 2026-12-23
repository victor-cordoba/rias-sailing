import {gasparPlayer} from './gaspar-song.ts'
import {gasparTrack,songHook} from './gaspar-track.ts'

// The engine runs only after an explicit tap. The boat itself is fictional.
export function engine(jet:boolean,ctx:AudioContext,out:AudioNode,gasparAboard=false){
  const voice=ctx.createOscillator(),level=ctx.createGain()
  const thrum=ctx.createOscillator(),undertone=ctx.createGain()
  const siren=ctx.createOscillator(),warning=ctx.createGain()
  const filter=ctx.createBiquadFilter(),mix=ctx.createGain()
  mix.gain.value=.94
  mix.connect(out)
  const guest=gasparPlayer(ctx,mix),song=gasparTrack(ctx,mix,.62),aboard=gasparAboard?{}:undefined
  song.preload()
  song.cue(aboard)
  level.gain.value=warning.gain.value=0
  voice.type='sawtooth';thrum.type='triangle';siren.type='sine'
  filter.frequency.value=320
  voice.connect(filter).connect(level).connect(mix)
  undertone.gain.value=.68
  thrum.connect(undertone).connect(level)
  siren.connect(warning).connect(mix)
  voice.start();thrum.start();siren.start()
  const noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.72),ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  const wash=ctx.createBufferSource(),wind=ctx.createBiquadFilter(),foam=ctx.createGain()
  wash.buffer=noise;wash.loop=true
  wind.type='bandpass';wind.Q.value=.34;foam.gain.value=0
  wash.connect(wind).connect(foam).connect(mix);wash.start()
  function spray(delay:number,length:number,frequency:number,amplitude:number){
    const source=ctx.createBufferSource(),crack=ctx.createBiquadFilter(),env=ctx.createGain()
    const t=ctx.currentTime+delay
    source.buffer=noise
    crack.type='bandpass';crack.frequency.value=frequency;crack.Q.value=.57
    source.connect(crack).connect(env).connect(mix)
    env.gain.setValueAtTime(amplitude,t)
    env.gain.exponentialRampToValueAtTime(.0001,t+length)
    source.start(t,0,length)
  }
  let boom=false,paused=false
  return {
    pause(value:boolean){
      if(paused===value)return
      paused=value
      song.cue(value?undefined:aboard)
      if(value){
        mix.disconnect()
        guest.stop()
      }else{
        mix.gain.setValueAtTime(0,ctx.currentTime)
        mix.gain.setTargetAtTime(.94,ctx.currentTime,.012)
        mix.connect(out)
      }
    },
    sonar(gentle=false){
      // At the helm his song is already on. Otherwise he brings it along.
      if(!aboard){
        if(song.ready)song.cue({},songHook,4.2)
        else guest.signal({})
      }
      // Two short rising calls, followed by a comic splash.
      for(const lag of [0,.21]){
        const t=ctx.currentTime+lag,ping=ctx.createOscillator(),amp=ctx.createGain()
        ping.frequency.setValueAtTime(724,t)
        ping.frequency.exponentialRampToValueAtTime(lag?1650:1260,t+.14)
        amp.gain.setValueAtTime(.045,t)
        amp.gain.exponentialRampToValueAtTime(.0001,t+.24)
        ping.connect(amp).connect(mix)
        ping.start(t);ping.stop(t+.25)
      }
      if(gentle){
        spray(.42,.5,2100,.09)
        spray(1.62,.5,1150,.27)
        spray(3.34,.6,820,.24)
        return
      }
      spray(.05,.5,1360,.2)
      spray(1.34,.42,900,.16)
      spray(2.45,.55,980,.3)
      spray(3.06,.7,420,.42)
      spray(3.62,.66,620,.38)
    },
    // Starting lights: three low notes and a long one an octave above.
    beep(go:boolean){
      const t=ctx.currentTime,length=go?.95:.26
      for(const [ratio,gain] of [[1,.13],[2,.055],[3,.02]]){
        const osc=ctx.createOscillator(),amp=ctx.createGain()
        osc.type='square'
        osc.frequency.value=(go?880:440)*ratio
        amp.gain.setValueAtTime(.0001,t)
        amp.gain.exponentialRampToValueAtTime(gain,t+.008)
        amp.gain.setValueAtTime(gain,t+length*.62)
        amp.gain.exponentialRampToValueAtTime(.0001,t+length)
        osc.connect(amp).connect(mix)
        osc.start(t);osc.stop(t+length+.02)
      }
      if(go)spray(0,.8,520,.4)
    },
    thump(){
      const t=ctx.currentTime,osc=ctx.createOscillator(),amp=ctx.createGain()
      osc.frequency.setValueAtTime(132,t)
      osc.frequency.exponentialRampToValueAtTime(41,t+.16)
      amp.gain.setValueAtTime(.42,t)
      amp.gain.exponentialRampToValueAtTime(.0001,t+.27)
      osc.connect(amp).connect(mix)
      osc.start(t);osc.stop(t+.3)
      spray(.02,.22,1500,.16)
    },
    strike(hit:boolean){
      const t=ctx.currentTime,osc=ctx.createOscillator(),volume=ctx.createGain()
      osc.type=hit?'sawtooth':'triangle'
      osc.frequency.setValueAtTime(hit?188:692,t)
      osc.frequency.exponentialRampToValueAtTime(28,t+.22)
      volume.gain.setValueAtTime(hit?.21:.14,t)
      volume.gain.exponentialRampToValueAtTime(.0001,t+.34)
      osc.connect(volume).connect(mix)
      osc.start(t);osc.stop(t+.35)
      if(hit)spray(0,.39,960,.62)
      else for(let i=0;i<3;i++)spray(.054*i,.136,1890,.51)
    },
    update(speed:number,shock:boolean,threat=false){
      const t=ctx.currentTime,rpm=(jet?94:68)+Math.min(speed,375)*(jet?.56:.39)+2*Math.sin(t*5.2)
      if(!boom&&shock)spray(0,.67,180,.83)
      boom=shock
      voice.frequency.setTargetAtTime(shock?34:rpm,t,.045)
      filter.frequency.setTargetAtTime(295+speed*1.35,t,.12)
      thrum.frequency.setTargetAtTime(rpm*.508,t,.071)
      level.gain.setTargetAtTime(shock?.19:speed?.139:.077,t,.035)
      wind.frequency.setTargetAtTime(860+speed*2,t,.2)
      foam.gain.setTargetAtTime(Math.min(.17,.038+speed*.00075),t,.1)
      warning.gain.setTargetAtTime(threat?.032:0,t,.07)
      siren.frequency.setTargetAtTime(595+163*Math.sin(t*9.5),t,.045)
    },
    stop(){
      song.cue()
      guest.stop()
      mix.disconnect()
      for(const source of [voice,thrum,siren,wash])source.stop()
    }
  }
}
