// Choosing the map, and a menu that only offers what the map has.
import {stamped} from './assets.ts'
import {caption,photo,zonesOf} from './places.ts'
import {groups,here,hereSaid,pinOf,sailTo} from './arrival.ts'
import {unpack,voyageKeyOf} from './saved.ts'
import './zones.css'
import {far,openWorld,sources,world,worlds,type WorldId} from './world.ts'

const notes:Record<WorldId,string>={
  rias:'La ría de Vigo, las Cíes y Baiona, con regatas y escuela',
  creus:'Cadaqués, el cabo y el golfo de Roses',
  eivissa:'Es Vedrà, Dalt Vila y la arena de Formentera',
  brava:'Begur, Calella, Llafranc y Palamós',
  bravasur:'Platja d’Aro, Sant Feliu, Tossa y Lloret',
  maresme:'Calella, Sant Pol, Arenys y Mataró, con el tren en la orilla',
  barcelona:'La Barceloneta, el Port Vell, el Fòrum y Badalona',
  garraf:'Castelldefels, las casetas de Garraf, Sitges y Vilanova',
  daurada:'Calafell, Torredembarra, Tamarit y la Tarragona romana',
  dauradasur:'Salou, Cambrils, Vandellòs y L’Ametlla de Mar',
  delta:'L’Ampolla, las muscleras, la boca del Ebro y La Ràpita'
}
/** Races, tours and lessons are laid out on the Rías. */
const only=['tours','open-tours','regatta','open-course','open-per','open-skies','open-drills','real-weather','real-now']
export type Trip={
  /** A place of the map on show: no need to open the page again. */
  start:(name:string)=>void,
  boat:()=>{boat:string,launch?:number}}
