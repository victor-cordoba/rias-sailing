// The test of unit 1 of the PER: ten questions with four answers each. The
// questions are ours, written from the terms of the syllabus in per.ts.
// None comes from an official exam, and the screen says so. No document
// here: questions, the draw, the score and what is kept.
import {parts,type Part,type TermId} from './per.ts'

export type TestQuestion={id:string,part:Part,
  /** Shown on its plate or on the boat once it is answered. */
  term:TermId,ask:string,right:string,wrong:readonly [string,string,string],why:string}
const q=(id:string,part:Part,term:TermId,ask:string,right:string,wrong:TestQuestion['wrong'],why:string):TestQuestion=>({id,part,term,ask,right,wrong,why})
export const questions:readonly TestQuestion[]=[
  q('crujia','1.1','crujia','¿Qué línea separa la banda de babor de la de estribor?','La línea de crujía',['La línea de flotación','La línea de fondeo','La regala'],'La crujía va de proa a popa por el centro del barco.'),
  q('aleta','1.1','aleta-estribor','Estás al timón mirando a proa y algo flota detrás, a tu derecha. ¿Por dónde lo tienes?','Por la aleta de estribor',['Por la amura de estribor','Por el través de estribor','Por la aleta de babor'],'Las aletas quedan hacia popa y las amuras hacia proa. Mirando a proa, la derecha es estribor.'),
  q('traves','1.1','traves-babor','Un faro queda justo en perpendicular a tu crujía, a la izquierda. ¿Dónde lo tienes?','Por el través de babor',['Por la amura de babor','Por la aleta de babor','Por la popa'],'El través es la dirección perpendicular a la crujía.'),
  q('babor-popa','1.1','babor','Caminas de proa a popa por el centro de la cubierta. ¿Qué banda te queda a la derecha?','Babor',['Estribor','Barlovento','Sotavento'],'Babor es la izquierda mirando a proa. Tú miras a popa, así que te queda a la derecha.'),
  q('carena','1.1','obra-viva','¿Qué otro nombre tiene la obra viva?','Carena',['Regala','Obra muerta','Sentina'],'Es la parte sumergida del casco, por debajo de la flotación.'),
  q('carga','1.1','obra-muerta','Cargas el barco y se hunde un poco más. ¿Qué pasa con la obra muerta?','Disminuye',['Aumenta','No cambia','Desaparece la obra viva'],'La flotación sube por el casco: queda más obra viva y menos obra muerta.'),
  q('imbornal','1.1','imbornal','Una ola llena la bañera. ¿Por dónde se vacía sola?','Por los imbornales',['Por los manguerotes','Por los portillos','Por los grifos de fondo'],'Los imbornales dan salida al mar al agua de la bañera y de la cubierta.'),
  q('guardamancebos','1.1','guardamancebos','¿Qué sostienen los candeleros?','Los guardamancebos',['Los guardines','Los baos','Los brazos del ancla'],'Son los cables que rodean la cubierta para que nadie caiga al agua.'),
  q('manguerote','1.1','manguerote','¿Para qué sirve un manguerote?','Para ventilar el interior',['Para achicar la sentina','Para guiar la cadena del ancla','Para llenar el depósito de agua'],'Es un tubo con la boca acodada que mete o saca aire.'),
  q('codaste','1.2','codaste','¿Qué pieza remata el casco por la popa, desde la quilla hacia arriba?','El codaste',['La roda','El bao','El mamparo'],'La roda hace lo mismo por la proa.'),
  q('bao','1.2','bao','¿Qué piezas van de costado a costado y sostienen la cubierta?','Los baos',['Las cuadernas','Los mamparos','Los candeleros'],'Cada bao une por arriba los dos lados de una cuaderna.'),
  q('cuaderna','1.2','cuaderna','Si la quilla es la columna del barco, ¿cuáles son sus costillas?','Las cuadernas',['Los baos','Las regalas','Los guardines'],'Nacen en la quilla, suben por los costados y dan forma al casco.'),
  q('sentina','1.2','sentina','Encuentras agua dulce derramada en la cabina. ¿Dónde acabará si no la secas?','En la sentina',['En la obra viva','En la bañera','En la bocina'],'La sentina es el hueco más bajo del barco y ahí se junta el agua.'),
  q('grifo','1.2','grifo','Se rompe la manguera de una toma de mar y entra agua. ¿Qué cierras primero?','El grifo de fondo',['El manguerote','El imbornal','La escotilla principal'],'Es la válvula que va pegada al casco: corta la entrada de agua.'),
  q('regala','1.2','regala','¿Qué pieza cubre la borda por su parte superior?','La regala',['La quilla','El plan','La roda'],'Corre a lo largo de la borda, por encima.'),
  q('mamparo','1.2','mamparo','Un barco lleva una pared estanca cerca de la proa. ¿Cómo se llama esa pared?','Mamparo',['Bao','Plan','Cuaderna'],'Los mamparos dividen el interior. Si son estancos, el agua no pasa de un lado a otro.'),
  q('barboten','1.3','barboten','¿Qué pieza del molinete encaja con los eslabones de la cadena?','El barbotén',['El arganeo','El capacete','El embrague'],'Tiene huecos a la medida de los eslabones.'),
  q('embrague','1.3','embrague','Quieres que el ancla caiga por su peso, sin que gire el motor del molinete. ¿Qué sueltas, con el freno a mano?','El embrague',['El arganeo','La mecha','El grillete de unión'],'Desembragado, el barbotén gira suelto. Con el freno controlas la caída.'),
  q('arganeo','1.3','arganeo','¿En qué parte del ancla se engancha la línea de fondeo?','En el arganeo',['En la cruz','En el mapa','En el pico de loro'],'El grillete de unión une la cadena con esa argolla.'),
  q('cruz','1.3','cruz','En un ancla, ¿dónde se juntan la caña y los brazos?','En la cruz',['En el arganeo','En la uña','En el mapa'],'La cruz queda en la parte de abajo, al otro extremo del arganeo.'),
  q('pique','1.3','pique','Recoges cadena y queda vertical, con el ancla aún en el fondo. ¿Cómo está el ancla?','A pique',['A la pendura','Clara','Garreando'],'A pique, la proa está justo encima del ancla.'),
  q('pendura','1.3','pendura','El ancla cuelga fuera de la proa, lista para dar fondo. ¿Cómo está?','A la pendura',['A pique','Zarpada','Virada'],'Está colgada y sin tocar el fondo, preparada para soltarla.'),
  q('filar','1.3','filar','Sube el viento y quieres más cadena en el agua. ¿Qué haces?','Filar cadena',['Virar cadena','Levar el ancla','Poner el ancla a pique'],'Filar es soltar cadena poco a poco. Virar es recogerla.'),
  q('zarpar','1.3','zarpar','¿Cómo se dice que el ancla se despega del fondo?','Que zarpa',['Que queda a pique','Que se fila','Que está a la pendura'],'Hasta que no zarpa, el barco sigue sujeto.'),
  q('rezon','1.3','rezon','¿Qué ancla tiene cuatro brazos o más y ningún cepo?','El rezón',['La de arado','La Danforth','Ninguna: todas tienen dos brazos'],'Es pequeña y se usa sobre todo en botes.'),
  q('limera','1.4','limera','¿Por dónde atraviesa el casco la mecha del timón?','Por la limera',['Por la bocina','Por un imbornal','Por la lumbrera'],'La limera es del timón. La bocina es del eje de la hélice.'),
  q('guardines','1.4','guardines','La rueda gira, pero el timón no responde. ¿Qué se ha podido romper, de estas cuatro cosas?','Los guardines',['Los guardamancebos','El barbotén','La regala'],'Son los cables o cadenas que llevan el giro de la rueda hasta la mecha.'),
  q('mecha','1.4','mecha','¿Qué parte del timón es el eje sobre el que gira la pala?','La mecha',['La limera','El codaste','La caña'],'Une la pala con la caña o con la rueda.'),
  q('bocina','1.5','bocina','¿Cómo se llama el tubo por el que el eje de la hélice sale del casco?','Bocina',['Limera','Capacete','Núcleo'],'Sostiene el eje y evita que entre agua.'),
  q('capacete','1.5','capacete','¿Qué pieza cubre el extremo de la hélice y protege su tuerca?','El capacete',['El núcleo','La bocina','El barbotén'],'Va detrás del núcleo.'),
  q('dextrogira','1.5','dextrogira','Miras la hélice desde popa. Con el barco avante gira como las agujas del reloj. ¿Cómo es?','Dextrógira',['Levógira','De palas abatibles','Gemela de giro al interior'],'Dextrógira: gira a la derecha, vista desde popa y dando avante.'),
  q('gemelas','1.5','gemelas','Dos hélices gemelas de giro al exterior, dando avante. ¿Cómo es la de babor?','Levógira',['Dextrógira','Igual que la de estribor','Gira hacia crujía por arriba'],'Cada una gira hacia su banda: la de babor a la izquierda y la de estribor a la derecha.'),
  q('abatible','1.5','abatible','¿Qué gana un velero con una hélice de palas abatibles?','Menos freno al navegar a vela',['Más empuje al dar atrás','Menos calado','Girar sin usar el timón'],'Al navegar a vela, las palas se pliegan y ofrecen menos resistencia.'),
  q('puntal','1.6','puntal','¿Qué se mide en vertical desde la quilla hasta la cubierta?','El puntal',['El franco bordo','El calado','La manga'],'El franco bordo solo cuenta lo que sale del agua y el calado, lo que se hunde.'),
  q('calado-medio','1.6','calado-medio','Calado de proa, 1,60 m. Calado de popa, 2,00 m. ¿Cuál es el calado medio?','1,80 m',['0,40 m','3,60 m','2,00 m'],'Se suman y se divide entre dos: 3,60 entre 2 son 1,80 m.'),
  q('asiento','1.6','asiento','Calado de proa, 1,60 m. Calado de popa, 2,00 m. ¿Cómo está el barco?','Apopado, con 0,40 m de asiento',['Aproado, con 0,40 m de asiento','Apopado, con 1,80 m de asiento','En calados iguales'],'El asiento es la diferencia entre los dos calados. Cala más por la popa, así que va apopado.'),
  q('francobordo','1.6','francobordo','Sube más gente a bordo. ¿Qué medida se hace más pequeña?','El franco bordo',['El calado medio','El puntal','La eslora'],'El barco se hunde un poco: crece el calado y baja el franco bordo. El puntal es del casco y no cambia.'),
  q('desplazamiento','1.6','desplazamiento','¿Qué es el desplazamiento máximo de un barco de recreo?','Su peso con toda la carga y la gente que admite',['La distancia más larga que puede navegar','El peso del casco vacío','Su velocidad más alta'],'El peso del barco es igual al del agua que aparta.'),
  q('manga','1.6','manga-maxima','Buscas amarre y te piden el ancho mayor del barco. ¿Qué medida das?','La manga máxima',['La eslora','El puntal','El asiento'],'La manga se puede medir en cualquier punto. La máxima es la mayor.'),
  q('sotavento','1.7','sotavento','El viento te entra por babor. ¿Qué banda es la de sotavento?','Estribor',['Babor','La que queda más alta','La de la aleta de babor'],'Barlovento es por donde llega el viento. Sotavento, la banda contraria.'),
  q('adrizar','1.7','adrizar','Una racha inclina el barco y quieres que vuelva a estar derecho. ¿Cómo se llama eso?','Adrizar',['Escorar','Filar','Levar'],'Escorar es inclinarse. Adrizar, volver a la posición derecha.'),
  q('escora-banda','1.7','escorar','Navegas a vela con viento por estribor. ¿Hacia dónde escora el barco normalmente?','Hacia babor',['Hacia estribor','Hacia proa','Hacia popa'],'El viento en las velas inclina el barco hacia sotavento, que aquí es babor.')
]
export const length=10
/** The exam gives unit 1 four questions, in annex II of the Real Decreto. */
export const examShare=4

