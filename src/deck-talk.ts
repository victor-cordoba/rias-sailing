import type {SkipperId} from './skipper.ts'
import {chatter,type Line} from './speech.ts'

// What the crew says on the ría. Safety and navigation data stay in their
// own panel: a line may comment on them but never replaces them.
export type Moment='hola'|'bien'|'gaspar'|'arroaces'|'golpe'|'varada'|'escora'|'proa'|'calma'|'arriba'|'chegada'
export const crewName:Record<SkipperId,string>={capitan:'O Capitán do Carallo',gabi:'Gabi',infiesta:'Infiesta',
  nemo:'Capitán Nemo',patoso:'Grumete Patoso',gaspar:'Gaspar'}

export const lines:Record<SkipperId,Record<Moment,readonly string[]>>={
  capitan:{
    hola:['¡Veña, carallo, que a marea non agarda!'],
    bien:['Así si, carallo. Así si.','Isto é vida, e non a oficina.'],
    gaspar:['¡Carallo, Gaspar! ¡Baixa o volume!'],
    arroaces:['¡Arroaces, carallo! Mira que feitos.'],
    golpe:['¡Carallo, que o barco non é de goma!','¡Pero ti onde miras!'],
    varada:['Encallamos, carallo. Quen o diría.'],
    escora:['¡Solta maior, carallo, que imos á auga!'],
    proa:['Contra o vento non se vai, carallo.'],
    calma:['Nin gota de vento. Vai sacando o viño.'],
    arriba:['Un baño nunca lle veu mal a ninguén.'],
    chegada:['Chegamos, carallo. ¿Onde se come?']
  },
  gabi:{
    hola:['Aquí mando yo. Caza esa vela.'],
    bien:['Mira, cuando haces caso, el barco anda.','Esa vela, bien. No te acostumbres.'],
    gaspar:['Gaspar, a proa. Tengo a uno que no obedece.'],
    arroaces:['Arroaces. Estos sí que saben ir en formación.'],
    golpe:['¿Eso ha sido una orden mía? No.','Otro golpe y te vas con Gaspar.'],
    varada:['Hemos encallado. Y no he sido yo.'],
    escora:['¡Amolla mayor! ¡Es una orden!'],
    proa:['Proa al viento. ¿Quién te ha dicho que orces?'],
    calma:['Sin viento no puedo mandar a nadie.'],
    arriba:['Todos a bordo. Aquí no ha pasado nada.'],
    chegada:['Hemos llegado. De nada.']
  },
  infiesta:{
    hola:['¡Al abordaje! Y ojo, que hay pulpo.'],
    bien:['Con este viento llego a la piedra del pulpo.','Rumbo perfecto. Huelo a pulpo.'],
    gaspar:['¡Gaspar! ¿Has visto algún pulpo ahí abajo?'],
    arroaces:['¡Arroaces! Esos vienen a por mis pulpos.'],
    golpe:['¡Ahí no había pulpo, había una batea entera!','¡Cuidado, que llevo el gancho!'],
    varada:['Encallados. Ya que estamos, miro debajo de las piedras.'],
    escora:['¡Suelta mayor, que me caigo donde los pulpos!'],
    proa:['Proa al viento. Así no pescamos nada.'],
    calma:['Sin viento. Hora de echar la potera.'],
    arriba:['He bajado a mirar. Nada, ni un pulpo.'],
    chegada:['Hemos llegado. ¡Pulpo para todos!']
  },
  nemo:{
    hola:['¡Todos a bordo! Hoy se pesca viento.'],
    bien:['¡Qué bien se desliza! Como una merluza.','Así se navega, grumete.'],
    gaspar:['¡Gaspar, amigo! ¿Vienes a jugar?'],
    arroaces:['¡Arroaces a proa! Buena señal.'],
    golpe:['¡Ay, mi casco!','¡Eso ha sonado a congelador roto!'],
    varada:['Hemos tocado fondo. Literalmente.'],
    escora:['¡Demasiada escora! ¡Amolla la mayor!'],
    proa:['Estamos proa al viento. Deja caer un poco.'],
    calma:['Calma chicha. A esperar la brisa.'],
    arriba:['¡Hasta los peces se ríen de nosotros!'],
    chegada:['¡Tierra a la vista! Buen trabajo.']
  },
  patoso:{
    hola:['¿Eh? ¡Presente! ¿Ya salimos?'],
    bien:['Zzz… ¿Qué? ¡Estaba vigilando!','Qué bien se duerme con esta brisa.'],
    gaspar:['¡Un delfín con gorra! ¿Sigo dormido?'],
    arroaces:['¡Delfines! ¿Son de verdad?'],
    golpe:['¡Ay! ¿Qué hemos roto? ¡Yo no he sido!','¡Que me has despertado!'],
    varada:['¿Por qué no se mueve el suelo?'],
    escora:['¡Que me caigo, que me caigo!'],
    proa:['¿Trasluchamos? ¿O era virar?'],
    calma:['Sin viento… avisadme cuando haya.'],
    arriba:['¡Estoy bien! Tengo agua en las orejas.'],
    chegada:['¿Ya hemos llegado? Si me acabo de dormir.']
  },
  gaspar:{
    hola:['¡Iiik! Llevo yo la caña. Tú, sírveme un albariño.'],
    bien:['Iiik. Suave, como un albariño frío.','En la KGB no nos dejaban navegar así.'],
    gaspar:['¡Primo! ¿Esa gorra es mía?'],
    arroaces:['¡Iiik! Mis sobrinos. No les deis tabaco.'],
    golpe:['¡Iiik! Los delfines esquivamos eso, ¿sabes?','¡Que se me cae la gorra!'],
    varada:['Un delfín varado. Qué vergüenza.'],
    escora:['¡Iiik! ¡Suelta mayor! Yo floto, pero tú no sé.'],
    proa:['Contra el viento no va ni Snoop Dogg.'],
    calma:['Sin viento. Sube la música, anda.'],
    arriba:['¿Y para esto me sacáis del agua?'],
    chegada:['Misión cumplida. ¿Dónde está el bar?']
  }
}
const visitor=(crew:SkipperId,play:boolean):Line=>({tone:'gaspar',name:crew==='gaspar'?'El primo de Gaspar':'Gaspar',
  text:play?'¡Iiik! ¡Mirad qué salto!':'¡Iiik! ¿Una carrera hasta Cíes?'})

