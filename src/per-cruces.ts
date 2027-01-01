// PER training, second part: who keeps clear when two boats meet, under
// sail, under power and in a narrow channel. The rules are 9, 12 to 18, 26
// and 34 of the collision regulations (RIPA), in the consolidated text of the
// BOE, BOE-A-1977-15605, read on 25 December 2026 and
// 1 January 2027. They belong to «Unidad teórica 6, 6.2 Reglas de rumbo y
// gobierno» of the PER syllabus in annex II of Real Decreto 875/2014. The quotes
// below are literal; everything else is ours, written for play.
// No Three and no document here: only angles, tracks and what is kept.

const rad=Math.PI/180
const wrap=(a:number)=>(a%360+360)%360
const signed=(a:number)=>wrap(a+180)-180
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))

/** A boat on the water: metres east and south, degrees and metres a second. */
export type Pose={x:number,z:number,heading:number,speed:number}
/** The side the wind comes over: 1 starboard, -1 port. */
export type Side=1|-1
/** Wind angle off the bow, positive with the wind over starboard. */
export const windAngle=(from:number,heading:number)=>signed(from-heading)
export const tack=(from:number,heading:number):Side=>windAngle(from,heading)>0?1:-1
/** The boom, as the game keeps it: negative with the wind over starboard. */
export const boomFor=(from:number,heading:number)=>{
  const a=windAngle(from,heading)
  return -Math.sign(a)*clamp((Math.abs(a)-30)*.62,6,80)
}
export const heelFor=(from:number,heading:number)=>{
  const a=windAngle(from,heading)
  return -Math.sign(a)*14*Math.sin(clamp(Math.abs(a),0,180)*rad)**.7
}
const ahead=(h:number)=>({x:Math.sin(h*rad),z:-Math.cos(h*rad)})
/** Bearing of `b` seen from `a`, off a's bow: positive to starboard. */
export const bearing=(a:Pose,b:Pick<Pose,'x'|'z'>)=>signed(Math.atan2(b.x-a.x,a.z-b.z)/rad-a.heading)

export type RuleId='12ai'|'12aii'|'13'|'14'|'15'|'18a'|'18b1'|'18b3'|'26e'|'9a'|'9b'|'9d'
export const rules:Record<RuleId|'16'|'17',{cite:string,text:string}>={
  '12ai':{cite:'Regla 12 a) i)',text:'cuando cada uno de ellos reciba el viento por bandas contrarias, el que lo reciba por babor se mantendrá apartado de la derrota del otro'},
  '12aii':{cite:'Regla 12 a) ii)',text:'cuando ambos reciban el viento por la misma banda, el buque que esté a barlovento se mantendrá apartado de la derrota del que esté a sotavento'},
  '13':{cite:'Regla 13 a)',text:'No obstante lo dispuesto en las Reglas de la Parte B, secciones I y II, todo buque que alcance a otro se mantendrá apartado de la derrota del buque alcanzado'},
  '14':{cite:'Regla 14 a)',text:'Cuando dos buques de propulsión mecánica naveguen de vuelta encontrada a rumbos opuestos o casi opuestos, con riesgo de abordaje, cada uno de ellos caerá a estribor de forma que pase por la banda de babor del otro'},
  '15':{cite:'Regla 15',text:'Cuando dos buques de propulsión mecánica se crucen con riesgo de abordaje, el buque que tenga al otro por su costado de estribor se mantendrá apartado de la derrota de este otro y, si las circunstancias lo permiten, evitará cortarle la proa'},
  '18a':{cite:'Regla 18 a) iv)',text:'Los buques de propulsión mecánica, en navegación, se mantendrán apartados de la derrota de: […] un buque de vela'},
  '18b1':{cite:'Regla 18 b) i)',text:'Los buques de vela, en navegación, se mantendrán apartados de la derrota de: i) un buque sin gobierno'},
  '18b3':{cite:'Regla 18 b) iii)',text:'Los buques de vela, en navegación, se mantendrán apartados de la derrota de: […] un buque dedicado a la pesca'},
  '26e':{cite:'Regla 26 e)',text:'Cuando no estén dedicados a la pesca, los buques no exhibirán las luces y marcas prescritas en esta Regla, sino únicamente las prescritas para los buques de su misma eslora'},
  '9a':{cite:'Regla 9 a)',text:'Los buques que naveguen a lo largo de un paso o canal angosto se mantendrán lo más cerca posible del límite exterior del paso o canal que quede por su costado de estribor, siempre que puedan hacerlo sin que ello entrañe peligro'},
  '9b':{cite:'Regla 9 b)',text:'Los buques de eslora inferior a 20 metros o los buques de vela no estorbarán el tránsito de un buque que sólo pueda navegar con seguridad dentro de un paso o canal angosto'},
  '9d':{cite:'Regla 9 d)',text:'Los buques no deberán cruzar un paso o canal angosto si al hacerlo estorban el tránsito de otro buque que sólo pueda navegar con seguridad dentro de dicho paso o canal'},
  '16':{cite:'Regla 16',text:'Todo buque que esté obligado a mantenerse apartado de la derrota de otro buque maniobrará, en lo posible, con anticipación suficiente y de forma decidida para quedar bien franco del otro buque'},
  '17':{cite:'Regla 17 a) i)',text:'cuando uno de los dos buques deba mantenerse apartado de la derrota del otro, este último mantendrá su rumbo y velocidad'}
}

