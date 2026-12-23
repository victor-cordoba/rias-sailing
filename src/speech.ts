export type Tone='patron'|'nico'|'wilmer'|'gaspar'|'patrulla'
export type Line={name:string,text:string,tone:Tone}
// Centre and radius of the head in CSS pixels, and whether the camera sees it.
export type Mouth={x:number,y:number,r:number,seen:boolean}

export const pace=38
// Time to read a line once it is all on screen.
export const reading=(text:string)=>1+text.length*.026
export const spoken=(text:string,time:number)=>Math.min(text.length,Math.floor(time*pace))

const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export type Room={left:number,top:number,right:number,bottom:number}
// The balloon stays over the head, or under it when there is no room, and
// inside the free area. The tail always points at the mouth. `under` keeps
// the view ahead of the boat clear.
export function balloon(mouth:Mouth,w:number,h:number,room:Room,gap=26,under=false){
  const x=clamp(mouth.x-w*.5,room.left,Math.max(room.left,room.right-w))
  const above=!under&&mouth.y-mouth.r-gap-h>=room.top
  const y=clamp(above?mouth.y-mouth.r-gap-h:mouth.y+mouth.r+gap,room.top,Math.max(room.top,room.bottom-h))
  return {x,y,below:!above,tail:clamp(mouth.x-x,30,w-30)}
}

// Lines wait for their turn, and each stays long enough to be read.
export function chatter(){
  let queue:Line[]=[],time=0
  return {
    say(...lines:Line[]){queue=lines;time=0},
    step(dt:number){
      const line=queue[0]
      if(!line)return
      time+=dt
      if(time<line.text.length/pace+reading(line.text))return
      queue.shift()
      time=0
    },
    get line():Line|undefined{return queue[0]},
    get time(){return time},
    hush(){queue=[]}
  }
}

// One comic balloon that belongs to whoever is talking.
export function speech(parent:HTMLElement,brief=false){
  const box=document.createElement('div')
  box.className='speech'
  box.classList.toggle('brief',brief)
  box.hidden=true
  // Screen readers get the complete line once, never letter by letter.
  box.innerHTML='<b aria-hidden="true"></b><p aria-hidden="true"><span></span><span></span></p><i></i><em class="speech-aloud" role="status"></em>'
  parent.append(box)
  const name=box.querySelector('b')!,[said,rest]=box.querySelectorAll<HTMLElement>('p span'),aloud=box.querySelector('em')!
  let line:Line|undefined,shown=-1
  function say(next:Line,time:number){
    if(next!==line){
      line=next
      shown=-1
      box.dataset.tone=next.tone
      name.textContent=next.name
      aloud.textContent=next.name+': '+next.text
      box.hidden=false
      box.classList.remove('pop')
      void box.offsetWidth
      box.classList.add('pop')
    }
    const n=spoken(next.text,time)
    if(n===shown)return
    shown=n
    // The unsaid half keeps its room, so the balloon never changes size.
    said.textContent=next.text.slice(0,n)
    rest.textContent=next.text.slice(n)
    box.classList.toggle('done',n===next.text.length)
  }
  function place(mouth:Mouth,room:Room,under=false){
    if(box.hidden)return
    const at=balloon(mouth,box.offsetWidth,box.offsetHeight,room,26,under)
    box.style.translate=`${Math.round(at.x)}px ${Math.round(at.y)}px`
    box.style.setProperty('--tail',Math.round(at.tail)+'px')
    box.classList.toggle('below',at.below)
    box.classList.toggle('off',!mouth.seen)
  }
  function hush(){
    if(box.hidden)return
    line=undefined
    box.hidden=true
  }
  return {say,place,hush}
}
