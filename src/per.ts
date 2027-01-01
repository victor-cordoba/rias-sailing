// Training for the Spanish PER licence. This first part is the vocabulary
// of the boat, pointed at on the hulls of the game or, for what they do not
// show, on the plates of per-laminas.ts. The terms come from
// «Unidad teórica 1, Nomenclatura náutica» of the PER syllabus in annex II
// of Real Decreto 875/2014 (consolidated text of 30 December 2025). The
// definitions are ours, written for play: they are no official text.
import {fleet,type BoatId} from './fleet.ts'
import {plates,type PlateId} from './per-laminas.ts'

export type Point=readonly [number,number,number]
/** Camera round the boat: degrees from astern towards port, and degrees up. */
export type View=readonly [number,number]
export type Term={id:string,name:string,def:string,
  /** Shown after the name when two terms share it, as with the two sides. */
  hue?:'red'|'green'}

const term=(id:string,name:string,def:string,hue?:Term['hue']):Term=>({id,name,def,hue})
export const terms=[
  term('proa','La proa','La parte de delante del barco, la que abre el agua al avanzar.'),
  term('popa','La popa','La parte de atrás del barco. Lo que queda a popa queda detrás.'),
  term('babor','Babor','La banda izquierda mirando de popa a proa. Su luz de navegación es roja.','red'),
  term('estribor','Estribor','La banda derecha mirando de popa a proa. Su luz de navegación es verde.','green'),
  term('amura-babor','La amura de babor','Donde el costado de babor se curva para cerrarse hacia la proa.','red'),
  term('amura-estribor','La amura de estribor','Donde el costado de estribor se curva para cerrarse hacia la proa.','green'),
  term('traves-babor','El través de babor','El centro del costado de babor. Por el través es en perpendicular a la crujía.','red'),
  term('traves-estribor','El través de estribor','El centro del costado de estribor. Por el través es en perpendicular a la crujía.','green'),
  term('aleta-babor','La aleta de babor','Donde el costado de babor se curva para cerrarse hacia la popa.','red'),
  term('aleta-estribor','La aleta de estribor','Donde el costado de estribor se curva para cerrarse hacia la popa.','green'),
  term('cubierta','La cubierta','El cierre del casco por arriba: el suelo exterior por el que se camina.'),
  term('obra-muerta','La obra muerta','La parte del casco que queda fuera del agua, por encima de la flotación.'),
  term('obra-viva','La obra viva','La parte del casco que va sumergida, por debajo de la flotación. También se llama carena.'),
  term('roda','La roda','La pieza que sube desde la quilla y remata el casco por la proa.'),
  term('borda','La borda','El canto superior del costado. La regala es la pieza que la cubre.'),
  term('banera','La bañera','El hueco de la cubierta, a popa, donde va la tripulación y se gobierna. Desagua por los imbornales.'),
  term('escotilla','La escotilla principal','La abertura por la que se baja de la bañera a la cabina.'),
  term('lumbrera','Una lumbrera','Abertura con cristal en la cubierta, que da luz y ventilación al interior.'),
  term('portillo','Un portillo','Ventana en el costado o en la caseta, que da luz y ventilación.'),
  term('rueda','La rueda','Con ella se gobierna el timón. En barcos pequeños hace lo mismo una caña.'),
  term('candelero','Un candelero','Barra vertical fija en el borde de la cubierta. Sostiene los guardamancebos.'),
  term('guardamancebos','Los guardamancebos','Los cables que corren por los candeleros para que nadie caiga al agua.'),
  term('pasamanos','Un pasamanos','Barra fija para agarrarse al moverse por el barco. Esta es la de la mesa de la bañera.'),
  // From here on, the terms are shown on the plates of per-laminas.ts.
  term('casco','El casco','El cuerpo del barco, lo que lo hace flotar. No cuenta ni el palo ni lo que va sobre la cubierta.'),
  term('costado','El costado','Cada uno de los dos lados del casco, de proa a popa: el de babor y el de estribor.'),
  term('crujia','La línea de crujía','La línea que va de proa a popa por el centro y parte el barco en babor y estribor. El plano de crujía es el corte vertical que pasa por ella.'),
  term('flotacion','El plano de flotación','El plano de la superficie del agua con el barco a flote. Separa la obra viva de la obra muerta.'),
  term('imbornal','Un imbornal','Agujero por el que se va al mar el agua que entra en la bañera o en la cubierta.'),
  term('manguerote','Un manguerote','Tubo con la boca acodada que mete aire en el interior. Se orienta hacia el viento, o al revés para sacarlo.'),
  term('tragaluz','Un tragaluz','Cristal en la cubierta o en el techo de la caseta para que entre luz. La lumbrera, además, se abre y ventila.'),
  term('quilla','La quilla','La pieza que corre por abajo, de proa a popa. Es la columna del casco: de ella salen las cuadernas.'),
  term('codaste','El codaste','La pieza que sube desde la quilla y remata el casco por la popa. Por la proa lo remata la roda.'),
  term('cuaderna','Una cuaderna','Cada una de las costillas que nacen en la quilla y suben por los dos costados. Dan forma al casco.'),
  term('bao','Un bao','Viga que cruza de costado a costado, une la cuaderna por arriba y sostiene la cubierta.'),
  term('regala','La regala','La pieza que cubre la borda por arriba, todo a lo largo.'),
  term('mamparo','Un mamparo','Pared que divide el interior del barco. Los estancos impiden que el agua pase de una parte a otra.'),
  term('plan','El plan','El piso más bajo del interior, sobre el fondo del barco. Debajo queda la sentina.'),
  term('sentina','La sentina','El hueco más bajo del barco, debajo del plan. Ahí se junta el agua que entra.'),
  term('grifo','Un grifo de fondo','Válvula en un agujero del casco, por debajo del agua. Si se rompe la manguera, se cierra y no entra mar.'),
  term('bomba','La bomba de achique','Saca al mar el agua de la sentina. Puede ser manual o eléctrica.'),
  term('molinete','El molinete','La máquina de la proa que recoge la cadena y sube el ancla. Va a mano o con motor.'),
  term('embrague','El embrague','Une el barbotén al motor del molinete. Desembragado, el barbotén gira suelto y la cadena cae sola.'),
  term('barboten','El barbotén','La rueda del molinete con huecos a la medida de los eslabones. Es la que agarra la cadena.'),
  term('freno','El freno','Aprieta el barbotén para frenar o parar la cadena cuando va suelto.'),
  term('linea','La línea de fondeo','Todo lo que une el ancla con el barco: cadena, cabo o las dos cosas.'),
  term('grillete','El grillete de unión','La pieza en forma de U, cerrada con un perno, que une la cadena al arganeo del ancla.'),
  term('arganeo','El arganeo','La argolla del extremo de la caña, donde se engancha la cadena.'),
  term('cana','La caña del ancla','La barra larga que va del arganeo a la cruz. No la confundas con la caña del timón.'),
  term('cruz','La cruz','Donde se unen la caña y los brazos, en la parte de abajo del ancla.'),
  term('brazo','Un brazo','Cada una de las dos ramas que salen de la cruz y terminan en una uña.'),
  term('una','Una uña','El extremo ancho de cada brazo, el que se clava en el fondo.'),
  term('mapa','El mapa','La cara plana de la uña, la que empuja contra la arena. También se llama palma.'),
  term('pico','El pico de loro','La punta de la uña, lo primero que entra en el fondo.'),
  term('arado','El ancla de arado','La uña tiene forma de reja de arado, de una sola pieza con dos caras. También la llaman CQR.'),
  term('danforth','El ancla Danforth','Dos uñas largas y planas que giran juntas, con la caña en medio. Se guarda casi plana.'),
  term('rezon','El rezón','Ancla pequeña de cuatro brazos o más, sin cepo. Sirve para botes y para agarrar en roca.'),
  term('pendura','Ancla a la pendura','El ancla cuelga fuera, por la proa, lista para caer. Aún no ha tocado el fondo.'),
  term('filar','Filar cadena','Soltar cadena poco a poco y bajo control. Lo contrario es virar.'),
  term('pique','Ancla a pique','La cadena queda vertical, con la proa justo encima del ancla, que sigue en el fondo.'),
  term('virar','Virar cadena','Recoger cadena con el molinete. Aquí virar no es cambiar de rumbo.'),
  term('zarpar','Zarpar el ancla','El momento en que el ancla se despega del fondo. Desde ahí, el barco ya no está sujeto.'),
  term('levar','Levar el ancla','Subir el ancla desde el fondo hasta dejarla en su sitio a bordo.'),
  term('clara','Ancla clara y libre','Asoma sin vueltas de cadena, que es estar clara, y sin nada enganchado, que es estar libre.'),
  term('cana-timon','La caña del timón','La palanca que gira el timón a mano. En los barcos con rueda suele haber una de emergencia.'),
  term('mecha','La mecha','El eje vertical del timón. Une la pala con la caña o con la rueda y las hace girar juntas.'),
  term('limera','La limera','El agujero del casco por el que pasa la mecha.'),
  term('guardines','Los guardines','Los cables o cadenas que llevan el giro de la rueda hasta la mecha.'),
  term('pala','La pala del timón','La parte plana que va en el agua. Al girar desvía el agua y el barco cambia de rumbo.'),
  term('eje','El eje de la hélice','La barra que lleva el giro del motor hasta la hélice.'),
  term('bocina','La bocina','El tubo que atraviesa el casco y por el que sale el eje. Lo sostiene y no deja entrar agua.'),
  term('nucleo','El núcleo','El centro de la hélice, encajado en el eje. De él salen las palas.'),
  term('pala-helice','Una pala de la hélice','Cada una de las aspas que empujan el agua.'),
  term('capacete','El capacete','La pieza que tapa el núcleo por detrás y protege la tuerca que sujeta la hélice.'),
  term('dextrogira','La hélice dextrógira','Vista desde popa y dando avante, gira a la derecha, como las agujas del reloj.'),
  term('levogira','La hélice levógira','Vista desde popa y dando avante, gira a la izquierda, contra las agujas del reloj.'),
  term('gemelas','Gemelas de giro al exterior','Dos hélices que giran hacia fuera al dar avante: la de estribor es dextrógira y la de babor, levógira.'),
  term('abatible','La hélice de palas abatibles','Sus palas se pliegan hacia popa al navegar a vela y frenan menos. Al dar motor se abren.'),
  term('eslora','La eslora','El largo del barco, de proa a popa.'),
  term('manga','La manga','El ancho del barco en el punto donde se mida.'),
  term('manga-maxima','La manga máxima','El ancho del barco donde es más ancho.'),
  term('puntal','El puntal','La altura del casco, desde la quilla hasta la cubierta, medida en el centro del barco.'),
  term('francobordo','El franco bordo','La altura desde el agua hasta la cubierta, medida en el centro del barco. Cuanta más carga, menos queda.'),
  term('calado-proa','El calado de proa','Lo que se hunde el barco por la proa: del agua a la parte baja de la quilla.'),
  term('calado-popa','El calado de popa','Lo que se hunde el barco por la popa: del agua a la parte baja de la quilla.'),
  term('calado-medio','El calado medio','La mitad de la suma del calado de proa y el de popa.'),
  term('asiento','El asiento','La diferencia entre el calado de popa y el de proa. Si cala más a popa, el barco va apopado. Si cala más a proa, va aproado.'),
  term('desplazamiento','El desplazamiento','Lo que pesa el barco, igual que el agua que aparta. El máximo es el peso con toda la carga y la gente que admite.'),
  term('barlovento','Barlovento','El lado por el que llega el viento.'),
  term('sotavento','Sotavento','El lado por el que se va el viento, el contrario a barlovento.'),
  term('escorar','Escorar','Inclinarse hacia una banda, por el viento o por la carga.'),
  term('adrizar','Adrizar','Volver a poner derecho un barco escorado.')
] as const satisfies readonly Term[]
export type TermId=typeof terms[number]['id']
export const termOf=(id:TermId):Term=>terms.find(t=>t.id===id)!

