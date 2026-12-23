import {catStop} from './trapeze.ts'
import {j80BoomLimit} from './j80-shrouds.ts'
import {beatAngle,drawing} from './polar.ts'
import {apparent,knot,rad,signed,type Input,type State} from './sim.ts'

/** Pure recommendation. Only the caller in Paseo applies the suggested angle. */
export function coach(s:State,c:Input):{sheet:number,advice:string,vmg:number}{
  const aw=apparent(s,c)
  const twa=Math.abs(signed(c.from-s.heading))
  // Project actual motion, including dinghy leeway, onto the upwind axis.
  const track=Math.abs(signed(c.from-s.heading-s.leeway))
  const course=track===90?0:s.speed*Math.cos(track*rad)
  const vmg=c.wind===0?0:(course+s.sway*Math.sin(signed(c.from-s.heading)*rad))/knot
  if(c.wind===0)return {sheet:c.sheet,advice:'Calma. Espera a que entre viento',vmg}
  if(aw.speed===0)return {sheet:c.sheet,advice:'Sin viento aparente. Mantén la escota',vmg}

  // Peak of the trim curve in step(), rounded to the slider's degree.
  const stop=s.boat==='j80'?Math.floor(j80BoomLimit):s.boat==='cat16'?catStop:88
  const sheet=Math.min(stop,Math.round(Math.abs(aw.angle)*.48))
  let advice='Mayor ajustada. Mantén el rumbo'
  if(s.aback)advice=s.boat==='ilca'?'Botavara empujada. Deja caer la proa':'Foque acuartelado. Deja caer la proa'
  else if(s.speed<-.06)advice='Vas atrás. El timón actúa al revés'
  else if(drawing(s.boat,twa)<.5)advice='Busca '+beatAngle(s.boat,c.wind)+'° respecto al viento real'
  else if(s.kite.up&&twa<90)advice='Con el spinnaker, abre el rumbo a más de 95°'
  else if(s.kite.fill>.5&&Math.abs(s.heel)>30)advice='El spinnaker te tumba. Cae a sotavento'
  else if(c.sheet>sheet+2)advice='Caza la mayor hasta '+sheet+'°'
  else if(c.sheet<sheet-2)advice='Amolla la mayor hasta '+sheet+'°'
  else if(twa>165)advice='Viento de popa. Vigila la botavara'
  else if(Math.abs(c.tiller)>.6)advice='El exceso de caña frena el barco'
  return {sheet,advice,vmg}
}
