// One output for sailing and the arcade. Unlock it inside a real gesture,
// before constructing any of the wave, engine or speech synthesis graphs.
export const speakerIcon=`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor"/>
  <path class="waves" d="M21 11q5 5 0 10M25 7q9 9 0 18"/>
  <path class="muted" d="m21 12 8 8m0-8-8 8"/>
</svg>`

type Session={type:string}
type AudioWindow=Window & {webkitAudioContext?:typeof AudioContext}
type AudioNavigator=Navigator & {audioSession?:Session}

export class GameSound{
  private ctx?:AudioContext
  private master?:GainNode
  private analyser?:AnalyserNode
  private samples=new Uint8Array(512)
  private previousType?:string
  private change=0
  private gain=.6
  private restore=false
  enabled=false
  starting=false
  failed=false
  get running(){return !!this.enabled&&this.ctx?.state==='running'}
  get level(){return this.gain}
  get graph(){
    return this.ctx&&this.master?{ctx:this.ctx,out:this.master}:undefined
  }
  constructor(){
    const recover=(event?:Event)=>{
      if((event?.target as Element|null)?.closest?.('#audio,#express-sound,#sound-test'))return
      if(!document.hidden&&this.enabled&&!this.starting&&this.ctx?.state!=='running')
        void this.enable(false)
    }
    // WebKit can interrupt playback after lock, a call or a route change.
    // An event listener inside the gesture can resume where rAF cannot.
    for(const event of ['pointerup','keydown','touchend'])document.addEventListener(event,recover,{passive:true})
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){
        this.restore=this.enabled
        void this.ctx?.suspend().catch(()=>{})
      }else if(this.restore){
        this.restore=false
        recover()
      }
    })
  }

  private route(active:boolean){
    try{
      const session=(navigator as AudioNavigator).audioSession
      if(!session)return
      if(active){
        this.previousType??=session.type
        session.type='playback'
      }else if(this.previousType!==undefined){
        session.type=this.previousType
        this.previousType=undefined
      }
    }catch{/* Audio Session is optional, even on Safari. */}
  }
  setLevel(volume:number){
    this.gain=Math.max(0,Math.min(1,volume))
    if(this.ctx&&this.master&&this.enabled)
      this.master.gain.setTargetAtTime(this.gain,this.ctx.currentTime,.012)
  }
  // Peak at the final bus, after mute and volume. A live context alone
  // cannot tell us that a sound actually reached the audio graph.
  peak(){
    if(!this.running||!this.analyser||!this.gain)return 0
    this.analyser.getByteTimeDomainData(this.samples)
    let peak=0
    for(const sample of this.samples)peak=Math.max(peak,Math.abs(sample-128))
    return peak/128
  }
  private connect(){
    if(!this.ctx||this.ctx.state==='closed'){
      const Context=globalThis.AudioContext??(window as AudioWindow).webkitAudioContext
      if(!Context)throw Error('Web Audio')
      const ctx=this.ctx=new Context()
      const master=this.master=ctx.createGain()
      master.gain.value=0
      const analyser=this.analyser=ctx.createAnalyser()
      analyser.fftSize=this.samples.length
      master.connect(analyser)
      analyser.connect(ctx.destination)
    }
    return this.ctx
  }
  // A short double bell makes the opt-in audible even with the game paused.
  private bell(ctx:AudioContext){
    for(const [delay,hz,volume] of [[0,660,.18],[.13,990,.1]]){
      const start=ctx.currentTime+delay
      const source=ctx.createOscillator(),gain=ctx.createGain()
      source.frequency.value=hz
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(volume,start+.008)
      gain.gain.exponentialRampToValueAtTime(.0001,start+.43)
      source.connect(gain).connect(this.master!)
      source.onended=()=>gain.disconnect()
      source.start(start)
      source.stop(start+.44)
    }
  }
  async enable(test=true){
    const token=++this.change
    this.starting=true
    this.failed=false
    let timeout:number|undefined
    try{
      this.route(true)
      const ctx=this.connect()
      const pending=ctx.resume()
      await Promise.race([pending,new Promise<void>(resolve=>{timeout=window.setTimeout(resolve,1600)})])
      if(token!==this.change)return false
      if(ctx.state!=='running')throw Error('Reproducción bloqueada')
      this.enabled=true
      this.setLevel(test?this.gain||.6:this.gain)
      if(test)this.bell(ctx)
      return true
    }catch{
      if(token===this.change){
        this.disable()
        this.failed=true
      }
      return false
    }finally{
      if(timeout!==undefined)window.clearTimeout(timeout)
      if(token===this.change)this.starting=false
    }
  }
  disable(){
    this.change++
    this.enabled=this.starting=this.restore=false
    if(this.ctx&&this.master){
      const now=this.ctx.currentTime
      this.master.gain.cancelScheduledValues(now)
      this.master.gain.setValueAtTime(0,now)
      void this.ctx.suspend().catch(()=>{})
    }
    this.route(false)
  }
}

export function showSound(button:HTMLElement,output:GameSound){
  const playing=output.running&&output.level>0
  const label=output.starting?'Activando sonido':output.failed?'Reintentar sonido':
    playing?'Silenciar':output.enabled?'Reanudar sonido':'Activar sonido'
  if(button.title!==label){
    button.title=label
    button.setAttribute('aria-label',label)
    button.setAttribute('aria-pressed',String(playing))
  }
}
