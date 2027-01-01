// Sailing at night: lighthouses told apart by their rhythm, buoys by the
// colour and rhythm of their light, and ships by the lights they show.
// Sources, read on 31 December 2026: the collision regulations (RIPA) in the
// consolidated text of the BOE, BOE-A-1977-15605, rules 12, 13, 14, 18, 21,
// 23, 25, 26, 27 and 30, and annex I, sections 2, 3 and 9, for the lanterns; Real Decreto 1835/1983, which adopts the IALA
// system for the Spanish coast; and IALA Recommendation R1001, edition 2.0,
// tables 1, 3, 5 and 6, region A. The Lighthouse Directory, for the
// range of Cabo Home and Punta Subrido. The wording of every explanation is ours.
// No Three and no document here: lights, sectors, questions and marks.
import {riaBeacons as beacons} from './beacons.ts'

export type Tone='white'|'red'|'green'|'yellow'
export type Rhythm=readonly (readonly [on:number,off:number])[]
const rad=Math.PI/180
const signed=(a:number)=>((a+180)%360+360)%360-180
export const periodOf=(r:Rhythm)=>r.reduce((sum,[on,off])=>sum+on+off,0)

const group=(count:number,period:number,on=.6,off=1.2):Rhythm=>
  Array.from({length:count},(_,i)=>[on,i<count-1?off:period-count*on-(count-1)*off] as const)
/** Quick lights, sixty flashes a minute, with a long flash after them if asked. */
const quick=(count:number,period:number,long=false):Rhythm=>{
  const row=Array.from({length:count},()=>[.35,.65] as [number,number])
  if(long)row.push([2,period-count-2])
  else row[count-1][1]+=period-count
  return row
}

// ---- Lighthouses -----------------------------------------------------------
/** The character of a light in plain words and as the charts write it. */
export function character(rhythm:Rhythm):{words:string,short:string}{
  const n=rhythm.length,period=periodOf(rhythm)
  if(n===1&&!rhythm[0][1])return {words:'luz fija',short:'F'}
  const dark=rhythm.some(([on,off])=>on>off)
  // Between eclipses it is the light that spaces them; between flashes, the dark.
  const gaps=dark?rhythm.slice(1).map(r=>r[0]):rhythm.slice(0,-1).map(r=>r[1])
  const split=n===3&&Math.abs(gaps[0]-gaps[1])>.3
  const count=split?'2+1':String(n),every=String(period.toFixed(1)).replace('.0','').replace('.',',')
  const name=dark?(n===1?'ocultación':'ocultaciones'):n===1?'destello':'destellos'
  return {words:count+' '+name+' cada '+every+'\u00a0s',short:(dark?'Oc':'Fl')+(n>1?'('+count+')':'')+'\u00a0'+every+'s'}
}
export const toneNames:Record<Tone,string>={white:'blanca',red:'roja',green:'verde',yellow:'amarilla'}
const beaconOf=(name:string)=>beacons.find(b=>b.name===name)!

// ---- Buoys -----------------------------------------------------------------
export type MarkKind='babor'|'estribor'|'canal-estribor'|'canal-babor'|'norte'|'este'|'sur'|'oeste'|'peligro'|'aguas'|'especial'
export type MarkType={name:string,tone:Tone,rhythm:Rhythm,light:string,
  /** What the light says, and what to do about it. */
  means:string,does:string}
