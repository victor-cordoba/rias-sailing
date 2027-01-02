import type {CinemaLens} from './cinema-lens.ts'
import type {State} from './sim.ts'

export type MovieSet={
  menu:HTMLElement,canvas:HTMLCanvasElement,boat:State,map:string,
  available:()=>boolean,release:()=>void,paused:()=>boolean,pause:(stop:boolean)=>void,
  viewfinder:(next?:CinemaLens)=>void,invalidate:()=>void,
  sky:HTMLSelectElement,liveSky:()=>boolean
}

// Load the instrument and its stylesheet only on demand. Keep the normal
// seven cameras, their order, the sky lessons and the title independent.
export function cinemaEntry(set:MovieSet){
  let session:ReturnType<typeof import('./cinema.ts').openCinema>|undefined
  const button=document.createElement('button')
  button.type='button'
  button.id='cinema-open'
  button.textContent='Modo cine'
  button.setAttribute('aria-haspopup','dialog')
  button.hidden=true
  set.menu.append(button)
  function check(){
    button.hidden=!set.available()
    button.style.display=button.hidden?'none':''
  }
  async function open(){
    if(session||button.disabled||!set.available())return
    button.disabled=true
    try{
      const {openCinema}=await import('./cinema.ts')
      if(!set.available())return
      set.release()
      session=openCinema(set,()=>{session=undefined})
    }catch(e){
      console.error(e)
      button.textContent='Reintentar cine'
    }finally{button.disabled=false}
  }
  button.onclick=open
  window.addEventListener('keydown',e=>{
    if(e.code!=='KeyC'||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||
      e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||
      document.querySelector('dialog[open]')||!set.available())return
    void open()
  })
  return {check,open,
    advance(dt:number){
      if(!session)return 1
      if(!set.available()){session.close(true);return 1}
      return session.advance(dt)
    },
    frame(){session?.frame()}
  }
}
