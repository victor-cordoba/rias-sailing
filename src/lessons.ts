import {coach} from './assistance.ts'
import {turnWords} from './overboard.ts'
import {beatAngle} from './polar.ts'
import {apparent,knot,rad,signed,wrap,type Input,type State} from './sim.ts'

// Lessons told one order at a time. Whoever obeys only the text finishes
// them: tests/lessons.test.mjs sails each one that way.
const toWind=(s:State,c:Input)=>signed(c.from-s.heading)
/** Towards the wind (+) or away from it (-), as the helm of this boat. */
const helm=(s:State,c:Input,up:boolean)=>turnWords(s,(up?1:-1)*Math.sign(toWind(s,c)||1))
/** The order for the mainsheet, or nothing within that many degrees. */
function sheetWords(s:State,c:Input,room=4){
  const {sheet}=coach(s,c)
  return Math.abs(c.sheet-sheet)<=room?'':(c.sheet>sheet?'Caza':'Amolla')+' la mayor a '+sheet+'°'
}
const lively=(s:State)=>(s.speed/knot).toFixed(1).replace('.',',')+' kn'

// Rumbos y velas: feel the sail flog and fill, then trim on three courses.
export const trimStart=(from:number)=>({heading:wrap(from-90),speed:4.4*knot,boom:-33})
const courses=[
  {name:'Ceñida',angle:50,tip:'Cerca del viento, la vela va cazada'},
  {name:'Largo',angle:130,tip:'Lejos del viento, la vela va abierta'}
]
export function trimming(){
  const score={mode:'sail' as const,best:100,done:false,hint:'',task:'',step:1}
  let phase:'luff'|'fill'|'steer'='luff',index=0,since=-1
  const held=(s:State,ok:boolean,seconds:number)=>{
    if(!ok){since=-1;return false}
    if(since<0)since=s.time
    return s.time-since>=seconds
  }
  function update(s:State,c:Input){
    if(score.done)return
    const angle=Math.abs(toWind(s,c)),aw=Math.abs(apparent(s,c).angle)
    if(phase!=='steer'){
      // Hold the beam reach by itself: only the sheet matters here.
      const off=angle<72?false:angle>108?true:undefined
      const back=off===undefined?'':(off?'Orza un poco: ':'Cae un poco: ')+helm(s,c,off)
      score.hint=phase==='luff'?'1 · Suelta la vela':'2 · Llénala'
      if(phase==='luff'){
        score.task=back||'Amolla la mayor hasta que flamee'
        if(held(s,!back&&aw-c.sheet<8,1)){phase='fill';since=-1;score.step=2}
      }else{
        const words=sheetWords(s,c)
        score.task=back||words||'Eso es: ya no flamea y tira'
        if(held(s,!back&&!words,2)){phase='steer';since=-1;score.step=3}
      }
      return
    }
    const {name,angle:goal,tip}=courses[index],off=angle-goal,words=sheetWords(s,c)
    score.hint=(index+3)+' · '+name
    score.task=Math.abs(off)>8?(off>0?'Orza, hacia el viento: ':'Cae, abriéndote del viento: ')+helm(s,c,off>0)
      :Math.abs(c.tiller)>.15?'Centra la caña':words||tip
    if(held(s,Math.abs(off)<=11&&!words&&Math.abs(c.tiller)<=.15,3)){
      since=-1
      score.step++
      if(++index===courses.length){
        score.done=true
        score.hint='Rumbos y velas'
        score.task='✓ Cuanto más lejos del viento, más abierta la vela'
      }
    }
  }
  return {score,update}
}