/** The seven parts of «Unidad teórica 1», as the syllabus names them. */
export const parts={'1.1':'Casco','1.2':'Estructura','1.3':'Equipo de fondeo','1.4':'Timón','1.5':'Hélice','1.6':'Dimensiones','1.7':'Terminología'} as const
export type Part=keyof typeof parts
export type Lesson={id:string,title:string,about:string,terms:readonly TermId[],
  /** The lesson is taught on this hull. Without it, on the one being sailed. */
  boat?:BoatId,
  /** The drawing it is taught on, when it is not taught on a hull. */
  plate?:PlateId,
  /** Part of unit 1 in the syllabus. */
  part:Part,
  /** Places to look from. A question takes one that shows its answer. */
  views:readonly View[]}
export const lessons=[
  {id:'bandas',part:'1.1',title:'Proa, popa, babor y estribor',about:'Las cuatro palabras de las que sale todo lo demás.',
    terms:['proa','popa','babor','estribor'],views:[[0,22],[58,18],[-58,18],[180,22],[128,18],[-128,18]]},
  {id:'costados',part:'1.1',title:'Amuras, través y aletas',about:'Las seis zonas del costado, por babor y por estribor.',
    terms:['amura-babor','amura-estribor','traves-babor','traves-estribor','aleta-babor','aleta-estribor'],
    views:[[0,40],[35,36],[-35,36],[180,40],[145,36],[-145,36]]},
  {id:'casco',part:'1.1',title:'El casco por fuera',about:'Siete partes del casco, señaladas en el Oceanis 34.1.',boat:'oceanis',
    terms:['roda','cubierta','lumbrera','portillo','obra-muerta','obra-viva','borda'],views:[[-66,10],[-112,10]]},
  {id:'cubierta',part:'1.1',title:'Cubierta y bañera',about:'Seis partes de la cubierta, señaladas en el Oceanis 34.1.',boat:'oceanis',
    terms:['banera','escotilla','rueda','candelero','guardamancebos','pasamanos'],views:[[-35,32],[-16,38]]},
  {id:'planos',part:'1.1',title:'Crujía, flotación y ventilación',about:'Los planos que parten el casco y por dónde entra la luz y el aire.',plate:'planos',
    terms:['casco','costado','crujia','flotacion','imbornal','manguerote','tragaluz'],views:[]},
  {id:'estructura',part:'1.2',title:'El esqueleto del barco',about:'Quilla, cuadernas, baos y lo que los une.',plate:'estructura',
    terms:['quilla','codaste','cuaderna','bao','regala','mamparo'],views:[]},
  {id:'fondo',part:'1.2',title:'Sentina y achique',about:'El fondo por dentro: dónde se junta el agua y cómo sale.',plate:'fondo',
    terms:['plan','sentina','grifo','bomba'],views:[]},
  {id:'molinete',part:'1.3',title:'Molinete y línea de fondeo',about:'De la cubierta al ancla, pieza a pieza.',plate:'molinete',
    terms:['molinete','embrague','barboten','freno','linea','grillete'],views:[]},
  {id:'ancla',part:'1.3',title:'Las partes del ancla',about:'Un ancla sin cepo, del arganeo al pico de loro.',plate:'ancla',
    terms:['arganeo','cana','cruz','brazo','una','mapa','pico'],views:[]},
  {id:'tipos',part:'1.3',title:'Tres formas de ancla',about:'Arado, Danforth y rezón.',plate:'tipos',
    terms:['arado','danforth','rezon'],views:[]},
  {id:'maniobra',part:'1.3',title:'Las palabras del fondeo',about:'De filar cadena a tener el ancla clara.',plate:'maniobra',
    terms:['pendura','filar','pique','virar','zarpar','levar','clara'],views:[]},
  {id:'timon',part:'1.4',title:'El timón por dentro',about:'De la caña o la rueda hasta la pala.',plate:'timon',
    terms:['cana-timon','mecha','limera','guardines','pala'],views:[]},
  {id:'helice',part:'1.5',title:'La hélice y su eje',about:'Del motor a las palas.',plate:'helice',
    terms:['eje','bocina','nucleo','pala-helice','capacete'],views:[]},
  {id:'giro',part:'1.5',title:'Hacia dónde gira la hélice',about:'Dextrógira, levógira, gemelas y abatible.',plate:'giro',
    terms:['dextrogira','levogira','gemelas','abatible'],views:[]},
  {id:'medidas',part:'1.6',title:'Las medidas del barco',about:'Largo, ancho y alto, con su nombre.',plate:'medidas',
    terms:['eslora','manga','manga-maxima','puntal','francobordo'],views:[]},
  {id:'calados',part:'1.6',title:'Calados, asiento y peso',about:'Cuánto se hunde por cada lado y cuánto pesa.',plate:'calados',
    terms:['calado-proa','calado-popa','calado-medio','asiento','desplazamiento'],views:[]},
  {id:'escora',part:'1.7',title:'Escora y viento',about:'Escorar, adrizar, barlovento y sotavento.',plate:'escora',
    terms:['barlovento','sotavento','escorar','adrizar'],views:[]}
] as const satisfies readonly Lesson[]
export type LessonId=typeof lessons[number]['id']
export const lessonOf=(id:LessonId):Lesson=>lessons.find(l=>l.id===id)!

