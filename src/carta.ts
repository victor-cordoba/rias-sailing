// PER training, chart work: reading the chart, coordinates, distances on the
// latitude scale, courses and a fix by two bearings. «Unidad teórica 11,
// Carta de navegación», points 11.1 to 11.7 of annex II of Real Decreto
// 875/2014: compass error, dead reckoning, leading lines and tides included.
// Light abbreviations are the international ones of the IHO (S-4).
// No Three and no document here: only angles, cases and what is kept.
import {riaBeacons as beacons,type Beacon} from './beacons.ts'
import {compassHeading,deviation,rowOf,roseText,signedText,toCompass,toTrue,totalOn,variation,variationText,wholeVariation} from './magnetic.ts'
import {riaLandmarks as landmarks} from './landmarks.ts'
import {rad,signed,wrap} from './sim.ts'

export type Point={x:number,z:number}
export const mile=1852
// Same local grid as terrain.ts: metres from 42.244 N, 8.728 W.
const perDegree=111195,perLon=perDegree*Math.cos(42.244*rad)
/** Metres in a minute of latitude and of longitude on this chart. */
export const minute={lat:perDegree/60,lon:perLon/60}
/** Minutes north, and minutes west, of a point. */
export const minutesOf=(p:Point)=>({lat:(42.244-p.z/perDegree)*60,lon:(8.728-p.x/perLon)*60})
/** From degrees and minutes, north and west. */
export const at=(latDeg:number,latMin:number,lonDeg:number,lonMin:number):Point=>
  ({x:(8.728-lonDeg-lonMin/60)*perLon,z:(42.244-latDeg-latMin/60)*perDegree})
const angle=(minutes:number,wide:number)=>{
  const tenths=Math.round(minutes*10),degrees=Math.floor(tenths/600),rest=tenths-degrees*600
  return String(degrees).padStart(wide,'0')+'° '+(rest/10).toFixed(1).padStart(4,'0').replace('.',',')+"'"
}
export const latText=(p:Point)=>angle(minutesOf(p).lat,2)+' N'
export const lonText=(p:Point)=>angle(minutesOf(p).lon,3)+' W'
export const coordText=(p:Point)=>latText(p)+' · '+lonText(p)

export const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z)
/** True course, or bearing, from one point to another. */
export const courseTo=(a:Point,b:Point)=>wrap(Math.atan2(b.x-a.x,a.z-b.z)/rad)
export const along=(a:Point,course:number,metres:number):Point=>
  ({x:a.x+Math.sin(course*rad)*metres,z:a.z-Math.cos(course*rad)*metres})
export const milesText=(metres:number)=>(metres/mile).toFixed(1).replace('.',',')+' M'
export const courseText=(course:number)=>String(wrap(Math.round(course))).padStart(3,'0')+'°'
/** Degrees between two courses, never more than 180. */
export const apart=(a:number,b:number)=>Math.abs(signed(a-b))
/** Angle at which two bearing lines cross, from 0 to 90. */
export const cut=(a:number,b:number)=>{const d=apart(a,b);return d>90?180-d:d}
/** Where the lines of two bearings, taken to two marks, cross. */
export function fix(a:Point,bearingA:number,b:Point,bearingB:number):Point|undefined{
  const ux=Math.sin(bearingA*rad),uz=-Math.cos(bearingA*rad),vx=Math.sin(bearingB*rad),vz=-Math.cos(bearingB*rad)
  const det=ux*vz-uz*vx
  if(Math.abs(det)<.02)return
  const k=((b.x-a.x)*vz-(b.z-a.z)*vx)/det
  return {x:a.x+ux*k,z:a.z+uz*k}
}