// Trasluchar: the stern goes through the wind with the boom under control.
export const gybeStart=(from:number)=>({heading:wrap(from-135),speed:4.8*knot,boom:-50})
export function gybing(){
  const score={mode:'gybe' as const,best:100,done:false,hint:'',task:'',step:1}
  let phase:'ready'|'haul'|'turn'|'ease'='ready',side=0,since=-1,turns=0,slams=0
  function update(s:State,c:Input){
    if(score.done)return
    const angle=toWind(s,c),wide=Math.abs(angle)
    const which=turns?'Otra vez, por la otra banda':'El viento, por la popa'
    if(phase==='ready'||phase==='haul'){
      side=Math.sign(angle)||1
      const course=wide<148?'Cae: '+helm(s,c,false):wide>170?'Orza un poco: '+helm(s,c,true):''
      score.hint=phase==='ready'?which:'1 · Caza antes de girar'
      score.task=course||(Math.abs(c.tiller)>.15?'Centra la caña':'Caza la mayor a 15°')
      if(!course)phase='haul'
      if(phase==='haul'&&c.sheet<=20&&wide>140){phase='turn';score.step=2}
      return
    }
    if(phase==='turn'){
      score.hint='2 · Pasa la popa por el viento'
      // Always round by the stern, whatever the shortest way is.
      score.task='Sigue girando: '+turnWords(s,-side)
      if(c.sheet>32&&wide>172)score.task='¡Caza la mayor a 15°!'
      if(angle*side<0&&wide<172){
        if(Math.abs(s.boom)>40)slams++
        phase='ease';since=-1;score.step=3
      }else if(wide<115)phase='ready'
      return
    }
    const words=sheetWords(s,c,6)
    score.hint='3 · Abre la vela'
    score.task=wide>162?'Orza un poco: '+helm(s,c,true):wide<118?'Cae un poco: '+helm(s,c,false)
      :Math.abs(c.tiller)>.15?'Centra la caña':words||'Mantén el rumbo'
    if(wide>=114&&wide<=166&&!words&&Math.abs(c.tiller)<=.15){
      if(since<0)since=s.time
      if(s.time-since>=2){
        phase='ready'
        if(++turns===2){
          score.done=true
          score.hint='Dos trasluchadas'
          score.task=slams?'La botavara cruzó suelta. Cázala antes de girar':'✓ Con la botavara controlada'
        }
      }
    }else since=-1
  }
  return {score,update}
}

// Ceñir hasta la boya: nobody sails straight upwind, so zigzag to it.
export const upwind=220
export const beatStart=(from:number)=>({heading:wrap(from-48),speed:4.4*knot,boom:-16})
export const beatMark=(from:number)=>({x:upwind*Math.sin(from*rad),z:-upwind*Math.cos(from*rad)})
export function beating(from=15){
  const mark=beatMark(from)
  const score={mode:'beat' as const,best:upwind,done:false,hint:'',task:'',step:1}
  let tacking=0,tacks=0,was=0
  function update(s:State,c:Input){
    if(score.done)return
    const angle=toWind(s,c),wide=Math.abs(angle),tack=Math.sign(angle)||1
    const dx=mark.x-s.x,dz=mark.z-s.z,far=Math.hypot(dx,dz),to=Math.atan2(dx,-dz)/rad
    const best=beatAngle(s.boat,c.wind),bearing=signed(to-s.heading),lay=signed(c.from-to)
    if(was&&tack!==was&&wide<90)tacks++
    was=tack
    score.best=Math.min(score.best,far)
    score.hint='Boya a '+Math.round(far)+' m · '+Math.round(Math.abs(bearing))+'° '+(bearing<0?'Bab.':'Estr.')
    if(far<15){
      score.done=true
      score.hint='¡Boya!'
      score.task='✓ En zigzag, con '+tacks+(tacks===1?' virada':' viradas')
      return
    }
    if(tacking){
      if(tack===tacking||wide<best-7){
        score.task='Sigue virando: '+turnWords(s,-tacking)
        return
      }
      tacking=0
    }
    // Close-hauled on this tack, or straight there once the mark is off the wind.
    const direct=lay*tack>=best-3,course=direct?-bearing*tack:best-wide
    const words=sheetWords(s,c)
    // The other tack fetches it, or this one only sails away from it.
    if(!direct&&(-lay*tack>=best+3||wide<90&&Math.abs(bearing)>95)){
      tacking=tack
      score.step=2
      score.task='Ya llegas por la otra banda. Vira: '+turnWords(s,tack)
      return
    }
    score.task=Math.abs(course)>6?(course<0?'Orza, hacia el viento: ':'Cae un poco: ')+helm(s,c,course<0)
      :Math.abs(c.tiller)>.15?'Centra la caña':words||(direct?'Rumbo a la boya':'Contra el viento no se puede ir recto. Ciñe')
  }
  return {score,update,mark}
}