export const markTypes:Record<MarkKind,MarkType>={
  babor:{name:'Lateral de babor',tone:'red',rhythm:group(1,5),light:'roja, 1 destello cada 5 s',
    means:'Marca el lado de babor del canal según se entra desde la mar.',does:'Entrando, déjala por tu babor. Saliendo, por tu estribor.'},
  estribor:{name:'Lateral de estribor',tone:'green',rhythm:group(1,5),light:'verde, 1 destello cada 5 s',
    means:'Marca el lado de estribor del canal según se entra desde la mar.',does:'Entrando, déjala por tu estribor. Saliendo, por tu babor.'},
  'canal-estribor':{name:'Canal principal a estribor',tone:'red',rhythm:[[.6,1.2],[.6,3],[.6,4]],light:'roja, 2+1 destellos',
    means:'El canal se divide y el principal sigue a estribor.',does:'Para seguir por el principal, déjala por babor, como una roja.'},
  'canal-babor':{name:'Canal principal a babor',tone:'green',rhythm:[[.6,1.2],[.6,3],[.6,4]],light:'verde, 2+1 destellos',
    means:'El canal se divide y el principal sigue a babor.',does:'Para seguir por el principal, déjala por estribor, como una verde.'},
  norte:{name:'Cardinal norte',tone:'white',rhythm:[[.35,.65]],light:'blanca, centelleo continuo',
    means:'El agua buena está al norte de la marca. En el reloj, las doce: no para.',does:'Pasa por su norte.'},
  este:{name:'Cardinal este',tone:'white',rhythm:quick(3,10),light:'blanca, 3 centelleos cada 10 s',
    means:'El agua buena está al este de la marca. En el reloj, las tres.',does:'Pasa por su este.'},
  sur:{name:'Cardinal sur',tone:'white',rhythm:quick(6,15,true),light:'blanca, 6 centelleos y 1 destello largo cada 15 s',
    means:'El agua buena está al sur de la marca. En el reloj, las seis, y el largo lo confirma.',does:'Pasa por su sur.'},
  oeste:{name:'Cardinal oeste',tone:'white',rhythm:quick(9,15),light:'blanca, 9 centelleos cada 15 s',
    means:'El agua buena está al oeste de la marca. En el reloj, las nueve.',does:'Pasa por su oeste.'},
  peligro:{name:'Peligro aislado',tone:'white',rhythm:group(2,6),light:'blanca, grupos de 2 destellos',
    means:'Está puesta sobre un peligro pequeño, con agua navegable alrededor.',does:'Pasa por cualquier lado, sin acercarte.'},
  aguas:{name:'Aguas navegables',tone:'white',rhythm:[[2.2,7.8]],light:'blanca, 1 destello largo cada 10 s',
    means:'Hay agua navegable todo alrededor. Suele anunciar la entrada de un canal.',does:'Pasa por cualquier lado.'},
  especial:{name:'Marca especial',tone:'yellow',rhythm:group(1,4),light:'amarilla',
    means:'Señala una zona especial, como un cultivo, un cable o una boya de datos.',does:'Mira en la carta qué señala.'}
}

// ---- Ships -----------------------------------------------------------------
export type ShipKind='vela'|'motor'|'buque'|'arrastre'|'pesca'|'singobierno'|'fondeado'
/** One lantern aboard: metres to starboard, up and aft, and the arc it lights,
    in degrees off the bow, positive to starboard. */
export type Lantern={x:number,y:number,z:number,tone:Tone,from:number,to:number}
const all={from:-180,to:180}
// Dead ahead both side lights show: each reaches a little across the bow.
const sides=(x:number,y:number,z:number):Lantern[]=>[
  {x,y,z,tone:'green',from:-2,to:112.5},{x:-x,y,z,tone:'red',from:-112.5,to:2}]