// Height of the sheer above the water, amidships.
const sheer:Record<BoatId,number>={j80:.92,oceanis:1.2,cat16:.52,ilca:.36}
// Parts of the Oceanis on its starboard side, in boat metres: starboard +X,
// up +Y, bow -Z. They are shown on the windward side, clear of the sails.
const cruiser:Partial<Record<TermId,Point>>={
  roda:[0,.6,-4.95],cubierta:[.75,1.1,-3],lumbrera:[0,1.6,-2.07],portillo:[1.68,.72,-.6],'obra-viva':[1.6,-.2,1],
  'obra-muerta':[1.76,.6,2.4],borda:[1.7,1.2,3.3],
  // A stanchion and the wire between the next two, from guards.ts.
  candelero:[1.41,1.4,-1.605],guardamancebos:[1.69,1.66,2],
  // The hatch over the way below, the rail of the cockpit table and a wheel.
  escotilla:[0,1.6,1.5],pasamanos:[0,1.72,2.874],rueda:[.99,1.7,3.82],banera:[-.55,.95,4.45]
}
/** Where each term sits on a hull, or nothing when that hull lacks it. */
export function anchor(boat:BoatId,id:TermId,windward:1|-1=1):Point|undefined{
  const {length,beam}=fleet[boat],y=sheer[boat],half=beam/2
  const side=id.endsWith('-babor')||id==='babor'?-1:1
  if(id==='proa')return [0,y+.12,-length*.47]
  if(id==='popa')return [0,y,length*.47]
  if(id==='babor'||id==='estribor'||id.startsWith('traves-'))return [side*half*.97,y,length*.04]
  if(id.startsWith('amura-'))return [side*half*.56,y+.06,-length*.32]
  if(id.startsWith('aleta-'))return [side*half*.86,y,length*.37]
  const p=boat==='oceanis'?cruiser[id]:undefined
  return p&&[p[0]*windward,p[1],p[2]]
}

