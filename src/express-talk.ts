import {unit,type Cue} from './express.ts'
import {pilots,type PilotId} from './express-crew.ts'
import type {Line} from './speech.ts'

// Shouted at full speed: a glance has to be enough.
type Said=Cue|'chama'|'axuda'|'entrega'|'praia'
const shouts:Record<PilotId,Record<Said,readonly string[]>>={
  sito:{
    salida:['¡A todo trapo!'],fardo:['Fariña da boa.','Outro máis.','¡Dentro!'],llena:['Non cabe nin un máis.'],
    falla:['¡Me cago na…! ¡Ese era noso!','Deixámolo atrás, neno.'],batea:['¡A batea, carallo!','¡Os mexillóns, coño!'],
    peirao:['¡Coidado co peirao!','¡Que raiamos, neno!'],cargueiro:['¡Que raiamos o cargueiro!'],tiro:['¡Déronnos! ¡Dálle!','¡Agachade a cabeza!'],
    grazas:['¡Grazas, Gaspar!'],aborda:['¡Fardo a bordo!'],chama:['¡Gaspar, o fardo!'],axuda:['¡Gaspar, axuda!'],
    praia:['¡Aí está a praia! ¡Apunta ben!'],entrega:['Todo en orden. Aquí non pasou nada.']
  },
  nemo:{
    salida:['¡Agarraos, que esto corre!'],fardo:['¡Más harina!','¡Otro saco!','¡Para el horno!'],llena:['¡No cabe ni una sardina!'],
    falla:['¡Se nos pasó el pedido!','¡Vaya, por la otra banda!'],batea:['¡Mis mejillones!','¡Una batea!'],
    peirao:['¡Cuidado con el muelle!','¡Mi pintura!'],cargueiro:['¡Que rozamos el carguero!'],tiro:['¡Nos disparan por llevar harina!','¡Oiga, que soy pescadero!'],
    grazas:['¡Gracias, Gaspar!'],aborda:['¡Saco a bordo!'],chama:['¡Gaspar, el saco!'],axuda:['¡Gaspar, ayuda!'],
    praia:['¡La playa! ¡Ya huele a pan!'],entrega:['¡Marchando una empanada!']
  },
  capitan:{
    salida:['¡Alá imos, carallo!'],fardo:['¡Outro para a saca!','¡Veña, carallo!','¡Ese é noso!'],llena:['¡Vai cheo, carallo!'],
    falla:['¡Carallo, que se nos vai!','¡Volve atrás! Ai, non, déixao.'],batea:['¡A batea, carallo!','¡Quen puxo iso aí!'],
    peirao:['¡O peirao, carallo!','¡Que o peirao non se aparta!'],cargueiro:['¡Que nos comemos o barco!'],tiro:['¡A min non me tira ninguén!','¡Carallo, que apuntan!'],
    grazas:['¡Ben feito, golfiño!'],aborda:['¡Xa o temos, carallo!'],chama:['¡Gaspar, o fardo, carallo!'],axuda:['¡Gaspar, bótame unha aleta!'],
    praia:['¡Praia á vista, carallo!'],entrega:['¡Listo! ¿Quen paga as cañas?']
  },
  gaspar:{
    salida:['¡Iiik! ¡Turbo!'],fardo:['¡Iiik! ¡Otro!','¡Al morro!','¡Mío!'],llena:['¡Ni una sardina más!'],
    falla:['¡Iiik! ¡Se escapa!','En la KGB esto no pasaba.'],batea:['¡Iiik! ¡Madera!','¡Por debajo pasaba yo!'],
    peirao:['¡Iiik! ¡El muelle!','¡Iiik! ¡Más al agua!'],cargueiro:['¡Iiik! ¡El carguero!'],tiro:['¡Iiik! ¡A mí no!','¡La gorra no, eh!'],
    grazas:['Otro trabajo limpio.'],aborda:['¡Pescado y a bordo!'],chama:['¡Quietos! Ese lo saco yo.'],axuda:['¡Sujetadme la gorra!'],
    praia:['¡Iiik! ¡Tierra, qué asco!'],entrega:['¿Y mi albariño?']
  }
}
export function shout(pilot:PilotId,cue:Said,turn=0):Line{
  const said=shouts[pilot][cue]
  return {tone:'patron',name:pilots.find(p=>p.id===pilot)!.name,text:said[turn%said.length]}
}
const halt=['¡Alto! ¿Qué lleváis ahí?','¡Alto a la Guardia Civil!','¡Parad ese barco!','¡Que os vemos, carallo!','¡Esa harina, a tierra!','¡De aquí no pasáis!']
export const hail=(patrol:number):Line=>({tone:'patrulla',name:unit(patrol),text:halt[patrol%halt.length]})
export const sunk=(patrol:number):Line=>({tone:'patrulla',name:unit(patrol),text:patrol%2?'¡Mi sargento, un delfín con gorra!':'¡Nos ha hundido un delfín!'})
const dolphin=(text:string):Line=>({tone:'gaspar',name:'Gaspar',text})
export const coming=dolphin('¡Iiik! ¡Dejádmelos a mí!'),tossing=dolphin('¡Alá vai!'),stowed=(cargo:number)=>dolphin('¡Colocado! Y van '+cargo+'.')
