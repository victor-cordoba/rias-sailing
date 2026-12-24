import type {Side} from './deck-work.ts'

// The sheets are worked where they are: a ring over each winch follows it on
// screen. A flick away, or a tap, pulls the rope out of the jaws. Pulling
// towards you and holding hauls it in.
export const slip=14,hold=190
/** What a finger means so far: metres are pixels, down is positive. */
export function gesture(dy:number,ms:number,bitten:boolean):'free'|'haul'|undefined{
  if(dy<-slip&&bitten)return 'free'
  if(dy>slip/2||ms>=hold&&dy>=-slip)return 'haul'
}
export function deckTouch(root:HTMLElement,act:{free(side:Side):void,haul(side:Side|undefined):void,bitten(side:Side):boolean}){
  const pads=(['port','starboard'] as const).map(side=>{
    const pad=root.querySelector<HTMLButtonElement>('#grab-'+side)!
    let finger:number|undefined,from=0,began=0,done:'free'|'haul'|undefined,timer=0
    function decide(dy:number){
      // A finger that rested first may still flick the rope out.
      if(done==='haul'&&dy<-slip){act.haul(undefined);done=undefined}
      if(done)return
      done=gesture(dy,performance.now()-began,act.bitten(side))
      if(done==='free')act.free(side)
      if(done==='haul')act.haul(side)
    }
    function end(tap:boolean){
      if(finger===undefined)return
      finger=undefined
      clearTimeout(timer)
      if(done==='haul')act.haul(undefined)
      else if(tap&&!done&&act.bitten(side))act.free(side)
      pad.classList.remove('working')
    }
    pad.addEventListener('pointerdown',e=>{
      if(finger!==undefined)return
      e.preventDefault()
      finger=e.pointerId;from=e.clientY;began=performance.now();done=undefined
      pad.setPointerCapture(e.pointerId)
      pad.classList.add('working')
      timer=window.setTimeout(()=>decide(0),hold+5)
    })
    pad.addEventListener('pointermove',e=>{if(e.pointerId===finger)decide(e.clientY-from)})
    pad.addEventListener('pointerup',e=>{if(e.pointerId===finger)end(true)})
    for(const type of ['pointercancel','lostpointercapture'] as const)pad.addEventListener(type,e=>{if(e.pointerId===finger)end(false)})
    pad.addEventListener('contextmenu',e=>e.preventDefault())
    // Keyboard and assistive technology: up lets go, down or space hauls.
    pad.addEventListener('keydown',e=>{
      if(e.key==='ArrowUp'||e.key==='Enter'){e.preventDefault();e.stopPropagation();act.free(side)}
      if(e.key==='ArrowDown'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)act.haul(side)}
    })
    pad.addEventListener('keyup',e=>{if(e.key==='ArrowDown'||e.key===' '){e.preventDefault();e.stopPropagation();act.haul(undefined)}})
    pad.addEventListener('blur',()=>act.haul(undefined))
    return {side,pad,state:pad.querySelector<HTMLElement>('.sheet-state')!,tip:pad.querySelector<HTMLElement>('.sheet-tip')!}
  })
  return {
    /** Screen pixels of each winch, or nothing while it is out of view. */
    place(at:(side:Side)=>{x:number,y:number}|undefined){
      for(const {side,pad} of pads){
        const p=at(side)
        pad.classList.toggle('away',!p)
        const room=pad.offsetWidth/2+14
        if(p)pad.style.translate=Math.max(room,Math.min(innerWidth-room,p.x)).toFixed(1)+'px '+p.y.toFixed(1)+'px'
      }
    },
    show(side:Side,pull:number,state:string,tip:string){
      const {pad,state:word,tip:advice}=pads[side==='port'?0:1]
      pad.style.setProperty('--pull',String(pull))
      if(word.textContent!==state)word.textContent=state
      if(advice.textContent!==tip)advice.textContent=tip
      pad.classList.toggle('wanted',!!tip)
      pad.classList.toggle('up',tip==='Suelta')
    }
  }
}