export type Question={kind:'find'|'name',term:TermId,view:View,
  /** For 'name': the names offered, the right one among them. */
  options:readonly TermId[]}
const shuffled=<V>(list:readonly V[],random:()=>number)=>{
  const out=[...list]
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}
/** Where a term sits on the plate of a lesson, from its top left corner. */
export const onPlate=(lesson:Lesson,id:TermId):readonly [number,number]|undefined=>
  lesson.plate&&(plates[lesson.plate].points as Partial<Record<TermId,readonly [number,number]>>)[id]
/** The lesson that teaches a term. */
export const lessonWith=(id:TermId):Lesson=>lessons.find(l=>(l.terms as readonly TermId[]).includes(id))!
// A view shows a point well when the camera is on its side of the boat.
/** The places to look from. Those of a lesson on one side follow the wind. */
export const viewsOf=(lesson:Lesson,windward:1|-1=1):readonly View[]=>lesson.boat?lesson.views.map(([a,e])=>[a*windward,e] as const):lesson.views
function viewFor(lesson:Lesson,boat:BoatId,id:TermId,random:()=>number,windward:1|-1):View{
  // A plate has a single view, the drawing itself.
  if(lesson.plate)return [0,0]
  const p=anchor(boat,id,windward)!,views=viewsOf(lesson,windward)
  const facing=views.filter(([angle])=>{
    const a=angle*Math.PI/180
    // Camera offset from the boat in boat axes: port for positive angles.
    return -Math.sin(a)*p[0]+Math.cos(a)*p[2]>-.35*fleet[boat].beam
  })
  const pool=facing.length?facing:views
  return pool[Math.floor(random()*pool.length)]
}
/**
 * One sitting of a lesson: every term is first looked for on the boat and
 * later named. A miss comes back three questions on, until it is right.
 */
