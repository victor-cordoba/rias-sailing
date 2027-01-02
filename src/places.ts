// Las salidas, repartidas por zonas y con una pista de lo que hay en cada una.
import {stamped} from './assets.ts'
import {zones as north} from './norte/zones.ts'
import {far,fars,type WorldId} from './world.ts'

export const slug=(name:string)=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
export const photo=(name:string)=>stamped('./ajustes/'+slug(name)+'.webp')

const bankOf=(z:number)=>z>-23000?'sur':z>-50000?'norte':'muros'
const notes=(bank:'sur'|'norte'|'muros')=>north.filter(z=>bankOf(z.z)===bank)
  .flatMap(z=>z.starts.map(({name,note}):[string,string]=>[name,note]))

type Zone={name:string,places:[start:string,note:string][]}
export const riaZones:Zone[]=[
  {name:'Vigo',places:[
    ['Vigo · Náutico','Frente al club, con la ciudad detrás'],
    ['Marina · Vigo','Entre los diques, casi en el pantalán'],
    ['Trasatlánticos · Vigo','Junto al muelle de los cruceros'],
    ['Guixar · Terminal','Grúas y contenedores'],
    ['Bouzas · Terminal','El muelle de los coches']
  ]},
  {name:'Playas',places:[
    ['Samil · Praia','El arenal más largo de Vigo'],
    ['Alcabre · Museo do Mar','El museo y su faro'],
    ['Illa de Toralla','La isla de la torre'],
    ['Toralla · Poñente','La isla desde fuera'],
    ['O Vao · Coruxo','Playa y banco de arena'],
    ['Coruxo · A Fontaíña','Agua tranquila junto a la playa']
  ]},
  {name:'Ría',places:[
    ['Puente de Rande','Pasa a vela bajo el puente'],
    ['San Simón','Al fondo de la ría, sin oleaje'],
    ['Illas de San Simón','Las dos islas de cerca'],
    ['Cangas','La otra orilla, frente a Vigo'],
    ['Boca de la ría','Las Cíes en el horizonte']
  ]},
  {name:'Cíes',places:[
    ['Ante las Cíes','Las islas por la proa'],
    ['Cíes · Rodas','La playa de agua turquesa'],
    ['San Martiño · Praia','La cala de la isla del sur'],
    ['Nosa Señora · Cala','Una cala pequeña y abrigada'],
    ['Atlántico · Faro de Cíes','Mar abierto bajo el faro'],
    ['Lago dos Nenos · Oeste','El dique que une las islas'],
    ['Cantil · Oeste do Lago','Paredes de granito']
  ]},
  {name:'Baiona',places:[
    ['Baiona · Monterreal','La fortaleza y su muralla'],
    ['Baiona · La Pinta','La carabela y el puerto'],
    ['Monteferro','El monte entre Baiona y las Cíes']
  ]},
  {name:'Pontevedra',places:notes('sur')},
  {name:'Arousa',places:notes('norte')},
  {name:'Muros',places:notes('muros')}
]

/** Los nombres son los de `starts` en navigation.ts. */
export const zones:Zone[]=far?.zones??riaZones

/** Las salidas de cualquier mapa, también de los que no están abiertos. */
export const zonesOf=(id:WorldId):Zone[]=>fars.find(w=>w.id===id)?.zones??riaZones

/** Fotos en lugar de la lista: una zona cada vez. Elegir una pulsa en la lista. */
export function placePicker(list:HTMLSelectElement,root:HTMLElement,pick:(value:string)=>void){
  const tabs=document.createElement('div'),grid=document.createElement('div')
  tabs.className='zones'
  tabs.setAttribute('role','group')
  tabs.setAttribute('aria-label','Zona de la ría')
  grid.className='photos'
  const chips=zones.map((zone,i)=>{
    const chip=document.createElement('button')
    chip.type='button'
    chip.textContent=zone.name
    chip.onclick=()=>show(i)
    return chip
  })
  tabs.append(...chips)
  root.append(tabs,grid)
  let open=-1,seen=''
  const current=()=>list.selectedOptions[0]?.text??''
  function mark(){
    for(const card of grid.querySelectorAll('button'))card.setAttribute('aria-pressed',String(card.dataset.place===current()))
  }
  function show(i:number){
    if(open!==i){
      open=i
      chips.forEach((chip,j)=>chip.setAttribute('aria-pressed',String(i===j)))
      grid.replaceChildren(...zones[i].places.map(([name,note])=>{
        const card=document.createElement('button')
        card.type='button'
        card.dataset.place=name
        card.append(picture(name),caption(name,note))
        // También la que ya está elegida: así se vuelve a salir desde ella.
        card.onclick=()=>{
          const option=[...list.options].find(o=>o.text===name)
          if(option)pick(option.value)
        }
        return card
      }))
    }
    mark()
  }
  return ()=>{
    if(seen===current())return
    seen=current()
    const zone=zones.findIndex(z=>z.places.some(([name])=>name===seen))
    show(zone<0?Math.max(0,open):zone)
  }
}
export function picture(name:string){
  const image=new Image(320,170)
  image.alt=''
  image.loading='lazy'
  image.src=photo(name)
  return image
}
export function caption(name:string,note:string){
  const text=document.createElement('span'),title=document.createElement('strong'),line=document.createElement('small')
  title.textContent=name
  line.textContent=note
  text.append(title,line)
  return text
}