const stern=(y:number,z:number):Lantern=>({x:0,y,z,tone:'white',from:112.5,to:247.5})
const top=(y:number,z:number):Lantern=>({x:0,y,z,tone:'white',from:-112.5,to:112.5})
const round=(tone:Tone,y:number,z:number):Lantern=>({x:0,y,z,tone,...all})
export const ships:Record<ShipKind,{name:string,rule:string,shows:string,lamps:readonly Lantern[],length:number}>={
  vela:{name:'Velero a vela',rule:'regla 25',length:8,
    shows:'Solo costados y alcance: ninguna luz blanca hacia proa. Puede añadir roja sobre verde en el palo.',lamps:[...sides(.35,1.5,-3.4),stern(1.4,3.9)]},
  motor:{name:'Barco a motor de menos de 50 m',rule:'regla 23 a)',length:9.5,
    shows:'Una luz de tope blanca, más alta que las de costado, y la de alcance.',lamps:[top(3.4,.4),...sides(1.3,1.9,-1),stern(1.7,4.6)]},
  buque:{name:'Buque de 50 m o más',rule:'regla 23 a)',length:120,
    shows:'Dos luces de tope blancas, la de popa más alta. Son obligatorias desde 50 m.',lamps:[top(17,-50),top(27,38),...sides(11.5,12,36),stern(9,59)]},
  arrastre:{name:'Arrastrero pescando',rule:'regla 26 b)',length:15,
    shows:'Verde sobre blanca, todo horizonte. Con arrancada, también costados y alcance.',lamps:[round('green',7.4,-.8),round('white',5.9,-.8),...sides(1.9,2.8,-2),stern(2.6,7)]},
  pesca:{name:'Pesquero con otras artes',rule:'regla 26 c)',length:15,
    shows:'Roja sobre blanca, todo horizonte. Con arrancada, también costados y alcance.',lamps:[round('red',7.4,-.8),round('white',5.9,-.8),...sides(1.9,2.8,-2),stern(2.6,7)]},
  singobierno:{name:'Buque sin gobierno',rule:'regla 27 a)',length:15,
    shows:'Dos rojas en vertical, todo horizonte. Con arrancada, también costados y alcance.',lamps:[round('red',7.4,-.8),round('red',5.1,-.8)]},
  fondeado:{name:'Barco fondeado',rule:'regla 30',length:15,
    shows:'Una blanca todo horizonte si mide menos de 50 m. Sin costados ni alcance.',lamps:[round('white',6.5,-.8)]}
}
/** Lanterns seen by an eye that lies `relative` degrees off the ship's bow. */
export function lit(kind:ShipKind,relative:number){
  const r=signed(relative)
  return ships[kind].lamps.filter(l=>[r,r+360].some(a=>a>=l.from&&a<=l.to))
}
/** Where a ship goes for whoever looks at her `relative` degrees off her bow. */
export type Going='viene'|'izquierda'|'derecha'|'aleja'
export function going(relative:number):Going{
  const r=signed(relative)
  return Math.abs(r)<=2?'viene':Math.abs(r)>112.5?'aleja':r>0?'derecha':'izquierda'
}

// ---- Questions -------------------------------------------------------------
type Common={id:string,ask:string,options:readonly string[],right:string,why:readonly string[],cite?:string}
export type Question=Common&(
  {scene:'faro',beacon:string,x:number,z:number}|
  {scene:'boya',mark:MarkKind,look:number}|
  {scene:'barco',ship:ShipKind,
    /** Bearing of the eye off the ship's bow, positive to starboard. */
    relative:number,look:number})
export type NightLesson={id:string,title:string,about:string,brief:string,note:string,cases:readonly Question[]}