/** 10:05, from hours of the day. */
export const clock=(hours:number)=>{const m=Math.round(hours*60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')}
/** 2,6 m, as a tide table or a chart gives it. */
export const metresText=(m:number)=>(m<0?'−':'')+Math.abs(m).toFixed(1).replace('.',',')+' m'
// Made-up days, in the order of a tide table. Times and heights are those of a
// spring and a neap on this coast, but of no real date: the yearbook of the
// Navy is not copied here. Heights add to the soundings of the chart.
export const tideDays={
  springs:{name:'Día de mareas vivas',tides:[{at:3.2,height:3.6,high:true},{at:9+20/60,height:.5,high:false},{at:15.55,height:3.5,high:true},{at:21+40/60,height:.7,high:false}]},
  neaps:{name:'Día de mareas muertas',tides:[{at:3+10/60,height:1.5,high:false},{at:9+25/60,height:2.6,high:true},{at:15+35/60,height:1.6,high:false},{at:21+50/60,height:2.4,high:true}]}
} as const
/** Water over a place. `chart` is negative where the chart underlines it. */
export const waterOver=(chart:number,tide:number)=>chart+tide

/** The character of a light, as a chart prints it: Fl(2) 8s 185m 16M. */
export function character(b:Beacon){
  const period=String(Math.round(b.rhythm.reduce((s,[on,off])=>s+on+off,0)*10)/10).replace('.',',')
  const colour=b.sectors?' '+b.sectors:b.colour==='red'?' R':b.colour==='green'?' G':''
  const height=(b.focal?' '+b.focal+'m':'')+(b.range?' '+b.range+'M':'')
  const lit=b.rhythm.reduce((s,[on])=>s+on,0),dark=b.rhythm.reduce((s,[,off])=>s+off,0)
  if(b.quick)return 'Q'+colour+height
  if(!dark)return 'F'+colour+height
  const eclipses=lit>dark,n=b.rhythm.length
  // The pauses inside a group are alike. If not, the group is a composite one.
  const pauses=b.rhythm.map(([on,off])=>eclipses?on:off).sort((p,q)=>p-q).slice(0,-1)
  const mixed=n===3&&pauses[1]-pauses[0]>.5
  return (eclipses?'Oc':'Fl')+(mixed?'(2+1)':n>1?'('+n+')':'')+colour+' '+period+'s'+height
}
export type Light=Point&{name:string,colour:Beacon['colour'],text:string,code:string}
const chartName:Record<string,string>={'Monte Faro':'Faro de Cíes',Cangas:'Morro de Cangas'}
export const lights:Light[]=beacons.filter(b=>b.code).map(b=>({x:b.x,z:b.z,name:chartName[b.name]??b.name,colour:b.colour,text:character(b),code:b.code!}))
const mark=(name:string)=>landmarks.find(l=>l.name===name)!
/** Towers and summits that are easy to tell from the water. */
export const sights=[
  {...mark('Torre de Toralla'),kind:'tower'},{...mark('Monteferro'),kind:'peak'},{...mark('Puente de Rande'),kind:'bridge'},
  {...mark('Monteagudo'),kind:'peak'},{...mark('San Martiño'),kind:'peak'}
] as const
export function place(name:string):Point{
  const p=lights.find(l=>l.name===name)??sights.find(l=>l.name===name)
  if(!p)throw new Error('Sin sitio en la carta: '+name)
  return {x:p.x,z:p.z}
}

/** A line of position. `lined` is the other mark of a leading line, either
 * in front of the first or, `between`, on the other side of the boat. */
export type Sight={name:string,bearing:number,compass?:number,lined?:string,between?:true}
type Base={id:string,ask:string,why:string}
export type Case=Base&(
  {kind:'tap',light:string,view:readonly Point[]}|
  /** The first option is the right one. The screen shuffles them. */
  {kind:'choice',options:readonly string[],view:readonly Point[],spot?:Point,
    /** Compass work: shows the deviation card, with the row in use, or the rose. */
    card?:number|'rose',norths?:number,
    /** A leading line drawn through two marks, or a course from A to B. */
    line?:readonly [Point,Point],course?:readonly [Point,Point],
    /** The two lights of a leading line as seen from the cockpit. */
    lights?:true,
    /** Which tide of which day, and what the chart prints there. */
    tide?:{day:keyof typeof tideDays,row:number,chart:number},
    /** Figure of the chart at the spot, when there is no tide to add. */
    figure?:number}|
  /** Dead reckoning: the sailor lays course and distance off from A. */
  {kind:'reckon',a:Point,course:number,knots:number,leave:number,arrive:number,target:Point,card?:number}|
  {kind:'place',target:Point}|
  {kind:'read',target:Point,options:readonly string[]}|
  {kind:'distance',from:string,to:string,options:readonly string[]}|
  {kind:'measure',a:Point,b:Point,options:readonly string[]}|
  {kind:'trace',a:Point,course:number}|
  {kind:'fix',marks:readonly Sight[],target:Point,card?:number}
)
/** Farthest from the right place, or course, that still counts. */
export const slack={place:300,legs:260,course:3,bearing:1.5,fix:350,reckon:.15*mile,aboard:.3*mile}

/** Compass rose of the chart, on open water west of the Cíes. Radius in metres. */
export const rosePlace={x:-18100,z:5200,r:1500} as const
const centre=at(42,12.5,8,49)
const mouth=[place('Cabo Home'),place('Cabo Vicos'),place('Torre de Toralla')]
function reading(id:string,target:Point,ask:string):Case{
  // The two usual slips: longitude counted to the right, latitude downwards.
  const m=minutesOf(target),whole=Math.floor(m.lon),up=Math.floor(m.lat)
  const swap=(v:number,base:number)=>Math.abs(v-base)>.5?2*(base+1)-v:2*base-v
  const east=at(0,m.lat,0,swap(m.lon,whole)),south=at(0,swap(m.lat,up),0,m.lon)
  return {id,kind:'read',target,ask,options:[coordText(target),coordText(east),coordText(south)],
    why:'La latitud se lee en los lados y crece hacia el norte. La longitud oeste se lee arriba o abajo y crece hacia la izquierda.'}
}
function legs(id:string,from:string,to:string):Case{
  const d=distance(place(from),place(to)),n=(v:number)=>v.toFixed(1).replace('.',',')+' M'
  return {id,kind:'distance',from,to,ask:'Pon una punta del compás en '+from+' y la otra en '+to+'.',
    // Second: the same opening read on the longitude scale by mistake.
    options:[n(d/minute.lat),n(d/minute.lon),n(d/minute.lat-.8)],
    why:'Un minuto de latitud es una milla. En la escala de longitudes saldría '+n(d/minute.lon)+', que no vale: aquí un minuto de longitud mide menos.'}
}
function measuring(id:string,a:Point,b:Point,where:string):Case{
  const c=courseTo(a,b)
  return {id,kind:'measure',a,b,ask:'Une A con B: '+where+'.',options:[courseText(c),courseText(c+180),courseText(360-c)],
    why:'El rumbo se cuenta desde el norte, en el sentido del reloj, y se lee por donde la línea sale de A. Por el otro lado leerías el contrario, '+courseText(c+180)+'.'}
}
function fixing(id:string,target:Point,names:readonly string[],ask:string):Case{
  return {id,kind:'fix',target,ask,marks:names.map(name=>({name,bearing:Math.round(courseTo(target,place(name)))%360})),
    why:'Estás en las dos líneas a la vez, así que solo puedes estar en el cruce.'}
}
/** Bearings by compass: each one has to be corrected before it is drawn. */
function compassFixing(id:string,target:Point,names:readonly string[],heading:number):Case{
  const total=totalOn(heading),marks=names.map(name=>{
    const bearing=Math.round(courseTo(target,place(name)))%360
    return {name,bearing,compass:toCompass(bearing,total)}
  })
  return {id,kind:'fix',target,marks,card:heading,
    ask:'Tu rumbo de aguja es '+courseText(heading)+'. Corrige cada demora antes de trazarla: declinación '+signedText(wholeVariation())+' y el desvío de la tablilla.',
    why:'Con rumbo '+courseText(heading)+' el desvío es '+signedText(deviation(heading))+' y la corrección total, '+signedText(total)+'. Vale la misma para las dos demoras, porque el barco no ha cambiado de rumbo.'}
}
const dm=wholeVariation(),shown=(n:number)=>String(n).replace('.',',')
function reckoning(id:string,a:Point,course:number,knots:number,leave:number,minutes:number,compass=false):Case{
  const miles=knots*minutes/60,heading=compass?compassHeading(course):undefined,total=heading===undefined?0:totalOn(heading)
  return {id,kind:'reckon',a,course,knots,leave,arrive:leave+minutes/60,target:along(a,course,miles*mile),card:heading,
    ask:'Sales de A a las '+clock(leave)+' con rumbo '+(heading===undefined?'verdadero '+courseText(course):'de aguja '+courseText(heading))+', a '+shown(knots)+' nudos'+
      (heading===undefined?'':' y declinación '+signedText(dm))+'. ¿Dónde estarás a las '+clock(leave+minutes/60)+'?',
    why:(heading===undefined?'':'Primero el rumbo: '+sum(heading)+', y '+courseText(heading)+' − '+-total+'° = '+courseText(course)+' verdadero. ')+
      'Navegas '+minutes+' minutos: '+shown(knots)+' × '+minutes+' / 60 = '+milesText(miles*mile)+'.'+
      (heading===undefined?' Es una situación estimada: no cuenta viento ni corriente, y por eso se comprueba en cuanto se ve la costa.':'')}
}
/** A place on the line through two marks, with a bearing of a third one. */
function lining(id:string,target:Point,line:Sight,other:string,ask:string,why:string):Case{
  return {id,kind:'fix',target,ask,marks:[line,{name:other,bearing:Math.round(courseTo(target,place(other)))%360}],why}
}
const front=place('Cabo Home'),rear=place('Punta Subrido'),leading=courseTo(front,rear)
const south=place('Monteferro'),across=courseTo(front,south)
const outside=along(front,leading+180,2600),inside=along(front,across,distance(front,south)*.4)
function tiding(id:string,spot:Point,chart:number,day:keyof typeof tideDays,row:number,ask:string,why:string,other:number):Case{
  const h=tideDays[day].tides[row].height
  return {id,kind:'choice',view:[along(spot,45,900),along(spot,225,900)],spot,tide:{day,row,chart},ask,why,
    // Then: taken away instead of added, and the wrong tide of the table.
    options:[waterOver(chart,h),Math.abs(waterOver(-chart,h)),waterOver(chart,other)].map(metresText)}
}
const sum=(heading:number)=>'Ct = '+signedText(dm)+' '+(deviation(heading)<0?'−':'+')+' '+Math.abs(deviation(heading))+'° = '+signedText(totalOn(heading))
const legA:Point={x:-11000,z:400},legCourse=184,legB=along(legA,legCourse,4.5*mile)
export type ChartLesson={id:string,title:string,about:string,brief:string,cases:readonly Case[]}
export const lessons=[
  {id:'simbolos',title:'Leer la carta',about:'Faros, fondos, bateas y colores.',
    brief:'El norte está arriba. La tierra va en ocre y el agua se oscurece donde hay poco fondo. Junto a cada faro pone cómo es su luz: Fl, destellos; Oc, ocultaciones; R, roja; G, verde. Sin letra de color, es blanca.',
    cases:[
      {id:'luz-verde',kind:'tap',light:'Monte Agudo',view:mouth,ask:'Toca un faro de luz verde.',why:'«Fl G 5s 24m 5M»: un destello verde cada 5 segundos, a 24 m de altura y con 5 millas de alcance.'},
      {id:'faro-cies',kind:'choice',view:mouth,spot:place('Faro de Cíes'),ask:'¿Qué dice «Fl(2) 8s 185m 16M»?',
        options:['2 destellos cada 8 s, a 185 m de altura, se ve a 16 millas','8 destellos cada 2 s, a 185 m de altura, se ve a 16 millas','2 destellos cada 8 s, a 16 m de altura, se ve a 185 millas'],
        why:'Entre paréntesis, los destellos de cada grupo. Después, el periodo en segundos, la altura de la luz en metros (m) y su alcance en millas (M).'},
      {id:'tres-rojos',kind:'tap',light:'Cabo Vicos',view:mouth,ask:'Toca el faro que da 3 destellos rojos cada 9 segundos.',why:'«Fl(3) R 9s»: grupo de 3, rojo, y el ciclo se repite cada 9 segundos.'},
      {id:'ocultaciones',kind:'choice',view:mouth,spot:place('Punta Subrido'),ask:'La luz de Punta Subrido lleva «Oc». ¿Cómo la verás?',
        options:['Casi siempre encendida, con apagones cortos','Casi siempre apagada, con destellos cortos','Fija, sin apagarse nunca'],
        why:'En las ocultaciones dura más la luz que la oscuridad. En los destellos es al revés.'},
      {id:'isobata',kind:'choice',view:[centre,...mouth],ask:'¿Qué une cada línea fina del agua?',
        options:['Puntos con el mismo fondo','El mejor camino para entrar','Puntos con la misma corriente'],
        why:'Son isobáticas. El número azul que llevan encima es el fondo en metros.'},
      {id:'poco-fondo',kind:'choice',view:[at(42,10.5,8,48.5),at(42,13.5,8,46.5)],ask:'¿Qué avisa el azul más oscuro, pegado a tierra?',
        options:['Que hay poco fondo','Que es la zona más profunda','Que el agua está más fría'],
        why:'En una carta el agua honda va en blanco y la de poco fondo, en azul. Es al revés de lo que parece.'},
      {id:'seca',kind:'choice',view:[{x:6300,z:-7600},{x:9200,z:-9000}],ask:'¿Qué es la franja verde del fondo de San Simón?',
        options:['Fondo que se queda en seco con la marea baja','Fondo de hierba, siempre cubierto','Zona de bateas'],
        why:'El verde cubre y descubre con la marea. Los números subrayados dicen cuántos metros asoma. Estos fondos vienen de una sonda de verdad; los que van en cursiva, en el resto de la ría, son orientativos.'},
      {id:'bateas',kind:'choice',view:[place('Puente de Rande'),along(place('Puente de Rande'),225,1500)],ask:'¿Qué son los rectángulos con rejilla que hay junto a Rande?',
        options:['Bateas de mejillón','Boyas de regata','Muelles para atracar'],
        why:'Son plataformas ancladas. En la ría hay muchas y se navega por fuera de ellas.'}
    ]},
  {id:'coordenadas',title:'Coordenadas',about:'Situar un punto y leer dónde está.',
    brief:'La latitud se lee en los lados y crece hacia arriba. La longitud se lee arriba y abajo y, como aquí es oeste, crece hacia la izquierda. Cada tramo blanco o negro del borde es un minuto y cada marca pequeña, dos décimas.',
    cases:[
      {id:'situa-1',kind:'place',target:at(42,14.4,8,47.6),ask:'Lleva la cruz hasta',why:'Las dos líneas de la cruz llegan al borde: una marca la latitud y la otra, la longitud.'},
      reading('lee-1',at(42,13.6,8,49.3),'¿Qué coordenadas tiene la cruz?'),
      {id:'situa-2',kind:'place',target:at(42,12.2,8,50.4),ask:'Lleva la cruz hasta',why:'Primero busca la latitud en un lado, luego la longitud arriba o abajo.'},
      reading('lee-2',at(42,10.6,8,51.7),'¿Qué coordenadas tiene la cruz?')
    ]},
  {id:'distancias',title:'Medir distancias',about:'Con el compás y la escala de latitudes.',
    brief:'Se abre el compás de puntas entre los dos sitios y se lleva, sin cerrarlo, a la escala de latitudes, la de los lados. Cada minuto de latitud es una milla.',
    cases:[legs('home-cies','Cabo Home','Faro de Cíes'),legs('toralla-vicos','Torre de Toralla','Cabo Vicos'),legs('ferro-silleiro','Monteferro','Cabo Silleiro')]},
  {id:'rumbos',title:'Trazar y medir un rumbo',about:'Con la regla y el transportador.',
    brief:'Se une la salida con el destino y se mide el ángulo desde el norte, de 000° a 359° en el sentido del reloj. Aquí son rumbos verdaderos: los de aguja vienen en la lección 6.',
    cases:[
      measuring('mide-cies',{x:-5850,z:1080},{x:-11200,z:2700},'del centro de la ría hacia las Cíes'),
      {id:'traza-245',kind:'trace',a:{x:-6500,z:2300},course:245,ask:'Desde A, traza el rumbo',why:'El rumbo 245° queda entre el suroeste (225°) y el oeste (270°).'},
      measuring('mide-baiona',{x:-11200,z:6000},{x:-9900,z:11300},'de la boca sur a la bahía de Baiona'),
      {id:'traza-055',kind:'trace',a:{x:400,z:-1300},course:55,ask:'Desde A, traza el rumbo',why:'El rumbo 055° queda entre el nordeste (045°) y el este (090°).'}
    ]},
  {id:'demoras',title:'Situarse con dos demoras',about:'Dos líneas que se cruzan donde estás.',
    brief:'La demora es el rumbo al que ves un punto de la costa. Si ves un faro al 256°, estás en la línea que llega a ese faro con rumbo 256°. Con otra demora a otro punto tienes dos líneas, y estás en el cruce.',
    cases:[
      fixing('cies-toralla',{x:-8200,z:1500},['Faro de Cíes','Torre de Toralla'],'Has tomado dos demoras en la boca de la ría.'),
      {id:'que-dos',kind:'choice',view:[...mouth,place('Faro de Cíes')],ask:'Ves tres puntos y solo vas a usar dos. ¿Qué pareja sitúa mejor?',
        options:['Uno al 256° y otro al 160°','Uno al 256° y otro al 268°','Uno al 256° y otro al 076°'],
        why:'Cuanto más cerca de 90° se corten las líneas, menos te mueve un error pequeño. Con 12° de diferencia casi coinciden, y a 180° son la misma línea.'},
      fixing('vicos-silleiro',{x:-10900,z:8200},['Cabo Vicos','Cabo Silleiro'],'Ahora vas por fuera, camino de Baiona.')
    ]},
  {id:'aguja',title:'De aguja a verdadero',about:'Declinación, desvío y corrección total.',
    brief:'La aguja no señala el norte verdadero. La declinación magnética (dm) es cosa de la Tierra: en la ría, casi 1° al oeste. El desvío (Δ) lo causan los hierros del barco y cambia con el rumbo: viene en su tablilla. Lo que va al este suma y lo que va al oeste resta. Los dos juntos son la corrección total: Ct = dm + Δ.',
    cases:[
      {id:'declinacion',kind:'choice',view:[along(rosePlace,225,rosePlace.r*1.5),along(rosePlace,45,rosePlace.r*1.5)],card:'rose',ask:'La rosa dice «'+roseText+'». ¿Qué declinación usarás en 2030?',
        options:[2030,2024,2027].map(y=>variationText(-(52-(y-2027)*10)/60)),
        why:'La declinación cambia cada año. Aquí 10\' hacia el este: en tres años, 30\' menos de oeste.'},
      {id:'total',kind:'choice',view:[centre,...mouth],norths:45,card:45,ask:'Rumbo de aguja 045° y declinación '+signedText(dm)+'. ¿Cuál es la corrección total?',
        options:[totalOn(45),deviation(45)-dm,-totalOn(45)].map(signedText),
        why:'En la fila de 045° el desvío es '+signedText(deviation(45))+'. '+sum(45)+'.'},
      {id:'a-verdadero',kind:'choice',view:[centre,...mouth],norths:225,card:225,ask:'Gobiernas al 225° de aguja, con declinación '+signedText(dm)+'. ¿Qué rumbo verdadero llevas?',
        options:[225+totalOn(225),225-totalOn(225),225+deviation(225)-dm].map(courseText),
        why:sum(225)+'. De aguja a verdadero se suma: 225° + '+totalOn(225)+'° = '+courseText(toTrue(225,totalOn(225)))+'.'},
      {id:'a-aguja',kind:'choice',view:[centre,...mouth],card:180,ask:'En la carta has medido 182° verdadero. ¿Qué rumbo de aguja le das al timonel? Declinación '+signedText(dm)+'.',
        options:[182-totalOn(180),182+totalOn(180),182].map(courseText),
        why:sum(180)+'. De verdadero a aguja se hace al revés, restando: 182° − '+totalOn(180)+'° = '+courseText(toCompass(182,totalOn(180)))+'.'},
      {id:'demora-aguja',kind:'choice',view:[place('Faro de Cíes'),{x:-8200,z:1500}],card:90,ask:'Llevas rumbo de aguja 090° y ves el Faro de Cíes al 260° de aguja. ¿Cuál es la demora verdadera? Declinación '+signedText(dm)+'.',
        options:[260+totalOn(90),260+totalOn(270),260-totalOn(90)].map(courseText),
        why:'El desvío se busca con el rumbo del barco, 090°, y no con la demora. '+sum(90)+', y 260° − '+-totalOn(90)+'° = '+courseText(260+totalOn(90))+'.'},
      compassFixing('fijo-aguja',{x:-9800,z:5800},['Faro de Cíes','Monteferro'],180)
    ]},
  {id:'estima',title:'Navegar por estima',about:'Dónde estarás, con rumbo, velocidad y tiempo.',
    brief:'Sin costa a la vista se calcula dónde estás con lo que has navegado: desde la última situación, el rumbo que llevas y las millas recorridas. Un nudo es una milla por hora: distancia = velocidad × minutos / 60. Aquí no hay viento ni corriente que te desvíen.',
    cases:[
      {id:'estima-millas',kind:'choice',view:[centre,...mouth],ask:'Vas a 6 nudos. ¿Cuántas millas haces en 40 minutos?',options:['4,0 M','2,4 M','9,0 M'],
        why:'6 nudos son 6 millas en 60 minutos. En 40, 6 × 40 / 60 = 4 M. Los 40 minutos no son 0,40 horas: de ahí sale el 2,4.'},
      reckoning('estima-verdadero',{x:-10900,z:8200},245,5,10,30),
      {id:'estima-llegada',kind:'choice',view:[centre,...mouth],ask:'Sales a las 10:20 a 5 nudos y te quedan 7,5 M. ¿A qué hora llegas?',options:['11:50','12:10','11:10'],
        why:'7,5 × 60 / 5 = 90 minutos, que son 1 hora y 30 minutos. 10:20 + 1:30 = 11:50.'},
      reckoning('estima-aguja',{x:-8200,z:3700},60,6,12.25,40,true),
      {id:'estima-rumbo',kind:'choice',view:[legA,legB],course:[legA,legB],card:compassHeading(legCourse),
        ask:'De A a B: '+courseText(legCourse)+' verdadero y '+milesText(distance(legA,legB))+'. Sales a las 16:00 a 6 nudos, con declinación '+signedText(dm)+'. ¿Rumbo de aguja y hora de llegada?',
        options:[courseText(compassHeading(legCourse))+', 16:45',courseText(legCourse+totalOn(compassHeading(legCourse)))+', 16:45',courseText(compassHeading(legCourse))+', 17:15'],
        why:sum(compassHeading(legCourse))+'. De verdadero a aguja se resta: '+courseText(legCourse)+' − '+totalOn(compassHeading(legCourse))+'° = '+courseText(compassHeading(legCourse))+'. Y 4,5 × 60 / 6 = 45 minutos.'}
    ]},
  {id:'enfilaciones',title:'Enfilaciones',about:'Dos puntos en línea te dicen dónde estás.',
    brief:'Cuando ves dos puntos de la costa uno justo detrás del otro, están enfilados y tú estás en la línea que pasa por los dos. No hace falta compás. Si los ves en direcciones opuestas, uno a cada lado, es una oposición y estás entre ellos. Cabo Home y Punta Subrido son una enfilación de verdad, para entrar en la ría por el norte.',
    cases:[
      {id:'enfilados',kind:'choice',view:[outside,front,rear],line:[outside,rear],spot:outside,ask:'Estás en el círculo, sobre la línea. ¿Cómo ves los faros de Cabo Home y Punta Subrido?',
        options:['Uno justo detrás del otro','Uno a cada lado, en direcciones opuestas','Separados, con mar entre los dos'],
        why:'Cabo Home queda delante, más bajo, y Punta Subrido detrás, más alto. En la lista de faros son la luz anterior y la posterior.'},
      {id:'opuestos',kind:'choice',view:[front,south],line:[front,south],spot:inside,ask:'Ahora estás entre Cabo Home y Monteferro, sobre la línea que los une. ¿Cómo los ves?',
        options:['Uno a cada lado, en direcciones opuestas','Uno justo detrás del otro','Los dos por la proa'],
        why:'Es una oposición: entre una demora y la otra hay 180°. Vale igual que una enfilación, pero mirando a los dos lados.'},
      {id:'corregir',kind:'choice',view:[outside,front,rear],lights:true,ask:'Entras hacia los dos faros y el de atrás se ha ido a la derecha del de delante. ¿Hacia dónde corriges?',
        options:['A la izquierda, hacia el de delante','A la derecha, hacia el de atrás','A ninguno: se juntan solos'],
        why:'Si el de atrás asoma por la derecha, estás a la derecha de la línea. Cae hacia el de delante hasta que vuelvan a juntarse.'},
      lining('fijo-enfilacion',outside,{name:'Punta Subrido',bearing:leading,lined:'Cabo Home'},'Monte Agudo','Tienes una enfilación y una demora a la vez.',
        'La enfilación ya es una línea de situación, y más fina que una demora, porque no depende del compás. Con una demora que la corte, estás en el cruce.'),
      lining('fijo-oposicion',inside,{name:'Monteferro',bearing:across,lined:'Cabo Home',between:true},'Faro de Cíes','Estás justo entre Cabo Home y Monteferro.',
        'La oposición te pone en la línea que une los dos puntos, y la demora dice en qué sitio de esa línea.'),
      {id:'total-enfilacion',kind:'choice',view:[outside,front,rear],line:[outside,rear],ask:'Enfilas los dos faros y los ves al '+courseText(Math.round(leading)+3)+' de aguja. En la carta esa línea es '+courseText(leading)+'. ¿Cuál es tu corrección total?',
        options:[-3,3,-3-dm].map(signedText),
        why:'Ct = verdadera − aguja: '+Math.round(leading)+'° − '+(Math.round(leading)+3)+'° = −3°. Si le quitas la declinación, '+signedText(dm)+', queda el desvío a este rumbo: '+signedText(-3-dm)+'. Si no es el de la tablilla, toca revisarla.'}
    ]},
  {id:'mareas',title:'Mareas y sonda',about:'Cuánta agua hay en pleamar y en bajamar.',
    brief:'El número de la carta es el fondo con la marea más baja que se prevé. El anuario de mareas da la hora y la altura de cada pleamar y de cada bajamar. Esa altura se suma: sonda = sonda de la carta + altura de la marea. Aquí las tablas son inventadas.',
    cases:[
      {id:'cero',kind:'choice',view:[{x:6300,z:-7600},{x:8000,z:-6000}],spot:{x:7500,z:-5500},figure:3.8,ask:'La carta marca 3,8 dentro del círculo. ¿Qué te asegura?',
        options:['Que casi siempre habrá 3,8 m o más','Que en pleamar habrá 3,8 m','Que nunca habrá más de 3,8 m'],
        why:'Se mide desde la bajamar más baja prevista, así que la marea suma. «Casi», porque con presión alta o viento de tierra el agua puede bajar algo más.'},
      tiding('sonda-pleamar',{x:7500,z:-5500},3.8,'springs',2,'La carta marca 3,8 dentro del círculo. ¿Qué sonda habrá en la pleamar de las 15:33?',
        'La altura de la marea se suma a la sonda de la carta: 3,8 + 3,5 = 7,3 m.',.7),
      tiding('sonda-bajamar',{x:6500,z:-7000},1.6,'springs',1,'Aquí marca 1,6. ¿Y en la bajamar de las 9:20?',
        'También en bajamar se suma: 1,6 + 0,5 = 2,1 m. La bajamar del día casi nunca llega al cero de la carta.',3.6),
      tiding('sonda-seca',{x:8500,z:-7500},-1.4,'neaps',1,'Aquí el número va subrayado, 1,4: con la marea más baja, ese fondo asoma 1,4 m. ¿Qué sonda habrá en la pleamar de las 9:25?',
        'Lo subrayado está por encima del cero, así que se resta: 2,6 − 1,4 = 1,2 m de agua.',1.5),
      {id:'calado',kind:'choice',view:[along({x:8500,z:-6500},45,900),along({x:8500,z:-6500},225,900)],spot:{x:8500,z:-6500},tide:{day:'springs',row:1,chart:.8},
        ask:'Tu barco cala 1,5 m y quieres 0,5 m de agua bajo la quilla. Aquí la carta marca 0,8. ¿Cuándo pasas?',
        options:['Solo pleamar','Siempre','Nunca'],
        why:'Necesitas 1,5 + 0,5 = 2,0 m. En la bajamar de las 9:20 hay 0,8 + 0,5 = 1,3 m y tocas. En pleamar pasas de 4 m.'}
    ]}
] as const satisfies readonly ChartLesson[]

/** The last lesson is sailed: bearings by eye, then the chart. */
export const aboard={id:'abordo',title:'A bordo: ¿dónde estoy?',about:'Toma las demoras navegando y sitúate.',
  brief:'Vas navegando y no sabes dónde estás. Gira la vista hasta centrar un punto de la costa que conozcas y toma su demora. Con dos, vamos a la carta. Tómalas seguidas: el barco no se para.',
  marks:['Faro de Cíes','Torre de Toralla','Monteferro']} as const
/** On board with the compass: what the sailor has to work out by hand. */
export function compassSheet(course:number,year?:number){
  const variationNow=wholeVariation(year),heading=Math.round(compassHeading(course,year))%360,off=deviation(heading)
  return {heading,row:rowOf(heading),variation:variationNow,exact:variation(year),deviation:off,total:variationNow+off,
    /** The right one first; then the wrong sign for each half. */
    options:[...new Set([variationNow+off,off-variationNow,-(variationNow+off),variationNow])].slice(0,3).map(signedText)}
}
// Open water from which the three marks are in sight over the land.
export const waters=[{id:'abordo-ria',x:-8200,z:1500,heading:215},{id:'abordo-sur',x:-9800,z:5800,heading:235}] as const
export const lessonIds=[...lessons.map(l=>l.id),aboard.id] as const
export type LessonId=typeof lessonIds[number]
export const caseIds:readonly string[]=[...lessons.flatMap(l=>l.cases.map(c=>c.id)),...waters.flatMap(w=>[w.id,w.id+'-aguja'])]

/** Each case in its order. A miss comes back two cases later, until it is right. */
export function sitting(cases:readonly Case[]){
  const queue=[...cases],total=queue.length
  let misses=0,right=0
  return {
    get current(){return queue[0] as Case|undefined},
    get done(){return !queue.length},
    get misses(){return misses},
    get progress(){return right/total},
    answer(ok:boolean){
      const c=queue.shift()
      if(!c)return
      if(ok)right++
      else{
        misses++
        queue.splice(Math.min(2,queue.length),0,c)
      }
    }
  }
}

// Kept on the device beside the other PER records and with the same shape,
// so that an account can merge them all the same way.
export type Mark={ok:number,ko:number,at:number}
export type ChartRecord={v:1,cases:Record<string,Mark>,lessons:Partial<Record<LessonId,{at:number,best:number}>>}
export const key='ria-per-carta'
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):ChartRecord{
  const clean:ChartRecord={v:1,cases:{},lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {cases:c,lessons:l}=saved as {cases?:unknown,lessons?:unknown}
  if(c&&typeof c==='object')for(const id of caseIds){
    const m=(c as Record<string,Partial<Record<keyof Mark,unknown>>|undefined>)[id]
    const ok=count(m?.ok),ko=count(m?.ko),when=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&when!==undefined)clean.cases[id]={ok,ko,at:when}
  }
  if(l&&typeof l==='object')for(const id of lessonIds){
    const m=(l as Record<string,{at?:unknown,best?:unknown}|undefined>)[id]
    const when=count(m?.at),best=count(m?.best)
    if(when!==undefined&&best!==undefined)clean.lessons[id]={at:when,best}
  }
  return clean
}
/** Joins two records, as an account will: per case, the most practised wins. */
export function merge(a:ChartRecord,b:ChartRecord):ChartRecord{
  const out:ChartRecord={v:1,cases:{...a.cases},lessons:{...a.lessons}}
  for(const id of caseIds){
    const x=a.cases[id],y=b.cases[id]
    if(y&&(!x||y.ok+y.ko>x.ok+x.ko||y.ok+y.ko===x.ok+x.ko&&y.at>x.at))out.cases[id]=y
  }
  for(const id of lessonIds){
    const x=a.lessons[id],y=b.lessons[id]
    if(x&&y)out.lessons[id]={at:Math.max(x.at,y.at),best:Math.min(x.best,y.best)}
    else if(y)out.lessons[id]=y
  }
  return out
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:ChartRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{}}
  return {
    passed:(id:LessonId)=>!!record.lessons[id],
    best:(id:LessonId)=>record.lessons[id]?.best,
    known:()=>lessonIds.filter(id=>record.lessons[id]).length,
    note(id:string,ok:boolean){
      const m=record.cases[id]??{ok:0,ko:0,at:0}
      record.cases[id]={ok:m.ok+(ok?1:0),ko:m.ko+(ok?0:1),at:now()}
      save()
    },
    pass(id:LessonId,misses:number){
      record.lessons[id]={at:now(),best:Math.min(misses,record.lessons[id]?.best??misses)}
      save()
    }
  }
}
