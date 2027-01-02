// Choosing the map, and a menu that only offers what the map has.
import {stamped} from './assets.ts'
import {caption} from './places.ts'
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
export function worldMenu(){
  const maps=document.getElementById('maps')!
  for(const w of worlds){
    const card=document.createElement('button'),image=new Image(320,170)
    card.type='button'
    card.dataset.map=w.id
    card.setAttribute('aria-pressed',String(w===world))
    image.alt=''
    image.src=stamped('./ajustes/mapa-'+w.id+'.webp')
    card.append(image,caption(w.name,notes[w.id]))
    card.addEventListener('click',()=>{if(w!==world)openWorld(w.id)})
    maps.append(card)
  }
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