// Seconds before the same moment is worth another word.
const rest:Record<Moment,number>={hola:0,bien:170,gaspar:20,arroaces:20,golpe:18,varada:40,escora:30,proa:60,calma:90,arriba:0,chegada:0}
const urgent=new Set<Moment>(['golpe','varada','escora','arriba','chegada','hola'])
const quiet=7

export function deckTalk(){
  const chat=chatter(),last=new Map<Moment,number>(),turn=new Map<string,number>()
  let clock=0,ended=-quiet
  return {
    hear(moment:Moment,crew:SkipperId,play=false){
      if(clock-(last.get(moment)??-Infinity)<rest[moment])return false
      if(!urgent.has(moment)&&(chat.line||clock-ended<quiet))return false
      last.set(moment,clock)
      const key=crew+moment,n=turn.get(key)??0,said=lines[crew][moment]
      turn.set(key,n+1)
      const line:Line={tone:'patron',name:crewName[crew],text:said[n%said.length]}
      chat.say(...moment==='gaspar'?[visitor(crew,play),line]:[line])
      return true
    },
    step(dt:number){
      clock+=dt
      const talking=!!chat.line
      chat.step(dt)
      if(talking&&!chat.line)ended=clock
    },
    get line(){return chat.line},
    get time(){return chat.time},
    hush(){if(chat.line)ended=clock;chat.hush()}
  }
}
