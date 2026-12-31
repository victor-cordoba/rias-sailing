// Steering by the stars: lessons to find north at night without a compass.
// The Plough and Cassiopeia lead to Polaris, Polaris gives every course, and
// a low star over the bow is held for a while before it drifts away.
// No Three and no document here. The sky comes in as a function, so that
// there is a single catalogue in the game and this can run under Node.

const deg=180/Math.PI
const wrap=(a:number)=>(a%360+360)%360
const signed=(a:number)=>wrap(a+180)-180
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))

/** A direction of the sky, in the frame of the game: x east, y up, z south. */
export type Vec={x:number,y:number,z:number}
export type SkyStar=Vec&{id:string,name:string,magnitude:number}
export type Sky={
  /** Where a star is at a moment, seen from the ría. */
  at:(id:string,utc:number)=>Vec,
  /** The stars bright enough to be told apart from a moving boat. */
  bright:(utc:number)=>SkyStar[]}
export const altitude=(v:Vec)=>Math.asin(clamp(v.y,-1,1))*deg
export const azimuth=(v:Vec)=>wrap(Math.atan2(v.x,-v.z)*deg)
export const toVec=(az:number,alt:number):Vec=>({x:Math.sin(az/deg)*Math.cos(alt/deg),y:Math.sin(alt/deg),z:-Math.cos(az/deg)*Math.cos(alt/deg)})
export const apart=(a:Vec,b:Vec)=>Math.acos(clamp(a.x*b.x+a.y*b.y+a.z*b.z,-1,1))*deg

export const plough=['merak','dubhe','megrez','phecda','alioth','mizar','alkaid'] as const
export const cassiopeia=['caph','schedar','navi','ruchbah','segin'] as const
export const figures={
  carro:{name:'El Carro',lines:[['dubhe','merak'],['merak','phecda'],['phecda','megrez'],['megrez','dubhe'],['megrez','alioth'],['alioth','mizar'],['mizar','alkaid']]},
  casiopea:{name:'Casiopea',lines:[['caph','schedar'],['schedar','navi'],['navi','ruchbah'],['ruchbah','segin']]}
} as const
export type FigureId=keyof typeof figures
/** A direction further along the great circle from `a` through `b`. */
export function beyond(a:Vec,b:Vec,times:number):Vec{
  const w=apart(a,b)/deg,k=1+times,s=Math.sin(w)
  const p=Math.sin((1-k)*w)/s,q=Math.sin(k*w)/s
  return {x:a.x*p+b.x*q,y:a.y*p+b.y*q,z:a.z*p+b.z*q}
}

export const winds=['norte','nordeste','este','sudeste','sur','sudoeste','oeste','noroeste'] as const
export const courseName=(heading:number)=>winds[Math.round(wrap(heading)/45)%8]
const sides=['por la proa','por la amura de estribor','por el través de estribor','por la aleta de estribor','por la popa','por la aleta de babor','por el través de babor','por la amura de babor'] as const
/** Where Polaris is seen from a boat on this course: north, less her bow. */
export const polarisSide=(heading:number)=>sides[Math.round(wrap(-heading)/45)%8]

type Base={id:string,utc:number,look:{az:number,alt:number}}
export type Tap=Base&{kind:'toca',ask:string,target:string,figure?:FigureId,
  /** Draws the way from the figure to Polaris before the answer. */
  guide?:boolean,why:string,
  /** Hours the sky runs before the question. */
  run?:number}
export type Pick=Base&{kind:'elige',ask:string,options:readonly string[],answer:string,why:string,
  /** The boat's course while the question is up. */
  heading?:number,run?:number}
export type Question=Tap|Pick
const moment=(text:string)=>Date.parse(text)
const north={az:0,alt:36}
const tap=(id:string,utc:string,look:Base['look'],rest:Omit<Tap,keyof Base|'kind'>):Tap=>({kind:'toca',id,utc:moment(utc),look,...rest})
const pick=(id:string,utc:string,look:Base['look'],rest:Omit<Pick,keyof Base|'kind'>):Pick=>({kind:'elige',id,utc:moment(utc),look,...rest})

