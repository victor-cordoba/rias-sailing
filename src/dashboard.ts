import {apparent,knot,wrap,waterSpeed,type State,type Input} from './sim.ts'
import {bearingLabel} from './wind-dial.ts'

export const rates=[1,8,32,64,128] as const
export function changeRate(current:number,step:-1|1){
  const i=rates.findIndex(r=>r===current)
  return rates[Math.min(rates.length-1,Math.max(0,i+step))]
}
export function voyageClock(seconds:number){
  const t=Math.floor(seconds+1e-6)
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
}

export function instruments(s:State,c:Input){
  const a=apparent(s,c)
  return {
    speed:waterSpeed(s)/knot,course:String(wrap(Math.round(s.heading))).padStart(3,'0'),
    real:{knots:c.wind,from:c.from},
    sensed:{knots:a.speed/knot,from:wrap(s.heading+a.angle),angle:a.angle}
  }
}

// Seven bevelled bars per digit. Reuse paths for all four LCDs. Updating
// the illuminated path leaves the housing and the text alternative intact.
const bars=[
  'M1 1 2 0H9L10 1 9 2H2Z','M10 1.4 11 2.4V9L10 10 9 9V2.4Z',
  'M10 10.4 11 11.4V18L10 19 9 18V11.4Z','M1 19.4 2 18.4H9L10 19.4 9 20.4H2Z',
  'M1 10.4 2 11.4V18L1 19 0 18V11.4Z','M1 1.4 2 2.4V9L1 10 0 9V2.4Z',
  'M1.3 10.2 2.3 9.2H8.7L9.7 10.2 8.7 11.2H2.3Z'
]
const lit=[63,6,91,79,102,109,125,7,127,111].map(bits=>
  bars.filter((_,i)=>bits&(1<<i)).join(''))
function display(root:HTMLElement,decimal=true){
  const lcd=root.querySelector<HTMLElement>('.digits')!
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('viewBox',decimal?'0 0 43 21':'0 0 37 21')
  const cells=[0,13,decimal?32:26].map(x=>{
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('transform','translate('+x+' 0)')
    svg.append(path)
    return path
  })
  const dot=decimal?document.createElementNS('http://www.w3.org/2000/svg','circle'):undefined
  if(dot){
    dot.setAttribute('cx','28');dot.setAttribute('cy','19');dot.setAttribute('r','1.7')
    svg.append(dot)
  }
  const text=document.createElement('span')
  text.className='digits-text'
  lcd.append(svg,text)
  let previous=''
  return (value:string)=>{
    if(previous===value)return
    const digits=value.replace('.','').padStart(3,' ')
    if(dot){
      const whole=!value.includes('.')
      dot.style.display=whole?'none':''
      cells[2].setAttribute('transform','translate('+(whole?26:32)+' 0)')
    }
    for(let i=0;i<3;i++)cells[i].setAttribute('d',digits[i]===' '?'':lit[+digits[i]])
    lcd.classList.toggle('short',digits[0]===' ')
    text.textContent=previous=value
  }
}

function flow(root:HTMLElement,angleInView:(from:number)=>number){
  const needle=root.querySelector<SVGSVGElement>('.dial svg')!
  const north=root.querySelector<HTMLElement>('.dial-north')!
  const label=root.querySelector('.flow-from')!
  const number=display(root)
  return ({from,knots}:{from:number,knots:number})=>{
    const calm=knots<.05
    const direction=calm?'Calma':bearingLabel(from)
    // The camera transform accepts meteorological FROM angles and
    // turns them into a flow arrow. 180° therefore points true north.
    const pole='rotate('+angleInView(180).toFixed(2)+'deg)'
    if(north.style.transform!==pole)north.style.transform=pole
    const turn='rotate('+angleInView(from).toFixed(2)+'deg)'
    if(needle.style.transform!==turn)needle.style.transform=turn
    if(label.textContent!==direction){
      needle.style.opacity=calm?'0':'1'
      label.textContent=direction
      label.setAttribute('aria-label',calm?direction:'Procedencia '+direction)
    }
    number(knots.toFixed(knots<99.95?1:0))
  }
}

export function dashboard(angleInView:(from:number)=>number){
  const el=(id:string)=>document.getElementById(id)!
  const speed=display(el('log-speed')),course=display(el('course'),false)
  const motion=el('log-speed').querySelector('strong')!
  const trueWind=flow(el('wind-indicator'),angleInView),apparentWind=flow(el('apparent-indicator'),angleInView)
  const compass=el('compass'),awa=el('awa'),clock=el('clock'),label=el('clock-label')
  return (s:State,c:Input,travel:boolean,paused:boolean)=>{
    const panel=instruments(s,c)
    // Three figures: a hundred knots, only for the motor launch, leave the decimal out.
    speed(panel.speed.toFixed(panel.speed<99.95?1:0))
    const direction=s.speed<-.04?'Atrás':'Barco'
    if(motion.textContent!==direction)motion.textContent=direction
    course(panel.course)
    const bearing='rotate('+s.heading.toFixed(2)+')'
    if(compass.getAttribute('transform')!==bearing)compass.setAttribute('transform',bearing)
    trueWind(panel.real)
    apparentWind(panel.sensed)
    const a=panel.sensed.angle
    const side=Math.abs(Math.sin(a*Math.PI/180))<.008?'':a>0?' por estribor':' por babor'
    const angle=panel.sensed.knots<.05?'Viento aparente en calma':
      'Ángulo de entrada del aparente · '+Math.round(Math.abs(a))+'°'+side
    if(awa.textContent!==angle)awa.textContent=angle
    if(travel){
      const value=voyageClock(s.time)
      if(clock.textContent!==value)clock.textContent=value
      const mode=paused?'En pausa':'Tiempo a bordo'
      if(label.textContent!==mode)label.textContent=mode
    }
  }
}