const lamp=(name:string)=>{
  const b=beaconOf(name),c=character(b.rhythm as Rhythm)
  return name+' · '+(b.colour==='white'?'':toneNames[b.colour]+', ')+c.words
}
function lighthouse(name:string,x:number,z:number,others:readonly string[],tip:string):Question{
  const b=beaconOf(name),c=character(b.rhythm as Rhythm)
  return {id:'faro-'+name.toLowerCase().normalize('NFD').replace(/[^a-z]+/g,'-'),scene:'faro',beacon:name,x,z,
    ask:'¿Qué faro es? Cuenta y mide.',options:[name,...others].map(lamp),right:lamp(name),
    why:['Luz '+toneNames[b.colour]+', '+c.words+'. En la carta: '+c.short.replace('\u00a0',{white:' ',red:' R ',green:' G '}[b.colour])+'.',tip]}
}
function buoy(mark:MarkKind,look:number,others:readonly MarkKind[]):Question{
  const m=markTypes[mark]
  return {id:'boya-'+mark,scene:'boya',mark,look,ask:'¿Qué boya es?',options:[mark,...others].map(k=>markTypes[k].name),right:m.name,
    why:['Luz '+m.light+'.',m.means,m.does],cite:'IALA, región A'}
}
function kind(ship:ShipKind,relative:number,look:number,others:readonly ShipKind[]):Question{
  return {id:'tipo-'+ship,scene:'barco',ship,relative,look,ask:'¿Qué barco es?',options:[ship,...others].map(k=>ships[k].name),
    right:ships[ship].name,why:[ships[ship].shows],cite:'RIPA, '+ships[ship].rule}
}
export const ways:Record<Going,string>={viene:'Viene hacia ti',izquierda:'Va hacia tu izquierda',derecha:'Va hacia tu derecha',aleja:'Se aleja'}
function heading(id:string,ship:ShipKind,relative:number,look:number,why:string):Question{
  return {id:'rumbo-'+id,scene:'barco',ship,relative,look,ask:'¿Hacia dónde va?',options:Object.values(ways),right:ways[going(relative)],
    why:[why],cite:'RIPA, regla 21'}
}
const give='Me aparto',hold='Sigo a rumbo'
function duty(id:string,ship:ShipKind,relative:number,look:number,ask:string,right:string,why:readonly string[],cite:string):Question{
  return {id:'cruce-'+id,scene:'barco',ship,relative,look,ask,options:[give,hold],right,why,cite}
}