/**
 * Rule 13 b): a boat overtakes when she comes up from more than 22.5
 * degrees abaft the other's beam, and gains on her.
 */
export function overtakes(a:Pose,b:Pose){
  if(Math.abs(bearing(b,a))<=112.5)return false
  const va=ahead(a.heading),vb=ahead(b.heading)
  const dx=b.x-a.x,dz=b.z-a.z
  // Closing speed along the line that joins them.
  return (va.x*a.speed-vb.x*b.speed)*dx+(va.z*a.speed-vb.z*b.speed)*dz>0
}
/** What moves each boat, as the rules sort them, and who she is on the sea. */
export type Craft='vela'|'motor'|'pesquero'|'pescando'|'singobierno'|'buque'
export const crafts:Record<Craft,{name:string,length:number,
  /** Rule 18: the lower the number, the less she can keep clear. */
  rank:number,mark?:'conos'|'bolas'}>={
  vela:{name:'Velero',length:8,rank:2},
  motor:{name:'Lancha a motor',length:12,rank:3},
  pesquero:{name:'Pesquero',length:12.5,rank:3},
  pescando:{name:'Pesquero',length:12.5,rank:1,mark:'conos'},
  singobierno:{name:'Pesquero',length:12.5,rank:0,mark:'bolas'},
  buque:{name:'Mercante de 108 m',length:108,rank:3}
}
/** A channel between buoys. The ship can only sail inside it. */
export type Channel={/** Half its width, metres. */half:number,
  /** Where one is bound when entering: along or against the other boat. */
  inward:1|-1}
/** Opposite courses, or nearly so: rule 14 gives no figure, this is ours. */
const opposite=12
export type Gives='me'|'them'|'both'|'none'
/** Which of two boats keeps clear, and under which rule. */
export function verdict(from:number,me:Pose,them:Pose,mine:'vela'|'motor'='vela',theirs:Craft='vela',channel=false):{rule:RuleId,gives:Gives}{
  // Nobody hampers a ship that cannot leave the channel, whatever the side.
  if(channel&&theirs==='buque'){
    if(Math.abs(Math.sin((me.heading-them.heading)*rad))<.3)return {rule:'9a',gives:'none'}
    return {rule:mine==='vela'?'9b':'9d',gives:'me'}
  }
  if(overtakes(me,them)&&crafts[theirs].rank>=2)return {rule:'13',gives:'me'}
  if(overtakes(them,me))return {rule:'13',gives:'them'}
  const a=crafts[mine].rank,b=crafts[theirs].rank
  if(a!==b){
    if(a<b)return {rule:theirs==='pesquero'?'26e':'18a',gives:'them'}
    return {rule:b?'18b3':'18b1',gives:'me'}
  }
  if(mine==='motor'){
    if(Math.abs(signed(me.heading+180-them.heading))<=opposite&&Math.abs(bearing(me,them))<=opposite)return {rule:channel?'9a':'14',gives:'both'}
    return {rule:'15',gives:bearing(me,them)>0?'me':'them'}
  }
  const port=tack(from,me.heading),other=tack(from,them.heading)
  if(port!==other)return {rule:'12ai',gives:port<0?'me':'them'}
  // The windward boat is the one further towards where the wind comes from.
  const up=ahead(from)
  return {rule:'12aii',gives:me.x*up.x+me.z*up.z>them.x*up.x+them.z*up.z?'me':'them'}
}

