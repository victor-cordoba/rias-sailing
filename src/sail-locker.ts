import {isLivery,liveries,sailFoot,sailLocker,sailOutline,sailTall,type Livery} from './dinghy-sail-art'

const key='ria-vela-ilca'
/** El pañol del ILCA: un botón dibujado por cada vela. */
export function sailChooser(root:HTMLElement,chosen:()=>void){
  try{const last=localStorage.getItem(key);if(isLivery(last))sailLocker.livery=last}catch{}
  const buttons=(Object.keys(liveries) as Livery[]).map(id=>{
    const button=document.createElement('button'),picture=document.createElement('canvas'),name=document.createElement('span')
    button.type='button'
    button.dataset.livery=id
    picture.width=132;picture.height=184
    const c=picture.getContext('2d')!,scale=180/sailTall
    c.setTransform(scale,0,0,scale,(132-sailFoot*scale)/2,2)
    sailOutline(c);c.clip()
    liveries[id].draw(c)
    name.textContent=liveries[id].name
    button.append(picture,name)
    button.addEventListener('click',()=>{
      sailLocker.livery=id
      try{localStorage.setItem(key,id)}catch{}
      show();chosen()
    })
    return button
  })
  const show=()=>{for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.livery===sailLocker.livery))}
  root.append(...buttons)
  show()
}
