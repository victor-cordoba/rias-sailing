// PER training, third part: the shapes that ships hoist by day and the
// signals of whistle and bell. Rules 24 to 30 and 32 to 35 of the collision
// regulations (RIPA), in the consolidated text of the BOE, BOE-A-1977-15605,
// read on 1 January 2027, and annex I, section 6, for the size of the shapes.
// They belong to «Unidad teórica 6», 6.3 «Luces y marcas» and 6.4 «Señales
// acústicas y luminosas», of the PER syllabus in annex II of Real Decreto
// 875/2014. The quotes are literal; every other word is ours.
// No Three and no document here: questions, answers and what is kept.
import type {Signal} from './per-pito.ts'

export type Shape='bola'|'cono-abajo'|'conos'|'bicono'|'cilindro'
export type Hull='yate'|'arrastrero'|'remolcador'|'mercante'|'pesquero'|'motora'|'velero'
/** What she does once the answer is in. */
export type Move='quieto'|'avante'|'estribor'|'babor'|'atras'
type Common={id:string,hull:Hull,
  /** Bearing of the eye off her bow, positive to starboard. */
  relative:number,
  ask:string,options:readonly string[],right:string,why:readonly string[],cite:string,quote:string}
export type Question=Common&(
  {scene:'marca',hoist:readonly Shape[],tow?:boolean}|
  {scene:'pito'|'niebla',signal:Signal,move:Move,hoist?:readonly Shape[]})
export type SignalLesson={id:string,title:string,about:string,brief:string,note:string,unit:string,cases:readonly Question[]}

const names={
  fondeado:'Fondeado',varado:'Varado',singobierno:'Sin gobierno',restringida:'Maniobra restringida',calado:'Restringido por su calado',
  pesca:'Pescando',motorsailer:'A vela y motor a la vez',remolque:'Remolque de más de 200 m'} as const
type Kind=keyof typeof names
function mark(id:Kind,hull:Hull,relative:number,hoist:readonly Shape[],others:readonly Kind[],why:readonly string[],cite:string,quote:string,tow=false):Question{
  return {id:'marca-'+id,scene:'marca',hull,relative,hoist,tow,ask:'¿Qué dice su marca?',options:[id,...others].map(k=>names[k]),right:names[id],why,cite,quote}
}
const says={
  estribor:'«Caigo a estribor»',babor:'«Caigo a babor»',atras:'«Estoy dando atrás»',duda:'«No entiendo qué haces»',
  'paso-estribor':'«Quiero pasarte por tu estribor»','paso-babor':'«Quiero pasarte por tu babor»',conforme:'«Conforme, pásame»',recodo:'«Aquí hay alguien, tras el recodo»'} as const
type Says=keyof typeof says
function blast(id:Says,hull:Hull,relative:number,signal:Signal,move:Move,others:readonly Says[],ask:string,why:readonly string[],cite:string,quote:string):Question{
  return {id:'pito-'+id,scene:'pito',hull,relative,signal,move,ask,options:[id,...others].map(k=>says[k]),right:says[id],why,cite,quote}
}
const hidden={
  motor:'A motor, avanzando',parado:'A motor, parado',vela:'A vela, pescando o remolcando',remolcado:'Un barco remolcado',
  fondeado:'Fondeado, de menos de 100 m',varado:'Varado',practico:'Un práctico de servicio'} as const
type Hidden=keyof typeof hidden
function fog(id:Hidden,hull:Hull,relative:number,signal:Signal,move:Move,others:readonly Hidden[],why:readonly string[],cite:string,quote:string,hoist?:readonly Shape[]):Question{
  return {id:'niebla-'+id,scene:'niebla',hull,relative,signal,move,hoist,ask:'No ves nada. ¿Quién suena?',options:[id,...others].map(k=>hidden[k]),right:hidden[id],why,cite,quote}
}