/** Seconds from the start to the point where both tracks meet. */
export const meeting=24
/** The answer is taken until here; later there is no room to act early. */
export const deadline=13
/** The manoeuvre is shown for this long after the answer. */
export const aftermath=7

export type Answer='cedo'|'sigo'|'estribor'|'babor'
export type Case={id:string,from:number,
  /** Wind angle and speed of each boat. */
  me:{angle:number,speed:number},them:{angle:number,speed:number},
  /** Under sail both, unless said. */
  craft?:{me:'vela'|'motor',them:Craft},channel?:Channel,
  /** Seconds to the meeting, if it is not the usual; metres that the player
      keeps to starboard of the meeting point, for boats that do not meet. */
  meet?:number,aside?:number,
  /** What is asked, when the picture alone does not tell it. */
  ask?:string,options?:readonly Answer[]}
const one=(id:string,from:number,a:number,v:number,b:number,w:number):Case=>({id,from,me:{angle:a,speed:v},them:{angle:b,speed:w}})
export type CrossingLesson={id:string,title:string,about:string,
  /** What to know before the first meeting. */
  brief:string,rule:RuleId,options?:readonly Answer[],
  /** What is worth remembering at the end, and the rules that say it. */
  close?:{text:string,rules:readonly (keyof typeof rules)[]},cases:readonly Case[]}
