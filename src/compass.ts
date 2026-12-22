import {rad} from './sim.ts'
import {bearingLabel,flowLabel,reciprocal} from './wind-dial.ts'

// Screen clockwise from geographic north. Mark 5° divisions, 15° intervals
// and full 30° labels. Keep the numbers upright instead of rotating the text.
export function roseScale(){
  let ticks=''
  for(let n=0;n<360;n+=5){
    const major=n%30===0,quarter=n%15===0
    ticks+='<path d="M0 -103V-'+(major?93:quarter?95:99)+'" transform="rotate('+n+')" stroke="'+
      (major?'#f2fcff':'#72919f')+'" stroke-width="'+(quarter?1.7:1)+'"/>'
    if(!major)continue
    const letter=['N','E','S','O'][n/90]
    const x=((letter?77:81)*Math.sin(n*rad)).toFixed(2),y=(letter?77:81)*-Math.cos(n*rad)+(letter?4:0)
    const fill=n===0?'#ff9980':letter?'#fff':'#c6dce3'
    if(letter)ticks+='<text x="'+x+'" y="'+(y-3)+'" fill="'+fill+'" text-anchor="middle" font-size="13" font-weight="750">'+letter+'</text>'
    ticks+='<text x="'+x+'" y="'+(letter?y+8:y+4).toFixed(2)+'" fill="'+fill+'" text-anchor="middle" font-size="'+
      (letter?10:11)+'" font-weight="650">'+bearingLabel(n).slice(0,3)+'</text>'
  }
  return ticks
}

export function compassRose(){
  const el=(id:string)=>document.getElementById(id)!
  const button=el('course'),rose=el('rose')
  const bow=el('bow'),sector=el('sight-sector'),wind=el('wind-axis')
  const proa=el('bow-label'),view=el('sight-label'),axis=el('axis-label')
  el('graduations').innerHTML=roseScale()
  function show(open:boolean){
    rose.hidden=!open
    button.setAttribute('aria-expanded',String(open))
    button.title=open?'Cerrar brújula':'Ampliar brújula'
  }
  button.onclick=()=>show(rose.hidden)
  rose.onclick=()=>{show(false);button.focus({preventScroll:true})}
  function point(needle:HTMLElement,value:number){
    const attr='rotate('+value.toFixed(2)+')'
    if(needle.getAttribute('transform')!==attr)needle.setAttribute('transform',attr)
  }
  return {
    show,
    update(heading:number,sight:number,from:number,knots:number){
      const label='Rumbo '+bearingLabel(heading)+' · '+button.title
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label)
      if(rose.hidden)return
      point(bow,heading)
      point(sector,sight)
      if(knots>0)point(wind,reciprocal(from))
      const flow=knots>0?'Viento del '+bearingLabel(from)+' → '+flowLabel(from):'Viento en calma'
      if(proa.textContent!==bearingLabel(heading))proa.textContent=bearingLabel(heading)
      if(view.textContent!==bearingLabel(sight))view.textContent=bearingLabel(sight)
      if(axis.textContent!==flow){
        wind.style.display=knots>0?'':'none'
        axis.textContent=flow
      }
    }
  }
}