const ploughWhy='De Merak a Dubhe y, en línea recta, cinco veces esa distancia: ahí está la Polar.'
const wWhy='La W se abre hacia la Polar. Está a unas dos veces el ancho de la W, hacia donde apunta Navi, la estrella del centro.'
const quiet='2026-12-31T21:00:00Z'
const reading=(heading:number):Pick=>pick('leo-'+courseName(heading),quiet,north,{heading,
  ask:'Aquí ves la Polar '+polarisSide(heading)+'. ¿Hacia dónde navegas?',
  options:choices(courseName(heading),winds,Math.round(heading/45)),answer:courseName(heading),
  why:'La Polar marca el norte. Si la tienes '+polarisSide(heading)+', tu proa mira al '+courseName(heading)+'.'})
const placing=(heading:number):Pick=>pick('pongo-'+courseName(heading),quiet,north,{
  ask:'Quieres navegar hacia el '+courseName(heading)+'. ¿Por dónde tienes que ver la Polar?',
  options:choices(polarisSide(heading),sides,Math.round(wrap(-heading)/45)),answer:polarisSide(heading),
  why:'Con la proa al '+courseName(heading)+', el norte queda '+polarisSide(heading)+'. Ahí tiene que estar la Polar.'})
/** The answer with its opposite and one neighbour quarter: never a trick of names. */
function choices(answer:string,all:readonly string[],i:number){
  const three=[answer,all[(i+4)%8],all[(i+2)%8]]
  // The order depends only on the question, so that a repeat reads the same.
  return [0,1,2].map(k=>three[(k+i*2+1)%3])
}