export const crossings=[
  {id:'distinta',title:'Distinta amura',about:'Uno recibe el viento por babor y el otro por estribor.',rule:'12ai',
    brief:'Mira por qué banda recibe el viento cada uno: es la contraria a la que lleva la botavara. Si son bandas contrarias, se aparta quien lo recibe por babor.',
    cases:[one('babor-cine',235,-50,3.1,50,3.1),one('estribor-cine',320,50,3.1,-50,3.1),
      one('babor-traves',20,-92,3.6,46,3),one('estribor-largo',250,128,3.4,-47,3)]},
  {id:'misma',title:'Misma amura',about:'Los dos reciben el viento por la misma banda.',rule:'12aii',
    brief:'Si los dos recibís el viento por la misma banda, se aparta el que está a barlovento, el más cercano a donde nace el viento. El de sotavento sigue a rumbo.',
    cases:[one('barlovento-estribor',300,104,3.5,47,3),one('sotavento-estribor',225,47,3,104,3.5),
      one('barlovento-babor',30,-110,3.5,-50,3),one('sotavento-babor',265,-50,3,-110,3.5)]},
  {id:'alcance',title:'Barco que alcanza',about:'Uno llega por la popa del otro y le gana.',rule:'13',
    brief:'Quien alcanza se aparta siempre, venga como venga el viento. Alcanzas si llegas por detrás, a más de 22,5 grados a popa del través del otro, y le ganas. Con dudas, cuenta que alcanzas.',
    cases:[one('alcanzo',240,-75,4.4,-88,2.3),one('me-alcanzan',310,80,2.3,68,4.4),
      one('alcanzo-estribor',200,165,4.3,-175,2.3),one('me-alcanzan-babor',25,-175,2.3,165,4.3)]},
  {id:'categorias',title:'A vela, con motor y pesca',about:'Con quién tienes preferencia y a quién se la das.',rule:'18b3',
    brief:'El de motor se aparta del velero. El velero se aparta de quien está pescando y de quien no gobierna. Lo dicen sus marcas: dos conos unidos por la punta, pesca; dos bolas, sin gobierno.',
    close:{text:'Un pesquero sin marca va a motor, como cualquier otro. Y quien alcanza se aparta siempre, aunque vaya a vela.',rules:['26e','13']},
    cases:[
      {...one('vela-motor',300,70,3.1,-95,4.6),craft:{me:'vela',them:'motor'}},
      {...one('vela-pescando',215,-80,3.2,60,1.8),craft:{me:'vela',them:'pescando'}},
      {...one('vela-pesquero',40,95,3.3,-60,3.4),craft:{me:'vela',them:'pesquero'}},
      {...one('vela-sin-gobierno',260,100,3.3,-20,0),craft:{me:'vela',them:'singobierno'}},
      {...one('vela-alcanza-motor',330,-90,4.3,-102,2.1),craft:{me:'vela',them:'motor'}}]},
  {id:'motor',title:'Los dos a motor',about:'De frente, por estribor, por babor y por la popa.',rule:'15',options:['estribor','sigo','babor'],
    brief:'Vas a motor, con las velas arriadas. Si os encontráis de frente, caéis los dos a estribor. Si os cruzáis, se aparta quien ve al otro por su estribor.',
    close:{text:'Al caer a estribor pasas por la popa del que cruza y por babor del que viene de frente. Y avisas: una pitada corta a estribor, dos a babor.',rules:['14','15']},
    cases:[
      {...one('motor-de-frente',290,60,2.9,-120,4),craft:{me:'motor',them:'motor'}},
      {...one('motor-por-estribor',240,-40,2.9,55,4.2),craft:{me:'motor',them:'motor'}},
      {...one('motor-por-babor',20,110,2.9,20,4.2),craft:{me:'motor',them:'motor'}},
      {...one('motor-casi-de-frente',200,-100,2.9,72,3.4),craft:{me:'motor',them:'pesquero'}},
      {...one('motor-me-alcanza',340,45,2.1,30,4.6),craft:{me:'motor',them:'motor'}}]},
  {id:'canal',title:'Canales angostos',about:'Por qué lado se va y a quién no se estorba.',rule:'9a',
    brief:'En un canal se va pegado al borde de estribor. Con menos de 20 m de eslora, o a vela, no se estorba al buque que solo cabe por dentro, venga por la banda que venga.',
    close:{text:'Mira siempre quién puede salirse del canal. Si él no puede, esperas fuera. Si puede, valen las reglas de siempre.',rules:['9b','9d']},
    cases:[
      {...one('canal-vela-buque',310,105,3,-165,4.1),craft:{me:'vela',them:'buque'},channel:{half:42,inward:1},meet:50,
        ask:'Vas a vela y quieres cruzar el canal. Él solo cabe por dentro. ¿Qué haces?'},
      {...one('canal-vela-lancha',230,-85,3.1,-165,4.4),craft:{me:'vela',them:'motor'},channel:{half:28,inward:-1},
        ask:'Vas a vela y cruzas el canal. La lancha mide 12 m y cabe por fuera. ¿Qué haces?'},
      {...one('canal-motor-buque',20,60,3,-30,4.1),craft:{me:'motor',them:'buque'},channel:{half:42,inward:-1},meet:50,
        ask:'Vas a motor y quieres cruzar el canal. Él llega por tu babor y solo cabe por dentro. ¿Qué haces?'},
      {...one('canal-centro',270,70,2.9,-110,3.6),craft:{me:'motor',them:'motor'},channel:{half:30,inward:-1},
        options:['estribor','sigo','babor'],ask:'Entras a motor por el centro del canal y una lancha sale por el centro. ¿Qué haces?'},
      {...one('canal-arrimado',150,-60,2.9,120,4.1),craft:{me:'motor',them:'buque'},channel:{half:44,inward:-1},meet:50,aside:36,
        options:['estribor','sigo','babor'],ask:'Entras a motor pegado a las verdes, a tu estribor. El mercante sale por el centro. ¿Qué haces?'}]}
] as const satisfies readonly CrossingLesson[]
export type CrossingId=typeof crossings[number]['id']
export const crossingOf=(id:CrossingId):CrossingLesson=>crossings.find(l=>l.id===id)!
export const caseIds=crossings.flatMap(l=>l.cases.map(c=>c.id))