export const lessons=[
  {id:'marcas',title:'Marcas de día',about:'Bolas, conos y cilindro: qué hace ese barco.',unit:'marcas',
    brief:'De día, los barcos cuentan lo que hacen con figuras negras izadas bien a la vista. Solo hay bolas, conos y cilindros, y lo que importa es cuántos son y en qué orden van.',
    note:'Una bola, fondeado. Dos, sin gobierno. Tres, varado. Dos conos por la punta, pesca.',
    cases:[
      mark('fondeado','yate',38,['bola'],['singobierno','varado'],['Una bola en la parte de proa: está fondeado.','No se va a mover. Pasas dejándole sitio para bornear.'],'Regla 30 a)','Los buques fondeados exhibirán en el lugar más visible: i) en la parte de proa, una luz blanca todo horizonte o una bola'),
      mark('singobierno','pesquero',-42,['bola','bola'],['fondeado','restringida'],['Dos bolas en vertical: no puede maniobrar.','A vela o a motor, te apartas tú.'],'Regla 27 a) ii)','dos bolas o marcas similares en línea vertical, en el lugar más visible'),
      mark('varado','arrastrero',45,['bola','bola','bola'],['singobierno','fondeado'],['Tres bolas en vertical: está varado.','Te avisa de que ahí no hay agua. No te acerques.'],'Regla 30 d) ii)','tres bolas en línea vertical'),
      mark('restringida','remolcador',-40,['bola','bicono','bola'],['varado','remolque'],['Bola, bicónica y bola: su trabajo no le deja maniobrar.','Puede estar tendiendo un cable, dragando o con buzos. Te apartas tú.'],'Regla 27 b) ii)','tres marcas en línea vertical en el lugar más visible. La más elevada y la más baja de estas marcas serán bolas y la marca central será bicónica'),
      mark('calado','mercante',35,['cilindro'],['remolque','fondeado'],['Un cilindro: cala tanto que apenas puede salirse de su derrota.','Evitas estorbarle el paso, también a vela.'],'Regla 28','todo buque restringido por su calado podrá exhibir en el lugar más visible tres luces rojas todo horizonte en línea vertical o un cilindro'),
      mark('pesca','arrastrero',-38,['conos'],['motorsailer','restringida'],['Dos conos unidos por la punta: está pescando.','Te apartas tú, y lejos de su aparejo. Sin esa marca, un pesquero va a motor como cualquiera.'],'Regla 26 b) i)','una marca consistente en dos conos unidos por sus vértices en línea vertical, uno sobre el otro'),
      mark('motorsailer','velero',40,['cono-abajo'],['pesca','calado'],['Un cono con la punta hacia abajo: lleva velas, pero también el motor.','Cuenta como barco a motor: ya no tiene la preferencia del velero.'],'Regla 25 e)','Un buque que navegue a vela, cuando sea también propulsado mecánicamente, deberá exhibir a proa, en el lugar más visible, una marca cónica con el vértice hacia abajo'),
      mark('remolque','remolcador',48,['bicono'],['calado','restringida'],['Una marca bicónica: entre su popa y el final del remolque hay más de 200 m.','El remolcado lleva otra igual. No pases nunca entre los dos.'],'Regla 24 a) v)','una marca bicónica en el lugar más visible cuando la longitud del remolque sea superior a 200 metros',true)]},
  {id:'pitadas',title:'Pitadas de maniobra',about:'Con los barcos a la vista: cortas, largas y qué piden.',unit:'señales',
    brief:'Una pitada corta dura un segundo. Una larga, de cuatro a seis. Cuéntalas: una corta, caigo a estribor; dos, caigo a babor; tres, doy atrás. Cinco o más, rápidas, dudo de lo que haces.',
    note:'Las largas son de canal: dos largas y una corta, te paso por estribor. Dos largas y dos cortas, por babor.',
    cases:[
      blast('estribor','motora',20,'c','estribor',['babor','atras'],'¿Qué te dice?',['Una corta: cae a estribor.'],'Regla 34 a)','una pitada corta para indicar: «caigo a estribor»'),
      blast('babor','motora',-20,'cc','babor',['estribor','paso-babor'],'¿Qué te dice?',['Dos cortas: cae a babor.'],'Regla 34 a)','dos pitadas cortas para indicar: «caigo a babor»'),
      blast('atras','remolcador',35,'ccc','atras',['duda','babor'],'¿Qué te dice?',['Tres cortas: está dando atrás.','Ojo: aún puede llevar arrancada avante.'],'Regla 34 a)','tres pitadas cortas para indicar: «estoy dando atrás»'),
      blast('duda','mercante',25,'rrrrr','avante',['atras','conforme'],'¿Qué te dice?',['Cinco cortas y rápidas: no entiende tu maniobra o duda de que baste.','Haz ya algo claro.'],'Regla 34 d)','el buque en duda indicará inmediatamente esa duda emitiendo por lo menos cinco pitadas cortas y rápidas'),
      blast('paso-estribor','remolcador',-12,'LLc','avante',['paso-babor','conforme'],'Vais por un canal angosto y llega por tu popa. ¿Qué te dice?',['Dos largas avisan de que quiere adelantarte. La corta dice el lado, como al maniobrar: una, estribor.'],'Regla 34 c) i)','dos pitadas largas seguidas de una corta para indicar: «pretendo alcanzarle por su banda de estribor»'),
      blast('paso-babor','remolcador',12,'LLcc','avante',['paso-estribor','babor'],'Vais por un canal angosto y llega por tu popa. ¿Qué te dice?',['Dos largas y dos cortas: quiere adelantarte por tu babor.'],'Regla 34 c) i)','dos pitadas largas seguidas de dos cortas para indicar: «pretendo alcanzarle por su banda de babor»'),
      blast('conforme','motora',165,'LcLc','avante',['duda','paso-estribor'],'Canal angosto: le has pedido paso al de delante. ¿Qué contesta?',['Larga, corta, larga, corta: está conforme y te facilita el paso.','Si dudara, daría cinco cortas.'],'Regla 34 c) ii)','una pitada larga, una corta, una larga y una corta, en este orden'),
      blast('recodo','motora',30,'L','avante',['conforme','estribor'],'Te acercas a un recodo del canal y oyes esto. ¿Qué te dice?',['Una larga: viene alguien y no os veis.','Le contestas con otra larga.'],'Regla 34 e)','Los buques que se aproximen a un recodo o zona de un paso o canal en donde, por estar obstruida la visión, no puedan ver a otros buques, harán sonar una pitada larga')]},
  {id:'niebla',title:'Señales en la niebla',about:'Sin verlo, qué barco es y si se mueve.',unit:'señales',
    brief:'Con niebla no se pita para maniobrar: se pita para decir quién eres, cada dos minutos como mucho. Una larga, a motor y avanzando. Una larga y dos cortas, alguien con poca maniobra. Campana, fondeado o varado.',
    note:'A vela con niebla das una larga y dos cortas. Con menos de 12 m de eslora basta otra señal sonora eficaz, cada dos minutos como mucho.',
    cases:[
      fog('motor','mercante',25,'L','avante',['parado','vela'],['Una larga, cada dos minutos como mucho: a motor y con arrancada.','Escucha si la siguiente suena más cerca.'],'Regla 35 a)','Un buque de propulsión mecánica, con arrancada, emitirá una pitada larga a intervalos que no excedan de dos minutos'),
      fog('parado','remolcador',-50,'LL','quieto',['motor','fondeado'],['Dos largas separadas por unos dos segundos: a motor, pero parado y sin arrancada.'],'Regla 35 b)','dos pitadas largas consecutivas separadas por un intervalo de unos dos segundos entre ambas'),
      fog('vela','velero',45,'Lcc','avante',['remolcado','motor'],['Una larga y dos cortas: alguien con poca maniobra.','La comparten veleros, pesqueros, remolcadores y barcos sin gobierno.'],'Regla 35 c)','emitirán a intervalos que no excedan de dos minutos tres pitadas consecutivas, a saber, una larga seguida por dos cortas'),
      fog('remolcado','pesquero',-40,'Lccc','avante',['vela','practico'],['Una larga y tres cortas: es el último del remolque, si lleva tripulación.','Delante va el remolcador, que da una larga y dos cortas.'],'Regla 35 e)','una pitada larga seguida de tres cortas'),
      fog('fondeado','yate',40,'b','quieto',['varado','parado'],['Cinco segundos de campana, cada minuto como mucho: está fondeado.','Con 100 m o más, a la campana de proa la sigue un gong en popa.'],'Regla 35 g)','Un buque fondeado dará un repique de campana de unos cinco segundos de duración a intervalos que no excedan de un minuto',['bola']),
      fog('varado','arrastrero',48,'gggbggg','quieto',['fondeado','practico'],['Tres golpes claros, el repique y otros tres golpes: está varado.'],'Regla 35 h)','dará tres golpes de campana claros y separados inmediatamente antes y después del repique rápido de la campana',['bola','bola','bola']),
      fog('practico','motora',-35,'cccc','avante',['remolcado','vela'],['Cuatro cortas: un práctico de servicio, que así se identifica.','Va además de las señales que le tocan como barco a motor.'],'Regla 35 k)','podrá emitir, además de las señales prescritas en los párrafos a), b) o f), una señal de identificación consistente en cuatro pitadas cortas')]}
] as const satisfies readonly SignalLesson[]
export type SignalId=typeof lessons[number]['id']
export const lessonOf=(id:string):SignalLesson|undefined=>lessons.find(l=>l.id===id)
export const caseIds:string[]=lessons.flatMap(l=>l.cases.map(c=>c.id))

