import {pilots,type PilotId} from './express-crew.ts'
import {reading,pace,type Line,type Tone} from './speech.ts'

// Who holds the shot: a close-up of one person or the whole manoeuvre.
export type Shot='patron'|'nico'|'wilmer'|'deck'
export type Beat=Line&{shot:Shot,until:number}

// Three answers of each skipper, in his own voice.
const answers:Record<PilotId,[string,string,string,string]>={
  sito:['Medianoche en punto. Sin luces, sin radio y sin preguntas.','Veño só, rapaz. Á Garda Civil xa a trae o teu berro.',
    'Fariña, neno. E da boa.','¡Pois veña! A Praia do Rechupe, e a todo trapo.'],
  nemo:['¿Quién hace pan a estas horas? En fin, yo solo conduzco.','Vengo solo. ¿Había que traer a alguien?',
    'Pues con tanta harina os saldrán unas empanadas…','¡A Praia do Rechupe! Y luego me explicáis lo del pan.'],
  capitan:['Carallo, que frío vai. Baixade iso xa, que me arrefría o caldo.','Depende. ¿Ti ves a alguén, ou só berras?',
    'Se é fariña, eu son bispo.','¡Pois veña, carallo! A Praia do Rechupe a todo filispín.'],
  gaspar:['¡Iiik! Aquí manda Gaspar. Id cargando.','Solo no: vengo con mi gorra y con mi tema.',
    'Yo solo como sardinas. A mí no me miréis.','¡Dadle al altavoz, que nos vamos a Praia do Rechupe!']
}

// `until` is the point of the loading manoeuvre that the line may reach:
// three bales leave the quay at 1.5, 3.5 and 5.5 s and she casts off at 9.
export function script(pilot:PilotId):Beat[]{
  const who=pilots.find(p=>p.id===pilot)!.name,[hello,reply,flour,away]=answers[pilot]
  const b=(tone:Tone,shot:Shot,until:number,text:string):Beat=>
    ({tone,shot,until,text,name:tone==='patron'?who:tone==='nico'?'Nico':'Wílmer'})
  return [
    b('patron','patron',1.4,hello),
    b('nico','nico',1.9,'¡Quiubo, parcero! ¿Vino solo o me trajo a la Guardia Civil, hijueputa?'),
    b('patron','patron',2.9,reply),
    b('wilmer','deck',4.9,'¡Suave con ese fardo, gonorrea! ¡Que vale más que usted!'),
    b('nico','nico',5.6,'¡Relájese, Wílmer, hijo de puta! Es harina. ¿Qué se va a romper?'),
    b('patron','patron',6.4,flour),
    b('wilmer','wilmer',7.5,'Tres fardos, parce. Y si me pierde uno, piérdase usted también.'),
    b('patron','deck',9,away)
  ]
}

// The manoeuvre and the talk share one clock. Nobody is cut off: the crane
// waits for the end of the line, and a tap moves on.
export function story(pilot:PilotId){
  const beats=script(pilot)
  let index=0,time=0,at=0
  const beat=()=>beats[index]
  const typed=()=>time*pace>=beat().text.length
  function next(){
    at=beat().until
    time=0
    index++
  }
  return {
    get beat(){return index<beats.length?beat():undefined},
    get time(){return time},
    // Point of the manoeuvre, from 0 to 9.
    get at(){return at},
    get over(){return index>=beats.length},
    step(dt:number){
      if(index>=beats.length)return
      time+=dt
      at=Math.min(beat().until,at+dt)
      if(time>=beat().text.length/pace+reading(beat().text)&&at>=beat().until)next()
    },
    // First tap: the whole line at once. Second: the next one.
    tap(){
      if(index>=beats.length)return
      if(typed())next()
      else time=beat().text.length/pace
    },
    skip(){index=beats.length;at=9}
  }
}
