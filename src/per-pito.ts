// The whistle and the bell of the PER lessons: what each signal is made of,
// second by second, and how it sounds. A short blast lasts about a second
// and a prolonged one four to six, by rule 32 of the RIPA.
export type Note={kind:'larga'|'corta'|'repique'|'golpe',at:number,long:number}
/** L prolonged, c short, r short and rapid, b five seconds of bell, g one stroke of it. */
export type Signal=string
const lengths={L:['larga',4.5,1],c:['corta',1,.8],r:['corta',.6,.35],b:['repique',5,1],g:['golpe',.35,1.1]} as const

export function notes(signal:Signal):Note[]{
  let at=0
  const out:Note[]=[]
  for(const [i,sign] of [...signal].entries()){
    const [kind,long,rest]=lengths[sign as keyof typeof lengths]
    out.push({kind,at,long})
    // Two prolonged blasts of a stopped ship stand some two seconds apart.
    at+=long+(signal==='LL'&&!i?2:rest)
  }
  return out
}
/** Seconds that the drawn band spans: the same for all, so that a short blast looks short. */
export const span=15
export const lasts=(signal:Signal)=>Math.max(...notes(signal).map(n=>n.at+n.long))
const count=(n:number,one:string,many:string)=>n===1?'una '+one:['','','dos','tres','cuatro','cinco'][n]+' '+many
/** The signal told in words: «una larga y dos cortas». */
export function words(signal:Signal){
  const runs:string[]=[]
  for(const [run] of signal.matchAll(/L+|c+|r+|b+|g+/g)){
    const n=run.length
    runs.push(run[0]==='L'?count(n,'larga','largas'):run[0]==='c'?count(n,'corta','cortas'):run[0]==='r'?count(n,'corta','cortas y rápidas'):
      run[0]==='b'?'repique de campana':count(n,'campanada','campanadas'))
  }
  return runs.length>1?runs.slice(0,-1).join(', ')+' y '+runs.at(-1):runs[0]
}

type Graph={ctx:AudioContext,out:AudioNode}
/** Plays a signal. `big` is the deep whistle of a ship. Returns how to stop it. */
export function sound({ctx,out}:Graph,signal:Signal,big=false){
  const bus=ctx.createGain(),start=ctx.currentTime+.08
  bus.connect(out)
  const sources:OscillatorNode[]=[]
  const tone=(hz:number,type:OscillatorType,from:number,to:number,into:AudioNode)=>{
    const o=ctx.createOscillator()
    o.type=type
    o.frequency.value=hz
    o.connect(into)
    o.start(from)
    o.stop(to)
    sources.push(o)
  }
  function blast(at:number,long:number){
    const gain=ctx.createGain(),soft=ctx.createBiquadFilter()
    soft.type='lowpass'
    soft.frequency.value=big?900:1700
    soft.connect(gain).connect(bus)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(.16,at+.06)
    gain.gain.setValueAtTime(.16,at+long-.1)
    gain.gain.linearRampToValueAtTime(0,at+long)
    for(const hz of big?[147,148.4,220]:[311,313,392])tone(hz,'sawtooth',at,at+long,soft)
  }
  function stroke(at:number,loud:number){
    // A bell is no chord: its partials do not line up.
    for(const [ratio,share,ring] of [[1,1,1.5],[2.02,.6,1],[2.74,.45,.7],[4.1,.25,.35]]){
      const gain=ctx.createGain()
      gain.connect(bus)
      gain.gain.setValueAtTime(loud*share,at)
      gain.gain.exponentialRampToValueAtTime(.0001,at+ring)
      tone(620*ratio,'sine',at,at+ring,gain)
    }
  }
  for(const n of notes(signal)){
    const at=start+n.at
    if(n.kind==='larga'||n.kind==='corta')blast(at,n.long)
    else if(n.kind==='golpe')stroke(at,.16)
    else for(let t=0;t<n.long;t+=.24)stroke(at+t,.09)
  }
  return ()=>{
    for(const o of sources)try{o.stop()}catch{/* Already over. */}
    bus.disconnect()
  }
}