type Way='steady'|'turn+'|'turn-'|'slow'|'edge'
const turnTime=3
const ease=(u:number)=>{const k=clamp(u,0,1);return k*k*(3-2*k)}
/** A boat that holds her course until `at`, and then acts in one way. */
function track(start:Pose,way:Way,at:number,turnBy=45){
  const step=1/20
  return (t:number):Pose=>{
    if(way==='steady'||t<=at){
      const v=ahead(start.heading)
      return {...start,x:start.x+v.x*start.speed*t,z:start.z+v.z*start.speed*t}
    }
    // Integrate the turn or the loss of way from the moment she acts.
    const v0=ahead(start.heading)
    let x=start.x+v0.x*start.speed*at,z=start.z+v0.z*start.speed*at,heading=start.heading,speed=start.speed
    for(let u=at;u<t;u+=step){
      const k=ease((u-at)/turnTime),dt=Math.min(step,t-u)
      // To the edge of the channel and straight on along it.
      const back=way==='edge'?ease((u-at-7)/turnTime):0
      heading=start.heading+(way==='turn+'||way==='edge'?turnBy:way==='turn-'?-turnBy:0)*(k-back)
      speed=start.speed*(way==='slow'?1-.72*k:1)
      const v=ahead(heading)
      x+=v.x*speed*dt;z+=v.z*speed*dt
    }
    return {x,z,heading:wrap(heading),speed}
  }
}
/** Distance between two boats. A ship counts from stem to stern. */
function apart(p:Pose,q:Pose,long:number){
  const reach=Math.max(0,long/2-8),v=ahead(q.heading)
  const k=clamp((p.x-q.x)*v.x+(p.z-q.z)*v.z,-reach,reach)
  return Math.hypot(p.x-q.x-v.x*k,p.z-q.z-v.z*k)
}
const nearest=(me:(t:number)=>Pose,them:(t:number)=>Pose,from:number,to:number,long:number)=>{
  let least=Infinity,when=from
  for(let t=from;t<=to;t+=.25){
    const d=apart(me(t),them(t),long)
    if(d<least){least=d;when=t}
  }
  return {least,when}
}

/**
 * One meeting. Both boats hold their course towards the same point; from
 * `act` on, the one that must keep clear does so, early and plainly.
 */
export function encounter(c:Case){
  const craft=c.craft??{me:'vela',them:'vela'} as const,long=crafts[craft.them].length
  const until=c.meet??meeting
  const mine=wrap(c.from-c.me.angle),theirs=wrap(c.from-c.them.angle)
  const u=ahead(mine),w=ahead(theirs),side=c.aside??0
  const centre={x:u.x*c.me.speed*until+u.z*side,z:u.z*c.me.speed*until-u.x*side}
  const me:Pose={x:0,z:0,heading:mine,speed:c.me.speed}
  const them:Pose={x:centre.x-w.x*c.them.speed*until,z:centre.z-w.z*c.them.speed*until,heading:theirs,speed:c.them.speed}
  const call=verdict(c.from,me,them,craft.me,craft.them,!!c.channel)
  const options:readonly Answer[]=c.options??lessonOfCase(c.id)?.options??['cedo','sigo']
  const both=call.gives==='both'
  const right:Answer=call.gives==='them'||call.gives==='none'?'sigo':options.includes('cedo')?'cedo':'estribor'
  const mover=call.gives==='them'?them:me,holder=mover===me?them:me
  const held=track(holder,'steady',0)
  type Move={way:Way,luffs:boolean,path:(t:number)=>Pose,least:number,score:number}
  /** How the boat that keeps clear does it when she acts at `at`. */
  function manoeuvre(at:number):Move{
    if(both||call.gives==='none'){
      const way:Way=call.gives==='none'?'steady':c.channel?'edge':'turn+',by=c.channel?38:45
      const path=track(me,way,at,by),{least}=nearest(path,track(them,way,at,by),at,until+6,long)
      return {way,luffs:false,path,least,score:0}
    }
    const sails=mover===me?craft.me==='vela':craft.them==='vela'
    // Waiting for a ship takes a wider turn: along the channel, outside it.
    // So does passing astern of a faster boat.
    const by=craft.them==='buque'||call.rule==='15'?60:45
    const ways=(['turn+','turn-','slow'] as const).flatMap(way=>{
      const turned=mover.heading+(way==='turn+'?by:way==='turn-'?-by:0)
      // She neither tacks nor gybes to keep clear: the sails stay as set.
      const a=Math.abs(windAngle(c.from,turned))
      if(sails&&way!=='slow'&&(a<42||a>172||tack(c.from,mover.heading)!==tack(c.from,turned)))return []
      // Under power in sight of another, to starboard.
      if(!sails&&way==='turn-'&&right!=='sigo'&&!c.channel)return []
      const path=track(mover,way,at,by),{least,when}=mover===me?nearest(path,held,at,until+aftermath+8,long):nearest(held,path,at,until+aftermath+8,long)
      const g=path(when),h=held(when),bow=ahead(h.heading)
      // Passing astern of the other is the seamanlike way.
      const astern=(g.x-h.x)*bow.x+(g.z-h.z)*bow.z<0
      // and a plain change of course is easier to read than a loss of way.
      const luffs=way!=='slow'&&a<Math.abs(windAngle(c.from,mover.heading))
      return [{way,luffs,path,least,score:least<18?least-100:Math.min(least,40)+(astern&&call.rule!=='13'?12:0)+(way==='slow'?0:10)}]
    })
    return ways.sort((a,b)=>b.score-a.score)[0]
  }
  return {
    case:c,from:c.from,...call,craft,channel:c.channel,options,right,centre,until,
    tacks:{me:tack(c.from,mine),them:tack(c.from,theirs)},
    start:{me,them},
    /** How close they would come if nobody did anything. */
    risk:nearest(track(me,'steady',0),track(them,'steady',0),0,until+6,long).least,
    manoeuvre,
    /** Both boats at `t`, with the keeping clear begun at `act` if given. */
    at(t:number,act?:number){
      const moved=act===undefined?track(mover,'steady',0):manoeuvre(act).path
      const g=moved(t),h=both&&act!==undefined?track(them,c.channel?'edge':'turn+',act,c.channel?38:45)(t):held(t)
      return mover===me?{me:g,them:h}:{me:h,them:g}
    }
  }
}
function lessonOfCase(id:string):CrossingLesson|undefined{return crossings.find(l=>l.cases.some(c=>c.id===id))}
export type Encounter=ReturnType<typeof encounter>