/** The black shapes as a drawing, one under the other. */
export function drawn(hoist:readonly Shape[]){
  const art:Record<Shape,string>={bola:'<circle cx="10" cy="10" r="8"/>','cono-abajo':'<path d="M2 2H18L10 18Z"/>',
    conos:'<path d="M2-7H18L2 27H18Z"/>',bicono:'<path d="M10-6 18 10 10 26 2 10Z"/>',cilindro:'<path d="M2-6H18V26H2Z"/>'}
  const tall:Record<Shape,number>={bola:20,'cono-abajo':20,conos:38,bicono:36,cilindro:36}
  let y=0
  const parts=hoist.map(s=>{
    const extra=(tall[s]-20)/2,part='<g transform="translate(0 '+(y+extra)+')">'+art[s]+'</g>'
    y+=tall[s]+5
    return part
  })
  return {body:parts.join(''),height:y-5,width:20}
}

/** One sitting: each question once, shuffled. What is missed comes back two later. */
export function sitting(lesson:SignalLesson,random:()=>number=Math.random){
  const shuffled=<V>(list:readonly V[])=>{
    const out=[...list]
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]
    }
    return out
  }
  const queue=shuffled(lesson.cases),total=queue.length
  let misses=0,right=0
  return {
    get current(){return queue[0] as Question|undefined},
    get misses(){return misses},
    get progress(){return right/total},
    choices:(q:Question)=>shuffled(q.options),
    answer(text:string){
      const q=queue.shift()
      if(!q)return false
      const ok=text===q.right
      if(ok)right++
      else{
        misses++
        queue.splice(Math.min(2,queue.length),0,q)
      }
      return ok
    }
  }
}

