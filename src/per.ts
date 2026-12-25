// Training for the Spanish PER licence. This first part is the vocabulary
// of the boat, pointed at on the hulls of the game. The terms come from
// «Unidad teórica 1, Nomenclatura náutica» of the PER syllabus in annex II
// of Real Decreto 875/2014 (consolidated text of 30 December 2025). The
// definitions are ours, written for play: they are no official text.
import {fleet,type BoatId} from './fleet.ts'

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
  term('pasamanos','Un pasamanos','Barra fija para agarrarse al moverse por el barco. Esta es la de la mesa de la bañera.')
] as const satisfies readonly Term[]
export type TermId=typeof terms[number]['id']
export const termOf=(id:TermId):Term=>terms.find(t=>t.id===id)!

export type Lesson={id:string,title:string,about:string,terms:readonly TermId[],
  /** The lesson is taught on this hull. Without it, on the one being sailed. */
  boat?:BoatId,
  /** Places to look from. A question takes one that shows its answer. */
  views:readonly View[]}
export const lessons=[
  {id:'bandas',title:'Proa, popa, babor y estribor',about:'Las cuatro palabras de las que sale todo lo demás.',
    terms:['proa','popa','babor','estribor'],views:[[0,22],[58,18],[-58,18],[180,22],[128,18],[-128,18]]},
  {id:'costados',title:'Amuras, través y aletas',about:'Las seis zonas del costado, por babor y por estribor.',
    terms:['amura-babor','amura-estribor','traves-babor','traves-estribor','aleta-babor','aleta-estribor'],
    views:[[0,40],[35,36],[-35,36],[180,40],[145,36],[-145,36]]},
  {id:'casco',title:'El casco por fuera',about:'Siete partes del casco, señaladas en el Oceanis 34.1.',boat:'oceanis',
    terms:['roda','cubierta','lumbrera','portillo','obra-muerta','obra-viva','borda'],views:[[-66,10],[-112,10]]},
  {id:'cubierta',title:'Cubierta y bañera',about:'Seis partes de la cubierta, señaladas en el Oceanis 34.1.',boat:'oceanis',
    terms:['banera','escotilla','rueda','candelero','guardamancebos','pasamanos'],views:[[-35,32],[-16,38]]}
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
// A view shows a point well when the camera is on its side of the boat.
/** The places to look from. Those of a lesson on one side follow the wind. */
export const viewsOf=(lesson:Lesson,windward:1|-1=1):readonly View[]=>lesson.boat?lesson.views.map(([a,e])=>[a*windward,e] as const):lesson.views
function viewFor(lesson:Lesson,boat:BoatId,id:TermId,random:()=>number,windward:1|-1):View{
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
  const ids=lesson.terms.filter(id=>anchor(boat,id))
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