const names:Record<Side,string>={1:'estribor','-1':'babor'}
/** Why, in the order a sailor checks it. Plain words, then the rule. */
export function reasons(e:Encounter):string[]{
  const {me,them}=e.tacks,mine=e.gives==='me'
  const beside=bearing(e.start.me,e.start.them)>0?'estribor':'babor'
  switch(e.rule){
    case '14':return ['Los dos vais a motor y de frente, a rumbos opuestos o casi.','Caéis los dos a estribor y os pasáis babor con babor.','Con dudas, cuenta que os encontráis de frente.']
    case '15':return ['Los dos vais a motor y os cruzáis. Lo tienes por '+beside+'.',
      mine?'Se aparta quien tiene al otro por estribor: tú. Y evitas cortarle la proa.':'Se aparta quien tiene al otro por estribor: él. Tú mantienes rumbo y velocidad.']
    case '18a':return [e.channel?'Es una lancha que puede salirse del canal: no le estorbas.':'Él va a motor y tú a vela.','Se aparta el de motor: él. Tú mantienes rumbo y velocidad, sin dejar de vigilarlo.']
    case '26e':return ['Es un pesquero, pero no lleva la marca de los dos conos: no está pescando.','Cuenta como un barco a motor. Se aparta él. Tú mantienes rumbo y velocidad.']
    case '18b3':return ['Lleva dos conos unidos por la punta: está pescando.','Su aparejo no le deja maniobrar. Te apartas tú, y lejos de lo que arrastra.']
    case '18b1':return ['Lleva dos bolas en vertical: no puede gobernar.','Te apartas tú.']
    case '9a':return e.gives==='none'?['Ya vas donde toca: pegado al borde que queda a tu estribor.','El mercante tiene sitio para pasar. Mantienes rumbo y velocidad: tú por tu lado, él por el centro.']
      :['En un canal se va pegado al borde de estribor, no por el centro.','Caéis los dos a estribor y os pasáis babor con babor.']
    case '9b':return ['El mercante solo puede navegar por dentro del canal.','A vela, o con menos de 20 m, no le estorbas. Te apartas tú y cruzas cuando haya pasado.']
    case '9d':return ['Fuera del canal, a motor y por tu babor, se apartaría él.','Aquí no puede salirse del canal: no cruzas si le estorbas. Te apartas tú y esperas a que pase.']
  }
  if(e.rule==='13')return [
    mine?'Llegas por la popa del otro y le ganas: eres el barco que alcanza.':'El otro llega por tu popa y te gana: es el barco que alcanza.',
    e.craft.me==='motor'?'La regla es la misma a motor que a vela.':e.craft.them==='motor'?'Aquí no cuenta que tú vayas a vela y él a motor.':'Aquí no cuenta por qué banda recibe el viento cada uno.',
    mine?'Te apartas tú hasta haberlo adelantado del todo y quedar en franquía.':'Se aparta él. Tú mantienes rumbo y velocidad.']
  if(e.rule==='12ai')return [
    'Recibes el viento por '+names[me]+' y el otro por '+names[them]+': bandas contrarias.',
    mine?'Se aparta quien lo recibe por babor: tú.':'Se aparta quien lo recibe por babor: él. Tú mantienes rumbo y velocidad.']
  return [
    'Los dos recibís el viento por '+names[me]+': misma banda.',
    mine?'Estás a barlovento del otro, más cerca de donde nace el viento: te apartas tú.':'Estás a sotavento del otro: se aparta él, que está a barlovento. Tú mantienes rumbo y velocidad.']
}