// Kept on the device with the same shape as the other parts of the training.
export type Mark={ok:number,ko:number,at:number}
export type SignalRecord={v:1,cases:Record<string,Mark>,lessons:Partial<Record<SignalId,{at:number,best:number}>>}
export const key='ria-per-marcas'
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):SignalRecord{
  const clean:SignalRecord={v:1,cases:{},lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {cases:c,lessons:l}=saved as {cases?:Record<string,Partial<Mark>|undefined>|null,lessons?:Record<string,{at?:unknown,best?:unknown}|undefined>|null}
  for(const id of caseIds){
    const m=c?.[id],ok=count(m?.ok),ko=count(m?.ko),at=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&at!==undefined)clean.cases[id]={ok,ko,at}
  }
  for(const {id} of lessons){
    const m=l?.[id],at=count(m?.at),best=count(m?.best)
    if(at!==undefined&&best!==undefined)clean.lessons[id]={at,best}
  }
  return clean
}
/** Joins two records, as an account will: per question, the most practised wins. */
export function merge(a:SignalRecord,b:SignalRecord):SignalRecord{
  const out:SignalRecord={v:1,cases:{...a.cases},lessons:{...a.lessons}}
  for(const id of caseIds){
    const x=a.cases[id],y=b.cases[id]
    if(y&&(!x||y.ok+y.ko>x.ok+x.ko||y.ok+y.ko===x.ok+x.ko&&y.at>x.at))out.cases[id]=y
  }
  for(const {id} of lessons){
    const x=a.lessons[id],y=b.lessons[id]
    if(y)out.lessons[id]=x?{at:Math.max(x.at,y.at),best:Math.min(x.best,y.best)}:y
  }
  return out
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:SignalRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{/* Private mode: nothing is kept. */}}
  return {
    get record(){return record},
    passed:(id:SignalId)=>!!record.lessons[id],
    best:(id:SignalId)=>record.lessons[id]?.best,
    known:()=>caseIds.filter(id=>(record.cases[id]?.ok??0)>0).length,
    note(id:string,ok:boolean){
      const m=record.cases[id]??{ok:0,ko:0,at:0}
      record.cases[id]={ok:m.ok+(ok?1:0),ko:m.ko+(ok?0:1),at:now()}
      save()
    },
    pass(id:SignalId,misses:number){
      record.lessons[id]={at:now(),best:Math.min(misses,record.lessons[id]?.best??misses)}
      save()
    }
  }
}
