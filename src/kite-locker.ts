import {designs,girth,isDesign,kiteTall,locker,type Design} from './kite-art'

const key='ria-spinnaker'
/** The sails on the dock: one drawn button per design. */
export function kiteLocker(root:HTMLElement,chosen:()=>void){
  try{const last=localStorage.getItem(key);if(isDesign(last))locker.design=last}catch{}
  const buttons=(Object.keys(designs) as Design[]).map(id=>{
    const button=document.createElement('button'),picture=document.createElement('canvas'),name=document.createElement('span')
    button.type='button'
    button.dataset.design=id
    picture.width=132;picture.height=184
    const c=picture.getContext('2d')!,edge=(v:number,s:number)=>c.lineTo(s*girth(v)/2,kiteTall*(1-v))
    c.setTransform(19.5,0,0,19.5,66,2)
    c.beginPath()
    for(let i=0;i<=40;i++)edge(1-i/40,-1)
    for(let i=0;i<=40;i++)edge(i/40,1)
    c.clip()
    designs[id].draw(c)
    name.textContent=designs[id].name
    button.append(picture,name)
    button.addEventListener('click',()=>{
      locker.design=id
      try{localStorage.setItem(key,id)}catch{}
      show();chosen()
    })
    return button
  })
  const show=()=>{for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.design===locker.design))}
  root.append(...buttons)
  show()
}