export function drill(lesson:Lesson,boat:BoatId,random:()=>number=Math.random,windward:1|-1=1){
  const ids=lesson.terms.filter(id=>lesson.plate?onPlate(lesson,id):anchor(boat,id))
  const ask=(kind:Question['kind'],id:TermId):Question=>{
    const others=shuffled(ids.filter(o=>o!==id),random).slice(0,2)
    return {kind,term:id,view:viewFor(lesson,boat,id,random,windward),options:kind==='name'?shuffled([id,...others],random):[]}
  }
  const queue=[...shuffled(ids,random).map(id=>ask('find',id)),...shuffled(ids,random).map(id=>ask('name',id))]
  const total=queue.length
  let misses=0,right=0
  return {
    terms:ids,
    get current(){return queue[0] as Question|undefined},
    get done(){return !queue.length},
    get misses(){return misses},
    /** Share of the sitting behind, from 0 to 1. */
    get progress(){return right/total},
    answer(id:TermId){
      const q=queue.shift()
      if(!q)return false
      const ok=q.term===id
      if(ok)right++
      else{
        misses++
        queue.splice(Math.min(3,queue.length),0,ask(q.kind,q.term))
      }
      return ok
    }
  }
}

// What is kept on the device. One record per term with its last date, so
// that two devices can later be merged term by term under an account.
export type Mark={ok:number,ko:number,at:number}
export type Record1={v:1,terms:Partial<Record<TermId,Mark>>,lessons:Partial<Record<LessonId,{at:number,best:number}>>}
const key='ria-per'
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):Record1{
  const clean:Record1={v:1,terms:{},lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {terms:t,lessons:l}=saved as {terms?:unknown,lessons?:unknown}
  if(t&&typeof t==='object')for(const {id} of terms){
    const m=(t as Record<string,{ok?:unknown,ko?:unknown,at?:unknown}|undefined>)[id]
    const ok=count(m?.ok),ko=count(m?.ko),at=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&at!==undefined)clean.terms[id]={ok,ko,at}
  }
  if(l&&typeof l==='object')for(const {id} of lessons){
    const m=(l as Record<string,{at?:unknown,best?:unknown}|undefined>)[id]
    const at=count(m?.at),best=count(m?.best)
    if(at!==undefined&&best!==undefined)clean.lessons[id]={at,best}
  }
  return clean
}
/** Joins two records, as an account will: per term, the most practised wins. */
export function merge(a:Record1,b:Record1):Record1{
  const out:Record1={v:1,terms:{...a.terms},lessons:{...a.lessons}}
  for(const {id} of terms){
    const x=a.terms[id],y=b.terms[id]
    if(y&&(!x||y.ok+y.ko>x.ok+x.ko||y.ok+y.ko===x.ok+x.ko&&y.at>x.at))out.terms[id]=y
  }
  for(const {id} of lessons){
    const x=a.lessons[id],y=b.lessons[id]
    if(x&&y)out.lessons[id]={at:Math.max(x.at,y.at),best:Math.min(x.best,y.best)}
    else if(y)out.lessons[id]=y
  }
  return out
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:Record1
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{}}
  return {
    get record(){return record},
    passed:(id:LessonId)=>!!record.lessons[id],
    best:(id:LessonId)=>record.lessons[id]?.best,
    /** Terms answered right at least once, out of all of them. */
    known:()=>terms.filter(t=>(record.terms[t.id]?.ok??0)>0).length,
    note(id:TermId,ok:boolean){
      const m=record.terms[id]??{ok:0,ko:0,at:0}
      record.terms[id]={ok:m.ok+(ok?1:0),ko:m.ko+(ok?0:1),at:now()}
      save()
    },
    pass(id:LessonId,misses:number){
      record.lessons[id]={at:now(),best:Math.min(misses,record.lessons[id]?.best??misses)}
      save()
    }
  }
}
/** The first lesson not passed yet, or nothing once all are. */
export const nextLesson=(passed:(id:LessonId)=>boolean)=>lessons.find(l=>!passed(l.id))
