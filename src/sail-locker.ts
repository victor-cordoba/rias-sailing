import {clothOf,isLivery,isRigged,liveries,lockers,sailOutline,sailTall,type Rigged} from './dinghy-sail-art'
import {cuts} from './player-boat'

const key=(boat:Rigged)=>'ria-vela-'+boat
/** El pañol de cada barco: un botón dibujado por cada vela que puede
 *  envergar. Devuelve cómo enseñar el del barco elegido. */
export function sailChooser(root:HTMLElement,chosen:()=>void){
  for(const boat of Object.keys(lockers) as Rigged[])try{
    const last=localStorage.getItem(key(boat))
    if(isLivery(last)&&lockers[boat].choice.includes(last))lockers[boat].livery=last
  }catch{}
  let shown:string|undefined
  return (boat:string)=>{
    if(boat===shown||!isRigged(boat))return
    shown=boat
    const locker=lockers[boat],cloth=boat==='ilca'?undefined:clothOf(cuts[boat].main,false)
    const foot=(cloth?.chord??(()=>2.68))(1)
    const buttons=locker.choice.map(id=>{
      const button=document.createElement('button'),picture=document.createElement('canvas'),name=document.createElement('span')
      button.type='button'
      button.dataset.livery=id
      picture.width=132;picture.height=184
      const c=picture.getContext('2d')!,scale=180/sailTall
      c.setTransform(scale,0,0,scale,(132-foot*scale)/2,2)
      sailOutline(c,cloth);c.clip()
      liveries[id].draw(c,cloth)
      name.textContent=liveries[id].name
      button.append(picture,name)
      button.addEventListener('click',()=>{
        locker.livery=id
        try{localStorage.setItem(key(boat),id)}catch{}
        show();chosen()
      })
      return button
    })
    const show=()=>{for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.livery===locker.livery))}
    root.replaceChildren(...buttons)
    show()
  }
}
