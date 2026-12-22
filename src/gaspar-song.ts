// Original two-and-a-half-second sting. The voice is a little formant
// synthesizer. No samples, external voices, microphone or network access.
export const songRate=24000
const tau=2*Math.PI,beat=.585,lead=.22
const clip=(v:number)=>Math.min(1,Math.max(0,v))
const note=(midi:number)=>440*2**((midi-69)/12)
export const calls=[lead,lead+beat,lead+beat*2,lead+beat*3] as const

// A damped resonator, with continuously variable centre frequency.
function band(width:number){
  const r=Math.exp(-Math.PI*width/songRate)
  let a=0,b=0
  return (pulse:number,hz:number)=>{
    const y=(1-r)*pulse+2*r*Math.cos(tau*hz/songRate)*a-r*r*b
    b=a;a=y
    return y
  }
}

export function gasparSong(){
  const pcm=new Float32Array(Math.round(2.65*songRate))
  let seed=9185
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  }
  function add(start:number,duration:number,gain:number,sample:(t:number)=>number){
    const a=Math.round(start*songRate),b=Math.min(pcm.length,a+Math.ceil(duration*songRate))
    for(let i=a;i<b;i++){
      const t=(i-a)/songRate,env=Math.min(1,t/.002,(b-i-1)/(.011*songRate))
      pcm[i]+=env*gain*sample(t)
    }
  }
  function voice(at:number,pitch:number,size:number,gain:number){
    const f1=band(95),f2=band(120),f3=band(178),f4=band(260),hiss=band(2800)
    let phase=0,last=0
    add(at,.522,gain,t=>{
      // /g/ closure and release, first /a/, hiss, then /p/ and stressed /ar/.
      const r=noise(),v=t<.18?t-.034:t-.253
      const open=clip(v/.026),stressed=t>.205,roll=clip((t-.409)/.07)
      const hz=pitch*(stressed?1.13-.24*clip(v/.25):.95+.1*open)
      phase=(phase+hz*(1+.008*r)/songRate)%1
      const pulse=phase<.47?.5-.5*Math.cos(Math.PI*phase/.47):
        phase<.68?Math.cos((phase-.47)*Math.PI/.42):0
      const delta=(pulse-last)*52
      last=pulse
      const voiced=stressed?clip(v/.009)*clip((.515-t)/.059):.78*clip(v/.012)*clip((.14-t)/.024)+.28*clip(t/.015)*clip((.033-t)/.01)
      const trill=t>.412?1-.96*Math.max(0,Math.sin((t-.412)*tau*33)):1
      const burst=6*clip(1-Math.abs(t-.03)/.008)+8*clip(1-Math.abs(t-.242)/.012)
      const input=(delta+.04*r)*voiced*trill+r*burst
      const vowel=.86*f1(input,size*(360+388*open-260*roll))+
        .62*f2(input,size*((stressed?850:1710)*(1-open)+1260*open+220*roll))+
        .42*f3(input,size*(2500-230*roll))+.19*f4(input,3470*size)
      const s=clip((t-.119)/.021)*clip((.206-t)/.026)
      return vowel+.093*roll*voiced*r+1.14*s*hiss(r,5510)+.023*burst*r
    })
  }
  // A short pickup, a syncopated bass and a descending answer at the end.
  for(const [b,n,d] of [[0,69,.095],[.107,74,.22],[.71,81,.164],[1.3,78,.137],[1.52,76,.166],[2.26,81,.27],[2.51,74,.14]]){
    const hz=note(n)
    add(b,d,.137,t=>Math.sin(tau*hz*(t+.0028*Math.exp(-t*64))+.28*Math.sin(35*t))*Math.exp(-t*7))
  }
  for(const [i,at] of calls.entries()){
    const hz=note([38,35,33,38][i])
    add(at-.026,.41,.33,t=>Math.exp(-t*5)*(Math.sin(tau*hz*t)+.32*Math.sin(tau*2*hz*t)))
    add(at-.036,.21,.34,t=>Math.exp(-t*20)*Math.sin(tau*(48*t+2.6*(1-Math.exp(-40*t)))))
    let last=0
    for(const lag of [.07,.361])add(at+lag,.082,.04,t=>{
      const r=noise(),h=r-last
      last=r
      return h*Math.exp(-44*t)
    })
    if(i%2)add(at-.04,.162,.18,t=>Math.exp(-t*27)*(noise()+.48*Math.sin(tau*166*t)))
    const reply=note([45,47,40,33][i])
    add(at+.377,.137,.22,t=>Math.sin(tau*reply*t)*Math.exp(-6*t))
    for(const n of [[57,62,64,66],[54,57,59,62],[52,55,59,61],[54,57,60,64]][i]){
      const w=tau*note(n)
      add(at+.025,.294,.078,t=>Math.exp(-t*7.4)*Math.sin(w*t+1.34*Math.sin(2*w*t)*Math.exp(-t*15)))
      add(at+.341,.116,.067,t=>Math.exp(-t*15)*Math.sin(w*t+.81*Math.sin(2*w*t)))
    }
    const pitch=note([50,54,52,47][i])
    voice(at+(i===2?.03:0),pitch,1,.365)
    voice(at+(i===2?.043:.015),pitch*.77,.91,i===3?.163:.096)
  }
  let peak=0
  for(const v of pcm)peak=Math.max(peak,Math.abs(v))
  for(let i=0;i<pcm.length;i++)pcm[i]=.72*pcm[i]/peak
  return pcm
}

// Build once when the user unlocks each soundscape. One source per
// encounter. The parent gain controls the level and context suspension.
export function gasparPlayer(ctx:AudioContext,target:AudioNode){
  const pcm=gasparSong(),buffer=ctx.createBuffer(1,pcm.length,songRate)
  buffer.getChannelData(0).set(pcm)
  let live:AudioBufferSourceNode|undefined
  function stop(){
    if(!live)return
    live.stop()
    live.disconnect()
    live=undefined
  }
  function play(){
    stop()
    const source=live=ctx.createBufferSource()
    source.buffer=buffer
    source.connect(target)
    source.onended=()=>{
      source.disconnect()
      if(live===source)live=undefined
    }
    source.start()
  }
  let announced:object|undefined
  function signal(event?:object){
    if(event===announced)return
    announced=event
    if(event)play()
    else stop()
  }
  return {signal,stop}
}
