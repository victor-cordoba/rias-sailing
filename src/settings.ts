// Los mandos de Ajustes: fichas, interruptores y rosa de viento sobre las
// listas y deslizadores del documento, que siguen guardando cada valor.
import {bearingLabel} from './wind-dial.ts'

const winds=['norte','nornoreste','noreste','estenoreste','este','estesureste','sureste','sursureste',
  'sur','sursuroeste','suroeste','oestesuroeste','oeste','oestenoroeste','noroeste','nornoroeste']
export const windPoint=(from:number)=>winds[Math.round(((from%360+360)%360)/22.5)%16]
/** Los nombres de la escala Beaufort, hasta la fuerza que ofrece el juego. */
export const windWord=(knots:number)=>
  knots<1?'Calma':knots<4?'Ventolina':knots<7?'Flojito':knots<11?'Flojo':knots<17?'Bonancible':knots<22?'Fresquito':'Fresco'
/** Rumbo del dedo sobre la rosa, con el norte arriba y de cinco en cinco grados. */
export const dialBearing=(x:number,y:number)=>(Math.round(Math.atan2(x,-y)*180/Math.PI/5)*5+360)%360

const qualityNotes:Record<string,string>={
  '1':'La que menos batería gasta.',
  '1.5':'Buena imagen y movimiento fluido.',
  '2':'Más nitidez. Gasta más batería.',
  '3':'Con la escena reflejada en el agua. Pide un dispositivo potente.'
}
const hulls:Record<string,string>={
  j80:'<path class="sail" d="M31 3v26H13zM33 5q12 13 14 24H33z"/><path d="M8 32h46l-5 6H13z"/>',
  oceanis:'<path class="sail" d="M29 2v25H11zM31 3q14 12 18 24H31z"/><path d="M6 31h11l3-3h18l4 3h14l-5 8H10z"/>',
  cat16:'<path class="sail" d="M29 3q-13 12-13 25h15zM32 7q8 11 10 21H32z"/><path d="M9 30h44M12 33h42l-5 4H14z"/>',
  ilca:'<path class="sail" d="M36 4q-15 11-19 25h19z"/><path d="M13 32h36l-5 5H16z"/>'
}
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T

export function settingsControls(){
  const refreshers:(()=>void)[]=[]
  const refresh=()=>{for(const show of refreshers)show()}
  // Los cambios que hace el propio juego no lanzan eventos: se relee la lista.
  function pick(list:HTMLSelectElement,value:string){
    if(list.disabled||list.value===value)return
    list.value=value
    list.dispatchEvent(new Event('change',{bubbles:true}))
    refresh()
  }
  const label=(list:HTMLElement)=>document.querySelector<HTMLLabelElement>('label[for="'+list.id+'"]')
  for(const list of document.querySelectorAll<HTMLSelectElement>('#settings select.native')){
    list.tabIndex=-1
    list.setAttribute('aria-hidden','true')
    const title=label(list)
    if(!title)continue
    // El rótulo abriría la lista oculta en iPhone.
    title.removeAttribute('for')
    title.id=list.id+'-label'
    const group=document.createElement('div')
    group.className='choice'
    group.dataset.for=list.id
    group.setAttribute('role','group')
    group.setAttribute('aria-labelledby',title.id)
    const chips=Array.from(list.options,option=>{
      const chip=document.createElement('button')
      chip.type='button'
      chip.dataset.value=option.value
      const [name,kind]=option.text.split(' · ')
      const text=document.createElement('span')
      text.textContent=name
      if('cards' in list.dataset){
        chip.innerHTML='<svg viewBox="0 0 60 42" aria-hidden="true">'+(hulls[option.value]??'')+'</svg>'
        const more=document.createElement('small')
        more.textContent=kind??''
        text.append(more)
      }else if('sky' in list.dataset)chip.innerHTML='<i aria-hidden="true"></i>'
      chip.append(text)
      chip.onclick=()=>pick(list,option.value)
      return chip
    })
    group.append(...chips)
    list.after(group)
    refreshers.push(()=>{
      for(const chip of chips){
        chip.disabled=list.disabled
        chip.setAttribute('aria-pressed',String(chip.dataset.value===list.value))
      }
    })
  }
  for(const toggle of document.querySelectorAll<HTMLButtonElement>('#settings .toggle')){
    const list=byId<HTMLSelectElement>(toggle.dataset.for!)
    const {on='on',off='off'}=toggle.dataset
    toggle.onclick=()=>pick(list,list.value===on?off:on)
    refreshers.push(()=>{
      toggle.disabled=list.disabled
      toggle.setAttribute('aria-checked',String(list.value===on))
    })
  }
  const quality=byId<HTMLSelectElement>('quality'),note=byId('quality-note')
  refreshers.push(()=>{note.textContent=qualityNotes[quality.value]??''})

  const rose=byId('wind-rose'),from=byId<HTMLInputElement>('wind-from'),strength=byId<HTMLInputElement>('wind')
  const arrow=byId('wind-arrow'),point=byId('wind-point'),word=byId('wind-word')
  let finger:number|undefined
  function turn(e:PointerEvent){
    const box=rose.getBoundingClientRect()
    const value=String(dialBearing(e.clientX-box.x-box.width/2,e.clientY-box.y-box.height/2))
    if(value===from.value)return
    from.value=value
    from.dispatchEvent(new Event('input',{bubbles:true}))
  }
  rose.addEventListener('pointerdown',e=>{
    if(from.disabled||finger!==undefined)return
    finger=e.pointerId
    rose.setPointerCapture(finger)
    turn(e)
  })
  rose.addEventListener('pointermove',e=>{if(e.pointerId===finger)turn(e)})
  for(const end of ['pointerup','pointercancel','lostpointercapture'] as const)
    rose.addEventListener(end,e=>{if(e.pointerId===finger)finger=undefined})
  function wind(){
    arrow.setAttribute('transform','rotate('+from.value+')')
    point.textContent=windPoint(+from.value)
    word.textContent=windWord(+strength.value)
    from.setAttribute('aria-valuetext',windPoint(+from.value)+', '+bearingLabel(+from.value))
    rose.classList.toggle('fixed',from.disabled)
  }
  refreshers.push(wind)
  refresh()
  return refresh
}
