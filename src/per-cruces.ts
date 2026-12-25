// PER training, second part: who keeps clear when two sailing boats meet.
// The rules are 12, 13, 16 and 17 of the collision regulations (RIPA), in
// the consolidated text of the BOE, BOE-A-1977-15605, read on 25 December
// 2026. They belong to «Unidad teórica 6, 6.2 Reglas de rumbo y gobierno»
// of the PER syllabus in annex II of Real Decreto 875/2014. The quotes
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

export type RuleId='12ai'|'12aii'|'13'
export const rules:Record<RuleId|'16'|'17',{cite:string,text:string}>={
  '12ai':{cite:'Regla 12 a) i)',text:'cuando cada uno de ellos reciba el viento por bandas contrarias, el que lo reciba por babor se mantendrá apartado de la derrota del otro'},
  '12aii':{cite:'Regla 12 a) ii)',text:'cuando ambos reciban el viento por la misma banda, el buque que esté a barlovento se mantendrá apartado de la derrota del que esté a sotavento'},
  '13':{cite:'Regla 13 a)',text:'No obstante lo dispuesto en las Reglas de la Parte B, secciones I y II, todo buque que alcance a otro se mantendrá apartado de la derrota del buque alcanzado'},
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
/** Which of two sailing boats keeps clear, and under which rule. */
export function verdict(from:number,me:Pose,them:Pose):{rule:RuleId,gives:'me'|'them'}{
  if(overtakes(me,them))return {rule:'13',gives:'me'}
  if(overtakes(them,me))return {rule:'13',gives:'them'}
  const mine=tack(from,me.heading),theirs=tack(from,them.heading)
  if(mine!==theirs)return {rule:'12ai',gives:mine<0?'me':'them'}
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

export type Case={id:string,from:number,
  /** Wind angle and speed of each boat. The other may meet a little late. */
  me:{angle:number,speed:number},them:{angle:number,speed:number}}
const one=(id:string,from:number,a:number,v:number,b:number,w:number):Case=>({id,from,me:{angle:a,speed:v},them:{angle:b,speed:w}})
export type CrossingLesson={id:string,title:string,about:string,
  /** What to know before the first meeting. */
  brief:string,rule:RuleId,cases:readonly Case[]}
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
      one('alcanzo-estribor',200,165,4.3,-175,2.3),one('me-alcanzan-babor',25,-175,2.3,165,4.3)]}
] as const satisfies readonly CrossingLesson[]
export type CrossingId=typeof crossings[number]['id']
export const crossingOf=(id:CrossingId):CrossingLesson=>crossings.find(l=>l.id===id)!
export const caseIds=crossings.flatMap(l=>l.cases.map(c=>c.id))

type Way='steady'|'turn+'|'turn-'|'slow'
const turnTime=3,turnBy=45
const ease=(u:number)=>{const k=clamp(u,0,1);return k*k*(3-2*k)}
/** A boat that holds her course until `at`, and then acts in one way. */
function track(start:Pose,way:Way,at:number){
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
      heading=start.heading+(way==='turn+'?turnBy:way==='turn-'?-turnBy:0)*k
      speed=start.speed*(way==='slow'?1-.72*k:1)
      const v=ahead(heading)
      x+=v.x*speed*dt;z+=v.z*speed*dt
    }
    return {x,z,heading:wrap(heading),speed}
  }
}
const nearest=(a:(t:number)=>Pose,b:(t:number)=>Pose,from:number,to:number)=>{
  let least=Infinity,when=from
  for(let t=from;t<=to;t+=.25){
    const p=a(t),q=b(t),d=Math.hypot(p.x-q.x,p.z-q.z)
    if(d<least){least=d;when=t}
  }
  return {least,when}
}

/**
 * One meeting. Both boats hold their course towards the same point; from
 * `act` on, the one that must keep clear does so, early and plainly.
 */
export function encounter(c:Case){
  const mine=wrap(c.from-c.me.angle),theirs=wrap(c.from-c.them.angle)
  const me:Pose={x:0,z:0,heading:mine,speed:c.me.speed}
  const u=ahead(mine),w=ahead(theirs)
  const cx=u.x*c.me.speed*meeting,cz=u.z*c.me.speed*meeting
  const them:Pose={x:cx-w.x*c.them.speed*meeting,z:cz-w.z*c.them.speed*meeting,heading:theirs,speed:c.them.speed}
  const call=verdict(c.from,me,them)
  const giver=call.gives==='me'?me:them,holder=call.gives==='me'?them:me
  const held=track(holder,'steady',0)
  /** How the boat that keeps clear does it when she acts at `at`. */
  function manoeuvre(at:number){
    const ways=(['turn+','turn-','slow'] as const).flatMap(way=>{
      // She neither tacks nor gybes to keep clear: the sails stay as set.
      const a=Math.abs(windAngle(c.from,giver.heading+(way==='turn+'?turnBy:way==='turn-'?-turnBy:0)))
      if(way!=='slow'&&(a<42||a>172||tack(c.from,giver.heading)!==tack(c.from,giver.heading+(way==='turn+'?turnBy:-turnBy))))return []
      const path=track(giver,way,at),{least,when}=nearest(path,held,at,at+aftermath+14)
      const g=path(when),h=held(when),bow=ahead(h.heading)
      // Passing astern of the other is the seamanlike way.
      const astern=(g.x-h.x)*bow.x+(g.z-h.z)*bow.z<0
      // and a plain change of course is easier to read than a loss of way.
      const luffs=way!=='slow'&&a<Math.abs(windAngle(c.from,giver.heading))
      return [{way,luffs,path,least,score:least<18?least-100:Math.min(least,40)+(astern&&call.rule!=='13'?12:0)+(way==='slow'?0:10)}]
    })
    return ways.sort((a,b)=>b.score-a.score)[0]
  }
  return {
    case:c,from:c.from,...call,
    tacks:{me:tack(c.from,mine),them:tack(c.from,theirs)},
    start:{me,them},
    /** How close they would come if nobody did anything. */
    risk:nearest(track(me,'steady',0),track(them,'steady',0),0,meeting+6).least,
    manoeuvre,
    /** Both boats at `t`, with the keeping clear begun at `act` if given. */
    at(t:number,act?:number){
      const moved=act===undefined?track(giver,'steady',0):manoeuvre(act).path
      const g=moved(t),h=held(t)
      return call.gives==='me'?{me:g,them:h}:{me:h,them:g}
    }
  }
}
export type Encounter=ReturnType<typeof encounter>

const names:Record<Side,string>={1:'estribor','-1':'babor'}
/** Why, in the order a sailor checks it. Plain words, then the rule. */
export function reasons(e:Encounter):string[]{
  const {me,them}=e.tacks,mine=e.gives==='me'
  if(e.rule==='13')return [
    mine?'Llegas por la popa del otro y le ganas: eres el barco que alcanza.':'El otro llega por tu popa y te gana: es el barco que alcanza.',
    'Aquí no cuenta por qué banda recibe el viento cada uno.',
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
    /** `gives` is the answer: whether the player keeps clear. Nothing on time out. */
    answer(gives:boolean|undefined){
      const c=queue.shift()
      if(!c)return false
      const ok=gives!==undefined&&(encounter(c).gives==='me')===gives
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