/** Every zone of the game on one screen, and the places of each. */
export function zonesScreen(trip:Trip){
  const screen=document.querySelector<HTMLDialogElement>('#zones-screen')!
  const all=document.getElementById('zones-all')!,one=document.getElementById('zones-one')!
  const title=document.getElementById('zones-title')!,body=screen.querySelector<HTMLElement>('.zones-body')!
  const back=document.getElementById('zones-back')!,lead=document.getElementById('zones-lead')!
  const nameOf=(id:WorldId)=>worlds.find(w=>w.id===id)!.name
  let leaving=false,opened:WorldId|undefined
  function card(name:string,note:string,src:string){
    const button=document.createElement('button'),image=new Image(320,170)
    button.type='button'
    image.alt=''
    image.loading='lazy'
    image.src=src
    button.append(image,caption(name,note))
    return button
  }
  {
    const maps=document.getElementById('maps')!,chart=document.getElementById('zones-map')!
    const drawing=new Image(720,384)
    drawing.alt=''
    drawing.loading='lazy'
    drawing.src=stamped('./ajustes/zonas.svg')
    chart.append(drawing)
    for(const group of groups){
      const part=document.createElement('div'),heading=document.createElement('h3'),grid=document.createElement('div')
      heading.textContent=group.name
      grid.className='zone-cards'
      for(const id of group.maps){
        const item=card(nameOf(id),notes[id],stamped('./ajustes/mapa-'+id+'.webp'))
        item.dataset.map=id
        item.setAttribute('aria-pressed',String(id===world.id))
        item.onclick=()=>show(id)
        grid.append(item)
        const pin=document.createElement('i'),{x,y}=pinOf(id)
        pin.style.left=x+'%'
        pin.style.top=y+'%'
        pin.classList.toggle('here',id===world.id)
        chart.append(pin)
      }
      part.append(heading,grid)
      maps.append(part)
      part.className='zone-part'
      const sign=document.createElement('button')
      sign.type='button'
      sign.dataset.group=group.maps[0]
      sign.textContent=group.name.replace('Islas Baleares','Ibiza')
      sign.classList.toggle('here',group.maps.includes(world.id))
      sign.onclick=()=>group.maps.length>1?part.scrollIntoView({block:'start',behavior:'smooth'}):show(group.maps[0])
      chart.append(sign)
    }
  }
  function leave(button:HTMLButtonElement,go:()=>void){
    if(leaving)return
    leaving=true
    button.classList.add('leaving')
    lead.textContent='Viajando…'
    // One frame, so that the press is seen before the page goes.
    requestAnimationFrame(()=>setTimeout(go))
  }
  function show(id?:WorldId){
    opened=id
    all.hidden=!!id
    one.hidden=back.hidden=!id
    title.textContent=id?nameOf(id):'¿A qué zona vas?'
    lead.textContent=id?'Toca un sitio y apareces allí con tu barco.':'Estás en '+hereSaid+'. Elige una zona y luego el sitio.'
    body.scrollTop=0
    if(!id)return
    const away=id!==world.id
    one.replaceChildren()
    let kept:string|null=null
    try{kept=away?localStorage.getItem(voyageKeyOf(id)):null}catch{}
    if(unpack(kept)){
      const resume=document.createElement('button')
      resume.type='button'
      resume.id='zones-resume'
      resume.append(caption('Seguir donde lo dejé','Tu última travesía en '+nameOf(id)))
      resume.onclick=()=>leave(resume,()=>sailTo({map:id}))
      one.append(resume)
    }
    const zones=zonesOf(id),chips=document.createElement('nav')
    chips.setAttribute('aria-label','Zonas de '+nameOf(id))
    if(zones.length>4)one.append(chips)
    for(const zone of zones){
      const part=document.createElement('div'),heading=document.createElement('h3'),grid=document.createElement('div')
      heading.textContent=zone.name
      grid.className='zone-cards'
      for(const [name,note] of zone.places){
        const item=card(name,note,photo(name))
        item.dataset.place=name
        item.onclick=()=>{
          if(away)leave(item,()=>sailTo({map:id,place:name,...trip.boat()}))
          else{screen.close();trip.start(name)}
        }
        grid.append(item)
      }
      part.className='zone-part'
      part.append(heading,grid)
      one.append(part)
      const chip=document.createElement('button')
      chip.type='button'
      chip.textContent=zone.name
      chip.onclick=()=>part.scrollIntoView({block:'start',behavior:'smooth'})
      chips.append(chip)
    }
    back.focus({preventScroll:true})
  }
  function open(id?:WorldId){
    leaving=false
    if(!screen.open)screen.showModal()
    show(id)
  }
  back.onclick=()=>show()
  document.getElementById('zones-close')!.onclick=()=>screen.close()
  screen.addEventListener('click',e=>{if(e.target===screen)screen.close()})
  screen.oncancel=e=>{if(opened){e.preventDefault();show()}}
  // The game listens to the arrows and the space bar behind it.
  screen.onkeydown=screen.onkeyup=e=>e.stopPropagation()
  // Safari may bring this page back from memory when the trip is undone.
  addEventListener('pageshow',e=>{if(e.persisted){leaving=false;if(screen.open)show(opened)}})
  return open
}
export function worldMenu(){
  document.querySelector('#open-zones small')!.textContent='Estás en '+hereSaid
  document.getElementById('zone-name')!.textContent=here
  document.querySelector<HTMLImageElement>('#change-zone img')!.src=stamped('./ajustes/mapa-'+world.id+'.webp')
  if(!far)return
  document.body.classList.add('far')
  document.body.style.setProperty('--credits',`'PNOA · ${sources} · CC BY 4.0'`)
  for(const id of only)document.getElementById(id)!.classList.add('rias-only')
  document.querySelector('[data-for=real-weather]')!.classList.add('rias-only')
  document.querySelector('#school h3')!.textContent='Regatas y escuela'
  document.querySelector('#ria small')!.textContent='A tu aire, por '+far.name
  const back=document.getElementById('back-rias')!
  back.hidden=false
  back.addEventListener('click',()=>openWorld('rias'))
}