export const lessons=[
  {id:'faros',title:'Faros por su ritmo',about:'Cuenta los destellos y mide cuánto tarda en repetirse.',
    brief:'Cada faro repite su propio ritmo. Cuenta los destellos y mide los segundos hasta que el grupo vuelve a empezar. Si pasa más tiempo encendido que apagado, son ocultaciones.',
    note:'Toca el cronómetro al empezar un grupo y mira cuánto marca cuando empieza el siguiente.',
    cases:[
      // Home and Subrido lead in by the north mouth, some 129°: the rear light
      // is screened from every side but the north-west, so the eye is there.
      lighthouse('Cabo Home',-13000,-2600,['Punta Subrido','Monte Faro'],'Un solo destello y vuelve enseguida: el ritmo más vivo de la boca de la ría.'),
      lighthouse('Punta Subrido',-13000,-2600,['Cabo Home','A Guía'],'Más tiempo encendida que apagada: es una ocultación. Alineada con Cabo Home, marca la entrada por la boca norte.'),
      lighthouse('Cabo Vicos',-11500,4900,['Illa Boeiro','Cangas'],'Las tres son rojas: solo las separa el ritmo.'),
      lighthouse('Monte Faro',-11200,2700,['Cabo Home','Punta Canabal'],'Es el faro grande de las Cíes, a 185 m sobre la mar.'),
      lighthouse('A Guía',-1500,-1800,['Punta Subrido','Cabo Silleiro'],'Dos apagones juntos, luego otro suelto. Queda en la orilla de Vigo, antes de Rande.')]},
  {id:'canal',title:'Boyas de canal',about:'Rojas y verdes: por qué banda se dejan.',
    brief:'España está en la región A. Entrando desde la mar, las rojas quedan a babor y las verdes a estribor. Si el ritmo es 2+1, el canal se divide.',
    note:'El sentido es el de entrada: al salir, todo queda al revés.',
    cases:[buoy('babor',80,['estribor','canal-estribor']),buoy('estribor',80,['babor','canal-babor']),
      buoy('canal-estribor',80,['babor','canal-babor']),buoy('canal-babor',80,['estribor','canal-estribor']),
      {id:'paso-roja',scene:'boya',mark:'babor',look:80,ask:'Entras a puerto. ¿Por dónde la dejas?',options:['Por babor','Por estribor'],right:'Por babor',
        why:['Entrando desde la mar en la región A, roja a babor y verde a estribor.'],cite:'IALA, región A'},
      {id:'paso-verde',scene:'boya',mark:'estribor',look:70,ask:'Sales a la mar. ¿Por dónde la dejas?',options:['Por babor','Por estribor'],right:'Por babor',
        why:['Al salir se invierten: la verde, que entrando va a estribor, queda a babor.'],cite:'IALA, región A'}]},
  {id:'cardinales',title:'Cardinales y peligros',about:'Luces blancas que se leen como un reloj.',
    brief:'Las cardinales dicen a qué lado está el agua buena. Centellean como un reloj: tres al este, seis al sur, nueve al oeste y sin parar al norte. La sur añade un destello largo.',
    note:'También son blancas el peligro aislado, de dos en dos, y la de aguas navegables, con un destello largo.',
    cases:[buoy('norte',70,['este','oeste']),buoy('este',70,['sur','peligro']),buoy('sur',70,['oeste','este']),buoy('oeste',70,['sur','norte']),
      buoy('peligro',70,['aguas','este']),buoy('aguas',70,['peligro','norte']),buoy('especial',70,['aguas','babor'])]},
  {id:'barcos',title:'¿Qué barco es?',about:'Vela, motor, pesca, sin gobierno o fondeado.',
    brief:'Primero busca blancas en alto: son luces de tope y dicen motor. Un velero a vela no las lleva. Verde o roja sobre blanca, o dos rojas, avisan de un barco con poca maniobra.',
    note:'Verde sobre blanca, arrastre. Roja sobre blanca, otras artes de pesca. Dos rojas, sin gobierno.',
    cases:[kind('vela',50,75,['motor','fondeado']),kind('motor',-48,75,['vela','buque']),kind('buque',-55,75,['motor','pesca']),
      kind('arrastre',60,75,['pesca','motor']),kind('pesca',-60,75,['arrastre','singobierno']),
      kind('singobierno',70,75,['pesca','buque']),kind('fondeado',40,75,['vela','motor'])]},
  {id:'rumbo',title:'¿Hacia dónde va?',about:'Roja, verde o blanca: qué costado te enseña.',
    brief:'Cada barco lleva roja a babor, verde a estribor y blanca a popa. Si ves su roja, te enseña el babor y va hacia tu izquierda. Si ves la verde, hacia tu derecha.',
    note:'Ver las dos a la vez es verlo de proa. Una blanca sola y baja suele ser un barco de popa.',
    cases:[heading('roja','motor',-60,75,'Ves su luz roja, la de babor: su proa mira a tu izquierda.'),
      heading('verde','motor',60,75,'Ves su luz verde, la de estribor: su proa mira a tu derecha.'),
      heading('proa','motor',0,75,'Ves la roja y la verde a la vez, con la de tope encima: viene de proa.'),
      heading('popa','motor',175,75,'Solo ves la luz de alcance, blanca y en popa: te da la popa.'),
      heading('vela','vela',-70,75,'Solo una roja: un velero que te enseña el babor.'),
      heading('buque','buque',62,75,'La luz de tope más baja es la de proa y marca hacia dónde va. La verde lo confirma.')]},
  {id:'cruces',title:'¿Quién se aparta?',about:'Lee las luces y decide con rumbo de colisión.',
    brief:'Vas a vela y la luz del otro no cambia de demora: hay riesgo de abordaje. El de motor se aparta del velero. El velero se aparta de quien pesca, del que no gobierna y de aquel al que alcanza.',
    note:'En un canal angosto, un velero no debe estorbar al buque que solo puede navegar por él (regla 9). Aquí estás en aguas abiertas.',
    cases:[
      duty('motor','motor',-50,75,'Vas a vela. ¿Qué haces?',hold,['Tope blanca y costado: va a motor.','Se aparta él. Tú mantienes rumbo y velocidad, sin dejar de vigilarlo.'],'RIPA, regla 18 a) iv)'),
      duty('arrastre','arrastre',55,75,'Vas a vela. ¿Qué haces?',give,['Verde sobre blanca: está arrastrando.','Un velero se aparta de quien pesca. Pasa lejos de su popa, donde lleva el aparejo.'],'RIPA, regla 18 b) iii)'),
      duty('singobierno','singobierno',80,75,'Vas a vela. ¿Qué haces?',give,['Dos rojas en vertical: no puede maniobrar.','Te apartas tú.'],'RIPA, regla 18 b) i)'),
      duty('alcance','motor',172,75,'Vas a vela y le ganas. ¿Qué haces?',give,['Solo ves su luz de alcance: lo estás alcanzando.','Quien alcanza se aparta, aunque vaya a vela y el otro a motor.'],'RIPA, regla 13'),
      duty('amura','vela',50,75,'Recibes el viento por babor y él está a barlovento. ¿Qué haces?',give,['Es un velero, pero sus luces no dicen por qué banda recibe el viento.','Con el viento por babor y esa duda, te apartas tú.'],'RIPA, regla 12 a) iii)'),
      duty('pesca','pesca',-65,75,'Vas a vela. ¿Qué haces?',give,['Roja sobre blanca: pesca con redes o líneas.','Un velero se aparta de quien pesca.'],'RIPA, regla 18 b) iii)')]}
] as const satisfies readonly NightLesson[]
export type NightId=typeof lessons[number]['id']|'travesia'
export const lessonOf=(id:NightId):NightLesson|undefined=>lessons.find(l=>l.id===id)
export const caseIds:readonly string[]=lessons.flatMap(l=>l.cases.map(c=>c.id))
const allIds:readonly NightId[]=[...lessons.map(l=>l.id),'travesia']