export type SkyLesson={id:string,title:string,about:string,brief:string,questions:readonly Question[]}
export const lessons=[
  {id:'carro',title:'La Polar desde el Carro',about:'Dos estrellas de la Osa Mayor señalan el norte.',
    brief:'El Carro son siete estrellas brillantes de la Osa Mayor: cuatro forman la caja y tres la lanza. Las dos de la caja más alejadas de la lanza son Merak y Dubhe. Ve de Merak a Dubhe y sigue recto cinco veces esa distancia: la estrella que encuentras, sola y no muy brillante, es la Polar.',
    questions:[
      tap('dubhe','2027-01-01T06:00:00Z',{az:4,alt:58},{ask:'Toca Dubhe: la esquina de la caja más cercana a la Polar, en el borde contrario a la lanza.',target:'dubhe',figure:'carro',guide:true,why:'Merak y Dubhe son los punteros. La línea sale de Merak, pasa por Dubhe y llega a la Polar.'}),
      tap('carro-alto','2027-01-01T06:00:00Z',{az:4,alt:58},{ask:'Sigue la línea de puntos y toca la Polar.',target:'polar',figure:'carro',guide:true,why:ploughWhy}),
      tap('carro-lado','2026-12-31T23:30:00Z',{az:24,alt:32},{ask:'A otra hora, el Carro ha girado. Toca la Polar.',target:'polar',figure:'carro',why:ploughWhy}),
      tap('carro-oeste','2026-06-20T22:30:00Z',{az:336,alt:50},{ask:'Ahora sin dibujo: busca el Carro y toca la Polar.',target:'polar',why:ploughWhy})]},
  {id:'casiopea',title:'La Polar desde Casiopea',about:'Para las noches con el Carro pegado al horizonte.',
    brief:'En otoño el Carro queda muy bajo al principio de la noche y puede taparlo la costa. Enfrente, al otro lado de la Polar, está Casiopea: cinco estrellas en forma de W. La W se abre hacia la Polar, que está a unas dos veces su ancho. No es tan exacto como el Carro, pero la otra estrella de ese brillo, Kochab, queda más allá de la Polar.',
    questions:[
      tap('navi','2026-11-10T20:00:00Z',{az:8,alt:48},{ask:'Toca Navi, la estrella del centro de la W.',target:'navi',figure:'casiopea',guide:true,why:'Navi es la punta central de la W y apunta más o menos hacia la Polar.'}),
      tap('casiopea-alta','2026-11-10T20:00:00Z',{az:8,alt:48},{ask:'Sigue la línea de puntos y toca la Polar.',target:'polar',figure:'casiopea',guide:true,why:wWhy}),
      tap('casiopea-este','2026-09-26T20:30:00Z',{az:22,alt:46},{ask:'Otra noche, la W está de lado. Toca la Polar.',target:'polar',figure:'casiopea',why:wWhy}),
      tap('casiopea-oeste',quiet,{az:340,alt:42},{ask:'Ahora sin dibujo: busca la W y toca la Polar.',target:'polar',why:wWhy})]},
  {id:'rumbos',title:'El norte y los demás rumbos',about:'Con la Polar a la vista sabes hacia dónde vas.',
    brief:'La Polar está casi justo encima del norte. Baja la vista desde ella hasta el horizonte: ese punto es el norte. De cara al norte tienes el este a la derecha, el oeste a la izquierda y el sur a la espalda. En el barco, lo que cuenta es por qué parte ves la Polar.',
    questions:[reading(0),reading(90),placing(270),reading(180),placing(45),reading(315)]},
  {id:'giro',title:'El cielo gira, la Polar no',about:'Por qué una estrella solo sirve de guía un rato.',
    brief:'La Tierra da una vuelta al día y por eso vemos girar el cielo entero, unos 15 grados cada hora. El eje apunta casi a la Polar: todas las estrellas giran a su alrededor y ella apenas se mueve. Mira cómo pasan las horas y contesta.',
    questions:[
      tap('quieta',quiet,{az:0,alt:42},{run:4,ask:'Han pasado cuatro horas. Toca la estrella que no se ha movido.',target:'polar',why:'Es la Polar. Está a menos de un grado del punto fijo del cielo, así que a simple vista no se mueve.'}),
      pick('quince','2026-03-20T22:00:00Z',{az:270,alt:24},{run:1,ask:'Has visto pasar una hora mirando al oeste. ¿Cuánto gira el cielo en una hora?',options:['Unos 5 grados','Unos 15 grados','Unos 45 grados'],answer:'Unos 15 grados',why:'Una vuelta entera son 360 grados en 24 horas: 15 grados cada hora. Un puño con el brazo estirado tapa unos 10.'}),
      pick('desvio','2026-03-20T22:00:00Z',{az:270,alt:24},{run:1,ask:'Ibas al oeste con una estrella por la proa y la has seguido una hora sin mirar nada más. ¿Hacia dónde te has desviado?',options:['Hacia el sur','Hacia el norte','Nada, sigo al oeste'],answer:'Hacia el norte',why:'Al ponerse, las estrellas del oeste bajan y se corren hacia la derecha, hacia el norte. Si las sigues, te llevan con ellas.'}),
      pick('cambio','2026-03-20T22:00:00Z',{az:270,alt:24},{ask:'Entonces, ¿cómo se gobierna toda la noche con estrellas?',options:['Cambiando de estrella cada poco','Con la más brillante hasta el alba','Con una que esté en lo más alto'],answer:'Cambiando de estrella cada poco',why:'Usas una estrella baja por la proa, compruebas el rumbo con la Polar y, cuando se ha corrido, eliges otra.'})]}
] as const satisfies readonly SkyLesson[]
export type QuestionLessonId=typeof lessons[number]['id']
export const steering={id:'gobernar',title:'Gobernar con una estrella',about:'Lleva tú el barco, sin compás.',
  brief:'Vas a llevar el barco sin compás. Primero pones el rumbo con la Polar. Luego eliges una estrella baja por la proa, que es más cómoda de seguir. Pasada una hora la estrella se habrá corrido: compruebas con la Polar, corriges y eliges otra.'} as const
