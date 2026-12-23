import type {SkipperId} from './skipper.ts'
import {chatter,type Line} from './speech.ts'

// The few things said aloud on the ría: a visit and the end of a trip.
// Everything about safety and navigation stays in its own panel.
export type Moment='gaspar'|'arroaces'|'chegada'
export const crewName:Record<SkipperId,string>={capitan:'O Capitán do Carallo',gabi:'Gabi',infiesta:'Infiesta',
  nemo:'Capitán Nemo',patoso:'Grumete Patoso',gaspar:'Gaspar'}

export const lines:Record<SkipperId,Record<Exclude<Moment,'gaspar'>,string>>={
  capitan:{arroaces:'¡Arroaces, carallo!',chegada:'Chegamos, carallo.'},
  gabi:{arroaces:'Arroaces a proa.',chegada:'Hemos llegado. De nada.'},
  infiesta:{arroaces:'¡Arroaces! ¿Y los pulpos?',chegada:'¡Llegamos! ¡A por pulpo!'},
  nemo:{arroaces:'¡Arroaces a proa!',chegada:'¡Tierra a la vista!'},
  patoso:{arroaces:'¡Arroaces! ¿O sigo dormido?',chegada:'¿Ya hemos llegado?'},
  gaspar:{arroaces:'¡Iiik! ¡Arroaces, mis sobrinos!',chegada:'¿Dónde está el bar?'}
}

export function deckTalk(){
  const chat=chatter()
  return {
    hear(moment:Moment,crew:SkipperId){
      const line:Line=moment==='gaspar'?
        {tone:'gaspar',name:crew==='gaspar'?'El primo de Gaspar':'Gaspar',text:'¡Iiik! ¿Una carrera?'}:
        {tone:'patron',name:crewName[crew],text:lines[crew][moment]}
      chat.say(line)
    },
    step:chat.step,
    get line(){return chat.line},
    get time(){return chat.time},
    hush:chat.hush
  }
}