/** Each question once, shuffled. A miss comes back two questions later. */
export function sitting(lesson:NightLesson,random:()=>number=Math.random){
  const mix=<A>(list:readonly A[])=>{
    const out=[...list]
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]]
    }
    return out
  }
  const queue:Question[]=mix(lesson.cases),total=queue.length
  let misses=0,right=0
  return {
    get current(){return queue[0] as Question|undefined},
    get misses(){return misses},
    get progress(){return right/total},
    /** Two or four fixed answers keep their order; names are shuffled. */
    choices(q:Question){return q.options.length===3?mix(q.options):[...q.options]},
    answer(text:string){
      const q=queue.shift()
      if(!q)return false
      const ok=q.right===text
      if(ok)right++
      else{misses++;queue.splice(Math.min(2,queue.length),0,q)}
      return ok
    }
  }
}

// ---- What is kept, on the device, like the PER crossings -------------------
type Tally={ok:number,ko:number,at:number}
export type NightRecord={v:1,cases:Record<string,Tally>,lessons:Partial<Record<NightId,{at:number,best:number}>>}
export const key='ria-noche'
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):NightRecord{
  const clean:NightRecord={v:1,cases:{},lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {cases:c,lessons:l}=saved as {cases?:unknown,lessons?:unknown}
  if(c&&typeof c==='object')for(const id of caseIds){
    const m=(c as Record<string,Partial<Record<keyof Tally,unknown>>|undefined>)[id]
    const ok=count(m?.ok),ko=count(m?.ko),at=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&at!==undefined)clean.cases[id]={ok,ko,at}
  }
  if(l&&typeof l==='object')for(const id of allIds){
    const m=(l as Record<string,{at?:unknown,best?:unknown}|undefined>)[id]
    const at=count(m?.at),best=count(m?.best)
    if(at!==undefined&&best!==undefined)clean.lessons[id]={at,best}
  }
  return clean
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:NightRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{}}
  return {
    get record(){return record},
    passed:(id:NightId)=>!!record.lessons[id],
    best:(id:NightId)=>record.lessons[id]?.best,
    known:()=>caseIds.filter(id=>(record.cases[id]?.ok??0)>0).length,
    note(id:string,ok:boolean){
      const m=record.cases[id]??{ok:0,ko:0,at:0}
      record.cases[id]={ok:m.ok+(ok?1:0),ko:m.ko+(ok?0:1),at:now()}
      save()
    },
    pass(id:NightId,misses:number){
      record.lessons[id]={at:now(),best:Math.min(misses,record.lessons[id]?.best??misses)}
      save()
    }
  }
}