export type LessonId=QuestionLessonId|typeof steering.id
export const lessonIds:readonly LessonId[]=[...lessons.map(l=>l.id),steering.id]
export const lessonOf=(id:QuestionLessonId):SkyLesson=>lessons.find(l=>l.id===id)!

/** The bright star nearest to where the player touched, if it is near enough. */
export function touched(sky:Sky,utc:number,at:Vec,reach=4){
  let best:SkyStar|undefined,least=reach
  for(const star of sky.bright(utc)){
    const d=apart(star,at)
    if(d<least){least=d;best=star}
  }
  return best
}
/** One sitting: each question once and in order; a miss comes back two later. */
export function sitting(lesson:SkyLesson){
  const queue=[...lesson.questions],total=queue.length
  let misses=0,right=0
  return {
    get current(){return queue[0] as Question|undefined},
    get done(){return !queue.length},
    get misses(){return misses},
    get progress(){return right/total},
    answer(given:string){
      const q=queue.shift()
      if(!q)return false
      const ok=given===(q.kind==='toca'?q.target:q.answer)
      if(ok)right++
      else{
        misses++
        queue.splice(Math.min(2,queue.length),0,q)
      }
      return ok
    }
  }
}

// Steering by a star, with the real physics of the game. The clock of the
// sky only runs while a star is being held, an hour a minute.
export type Leg={id:string,course:number,wind:number,utc:number,
  /** Heading at the start, away from the course that is asked for. */
  heading:number}
export const legs:readonly Leg[]=[
  {id:'oeste',course:270,wind:0,utc:moment('2026-03-20T22:00:00Z'),heading:235},
  {id:'sur',course:180,wind:270,utc:moment('2026-06-20T23:00:00Z'),heading:215}]
export const hourSeconds=60
const settled=4,onCourse=7,onStar=9
export type Stage='rumbo'|'estrella'|'sigue'|'comprueba'|'fin'
/** Why a star is no use to steer by, or nothing. */
export function unfit(star:Vec,heading:number){
  if(Math.abs(signed(azimuth(star)-heading))>15)return 'Queda lejos de la proa. Elige una que tengas justo delante.'
  const alt=altitude(star)
  if(alt<8)return 'Está muy baja: ahí el aire la apaga y se pierde en el horizonte. Elige una un poco más alta.'
  if(alt>42)return 'Está muy alta y cuesta llevarla en la proa. Elige una más baja.'
}
export function helm(leg:Leg,sky:Sky){
  let stage:Stage='rumbo',held=0,hours=0,since=0,star:string|undefined,utc=leg.utc
  const side=polarisSide(leg.course),name=courseName(leg.course)
  return {
    leg,
    get stage(){return stage},get star(){return star},get utc(){return utc},get hours(){return hours},
    /** Share of the present stage already done. */
    get share(){return stage==='sigue'?since:stage==='fin'?1:held/settled},
    /** What the player is asked to do, in one order. */
    text(){
      if(stage==='rumbo')return 'Pon rumbo '+name+': deja la Polar '+side+' y mantenla ahí.'
      if(stage==='estrella')return 'Vas al '+name+'. Mira por la proa y toca una estrella baja que tengas delante.'
      if(stage==='sigue')return 'Lleva la estrella marcada en la proa. Mientras la sigues, pasa el tiempo.'
      if(stage==='comprueba')return 'Ha pasado una hora y la estrella se ha corrido. Deja otra vez la Polar '+side+'.'
      return 'Has hecho dos horas al '+name+' sin compás.'
    },
    choose(id:string,heading:number){
      if(stage!=='estrella')return
      const why=unfit(sky.at(id,utc),heading)
      if(why)return why
      star=id
      stage='sigue'
    },
    /** Degrees from the bow to the star that is followed, to starboard positive. */
    off(heading:number){return star?signed(azimuth(sky.at(star,utc))-heading):0},
    update(heading:number,dt:number){
      if(stage==='rumbo'||stage==='comprueba'){
        held=Math.abs(signed(heading-leg.course))<=onCourse?held+dt:0
        if(held<settled)return
        held=0
        star=undefined
        stage=stage==='comprueba'&&hours>=2?'fin':'estrella'
      }else if(stage==='sigue'){
        if(Math.abs(this.off(heading))>onStar)return
        since+=dt/hourSeconds
        utc+=dt/hourSeconds*3600e3
        if(since>=1){since=0;hours++;stage='comprueba'}
        // It sets before the hour is over: another one takes its place.
        else if(altitude(sky.at(star!,utc))<3){star=undefined;stage='estrella'}
      }
    }
  }
}
export type Helm=ReturnType<typeof helm>
/** The tiller of the game after 1/60 s with a button held: 1 turns her to
    starboard, -1 to port, 0 lets it come back to the middle. */