/**
 * One sitting of a lesson: each meeting once, in a shuffled order. A wrong
 * answer comes back two meetings on, until it is right.
 */
export function sitting(lesson:CrossingLesson,random:()=>number=Math.random){
  const queue=[...lesson.cases]
  for(let i=queue.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]
  }
  const total=queue.length
  let misses=0,right=0
  return {
    get current(){return queue[0] as Case|undefined},
    get done(){return !queue.length},
    get misses(){return misses},
    get progress(){return right/total},
    /** Nothing on time out. */
    answer(said:Answer|undefined){
      const c=queue.shift()
      if(!c)return false
      const ok=said!==undefined&&encounter(c).right===said
      if(ok)right++
      else{
        misses++
        queue.splice(Math.min(2,queue.length),0,c)
      }
      return ok
    }
  }
}

// Kept on the device beside the vocabulary, in a record of its own with
// the same shape, so that an account can merge both the same way.
export type Mark={ok:number,ko:number,at:number}
export type CrossingRecord={v:1,cases:Record<string,Mark>,lessons:Partial<Record<CrossingId,{at:number,best:number}>>}
export const key='ria-per-cruces'
const count=(n:unknown)=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.floor(n):undefined
/** Reads what was saved, dropping whatever is damaged or unknown. */
export function parse(text:string|null|undefined):CrossingRecord{
  const clean:CrossingRecord={v:1,cases:{},lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const {cases:c,lessons:l}=saved as {cases?:unknown,lessons?:unknown}
  if(c&&typeof c==='object')for(const id of caseIds){
    const m=(c as Record<string,{ok?:unknown,ko?:unknown,at?:unknown}|undefined>)[id]
    const ok=count(m?.ok),ko=count(m?.ko),at=count(m?.at)
    if(ok!==undefined&&ko!==undefined&&at!==undefined)clean.cases[id]={ok,ko,at}
  }
  if(l&&typeof l==='object')for(const {id} of crossings){
    const m=(l as Record<string,{at?:unknown,best?:unknown}|undefined>)[id]
    const at=count(m?.at),best=count(m?.best)
    if(at!==undefined&&best!==undefined)clean.lessons[id]={at,best}
  }
  return clean
}
/** Joins two records, as an account will: per meeting, the most practised wins. */
export function merge(a:CrossingRecord,b:CrossingRecord):CrossingRecord{
  const out:CrossingRecord={v:1,cases:{...a.cases},lessons:{...a.lessons}}
  for(const id of caseIds){
    const x=a.cases[id],y=b.cases[id]
    if(y&&(!x||y.ok+y.ko>x.ok+x.ko||y.ok+y.ko===x.ok+x.ko&&y.at>x.at))out.cases[id]=y
  }
  for(const {id} of crossings){
    const x=a.lessons[id],y=b.lessons[id]
    if(x&&y)out.lessons[id]={at:Math.max(x.at,y.at),best:Math.min(x.best,y.best)}
    else if(y)out.lessons[id]=y
  }
  return out
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:CrossingRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  const save=()=>{try{store?.setItem(key,JSON.stringify(record))}catch{}}
  return {
    get record(){return record},
    passed:(id:CrossingId)=>!!record.lessons[id],
    best:(id:CrossingId)=>record.lessons[id]?.best,
    /** Meetings answered right at least once. */
    known:()=>caseIds.filter(id=>(record.cases[id]?.ok??0)>0).length,
    note(id:string,ok:boolean){
      const m=record.cases[id]??{ok:0,ko:0,at:0}
      record.cases[id]={ok:m.ok+(ok?1:0),ko:m.ko+(ok?0:1),at:now()}
      save()
    },
    pass(id:CrossingId,misses:number){
      record.lessons[id]={at:now(),best:Math.min(misses,record.lessons[id]?.best??misses)}
      save()
    }
  }
}