const shuffled=<V>(list:readonly V[],random:()=>number)=>{
  const out=[...list]
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
/**
 * One test: a question of each part of the unit and three more from any.
 * Those missed or never seen come first. Each is asked once, as in an exam.
 */
export function exam(marks:Partial<Record<string,Mark>>={},random:()=>number=Math.random){
  // Less is sooner: last time missed, never seen, then the least practised.
  const turn=({id}:TestQuestion)=>{const m=marks[id];return !m?0:m.last?m.ok:-1}
  const sorted=shuffled(questions,random).sort((a,b)=>turn(a)-turn(b))
  const first=(Object.keys(parts) as Part[]).map(part=>sorted.find(x=>x.part===part)!)
  const list=shuffled([...first,...sorted.filter(x=>!first.includes(x)).slice(0,length-first.length)],random)
  const options=list.map(x=>shuffled([x.right,...x.wrong],random))
  const missed:TestQuestion[]=[]
  let at=0
  return {
    list,missed,
    get current(){return list[at] as TestQuestion|undefined},
    get options(){return options[at]??[]},
    get number(){return at+1},
    get right(){return at-missed.length},
    get progress(){return at/list.length},
    answer(text:string){
      const now=list[at]
      if(!now)return false
      at++
      const ok=text===now.right
      if(!ok)missed.push(now)
      return ok
    }
  }
}

// Kept on the device with the same shape as the other parts of the training.
export type Mark={ok:number,ko:number,at:number,
  /** Whether the last answer was right. */
  last:boolean}
export type TestRecord={v:1,cases:Partial<Record<string,Mark>>,best?:{right:number,at:number}}
export const key='ria-per-test'
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):TestRecord{
  const clean:TestRecord={v:1,cases:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {cases,best}=saved as {cases?:Record<string,Partial<Mark>|undefined>|null,best?:{right?:unknown,at?:unknown}|null}
  for(const {id} of questions){
    const m=cases?.[id],ok=count(m?.ok),ko=count(m?.ko),at=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&at!==undefined&&typeof m?.last==='boolean')clean.cases[id]={ok,ko,at,last:m.last}
  }
  const right=count(best?.right),at=count(best?.at)
  if(right!==undefined&&right<=length&&at!==undefined)clean.best={right,at}
  return clean
}
/** Joins two records, as an account will: per question, the most practised wins. */
export function merge(a:TestRecord,b:TestRecord):TestRecord{
  const out:TestRecord={v:1,cases:{...a.cases}}
  for(const {id} of questions){
    const x=a.cases[id],y=b.cases[id]
    if(y&&(!x||y.ok+y.ko>x.ok+x.ko||y.ok+y.ko===x.ok+x.ko&&y.at>x.at))out.cases[id]=y
  }
  const [x,y]=[a.best,b.best],best=x&&y?y.right>x.right||y.right===x.right&&y.at>x.at?y:x:x??y
  if(best)out.best=best
  return out
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:TestRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{/* Private mode: nothing is kept. */}}
  return {
    get record(){return record},
    note(id:string,ok:boolean){
      const m=record.cases[id]
      record.cases[id]={ok:(m?.ok??0)+(ok?1:0),ko:(m?.ko??0)+(ok?0:1),at:now(),last:ok}
      save()
    },
    finish(right:number){
      if(!record.best||right>=record.best.right)record.best={right,at:now()}
      save()
    }
  }
}