export const tend=(tiller:number,way:number)=>tiller+clamp(-way*.5-tiller,-.03,.03)

// Kept on the device in the same shape as the PER records, so that a future
// account can merge them all alike.
export type Mark={ok:number,ko:number,at:number}
export type SkyRecord={v:1,items:Record<string,Mark>,lessons:Partial<Record<LessonId,{at:number,best:number}>>}
export const key='ria-estrellas'
export const itemIds=[...lessons.flatMap(l=>l.questions.map(q=>q.id)),...legs.map(l=>l.id)]
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):SkyRecord{
  const clean:SkyRecord={v:1,items:{},lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {items,lessons:done}=saved as {items?:unknown,lessons?:unknown}
  if(items&&typeof items==='object')for(const id of itemIds){
    const m=(items as Record<string,{ok?:unknown,ko?:unknown,at?:unknown}|undefined>)[id]
    const ok=count(m?.ok),ko=count(m?.ko),at=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&at!==undefined)clean.items[id]={ok,ko,at}
  }
  if(done&&typeof done==='object')for(const id of lessonIds){
    const m=(done as Record<string,{at?:unknown,best?:unknown}|undefined>)[id]
    const at=count(m?.at),best=count(m?.best)
    if(at!==undefined&&best!==undefined)clean.lessons[id]={at,best}
  }
  return clean
}
/** Joins two records: per question, the most practised wins. */
export function merge(a:SkyRecord,b:SkyRecord):SkyRecord{
  const out:SkyRecord={v:1,items:{...a.items},lessons:{...a.lessons}}
  for(const id of itemIds){
    const x=a.items[id],y=b.items[id]
    if(y&&(!x||y.ok+y.ko>x.ok+x.ko||y.ok+y.ko===x.ok+x.ko&&y.at>x.at))out.items[id]=y
  }
  for(const id of lessonIds){
    const x=a.lessons[id],y=b.lessons[id]
    if(x&&y)out.lessons[id]={at:Math.max(x.at,y.at),best:Math.min(x.best,y.best)}
    else if(y)out.lessons[id]=y
  }
  return out
}
export function progress(store:Store|undefined,now:()=>number=Date.now){
  let record:SkyRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{}}
  return {
    get record(){return record},
    passed:(id:LessonId)=>!!record.lessons[id],
    best:(id:LessonId)=>record.lessons[id]?.best,
    done:()=>lessonIds.filter(id=>record.lessons[id]).length,
    note(id:string,ok:boolean){
      const m=record.items[id]??{ok:0,ko:0,at:0}
      record.items[id]={ok:m.ok+(ok?1:0),ko:m.ko+(ok?0:1),at:now()}
      save()
    },
    pass(id:LessonId,misses:number){
      record.lessons[id]={at:now(),best:Math.min(misses,record.lessons[id]?.best??misses)}
      save()
    }
  }
}
type Store={getItem(key:string):string|null,setItem(key:string,value:string):void}
