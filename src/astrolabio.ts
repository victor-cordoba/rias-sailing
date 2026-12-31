// Latitude with the mariner's astrolabe: the lessons, the swing of the
// instrument, the working and the marks. No DOM and no Three here. The sky
// comes from astrolabio-cielo.ts.
//
// Method. The astrolabe hangs plumb, so it needs no sea horizon and no
// correction for the height of the eye. The air lifts what is seen by 1 or 2
// minutes at the heights used here: that is taken off, in whole minutes.
// Checked against the celestial navigation data of the US Naval Observatory.
//   Sun on the meridian, observer north of it: latitude = 90 - height + declination
//   Pole Star: latitude = height - what she stands over the pole
import {altitude,declination,lifted,noon,overPole,type Body,type Place} from './astrolabio-cielo.ts'

export type Sight={id:string,body:Body,utc:number,at:Place,where?:string}
/** `roll`: degrees the boat leans to each side. `help`: arrows that tell where to turn. */
export type Lesson={id:string,title:string,about:string,brief:string,roll:number,help:boolean,sights:readonly Sight[],blind?:boolean}
const ria={lat:42.21,lon:-8.95}
const sun=(id:string,day:string,at:Place=ria,where?:string):Sight=>({id,body:'sol',at,where,utc:noon(Date.parse(day+'T12:00:00Z'),at)})
const pole=(id:string,when:string,at:Place=ria,where?:string):Sight=>({id,body:'polar',at,where,utc:Date.parse(when+':00Z')})
export const lessons=[
  {id:'sol-calma',title:'El Sol, en calma',about:'Mide su altura a mediodía y saca la latitud',roll:1.2,help:true,
    brief:'A mediodía el Sol llega a lo más alto del día. Con esa altura y la fecha se sabe la latitud: lo lejos que estás del ecuador.',
    sights:[sun('sol-abril','2027-04-20'),sun('sol-noviembre','2027-11-10')]},
  {id:'polar-calma',title:'La Polar, en calma',about:'De noche, su altura es casi tu latitud',roll:1.2,help:true,
    brief:'La Polar está casi encima del polo norte. Su altura sobre el horizonte es casi tu latitud: solo hay que corregir un poco.',
    sights:[pole('polar-enero','2027-01-15T21:00'),pole('polar-junio','2027-06-20T23:30')]},
  {id:'sol-marejada',title:'El Sol, con marejada',about:'El barco se balancea y el punto de luz no para',roll:7,help:false,
    brief:'Con olas, el astrolabio oscila y el punto de luz va y viene. No lo persigas: deja el agujero en la mitad de su vaivén.',
    sights:[sun('sol-agosto','2027-08-01'),sun('sol-febrero','2027-02-15')]},
  {id:'polar-marejada',title:'La Polar, con marejada',about:'Encuentra la estrella mientras todo se mueve',roll:7,help:false,
    brief:'La estrella cruza el agujero de un lado a otro. Cuenta varios vaivenes y deja el agujero en el centro.',
    sights:[pole('polar-diciembre','2027-12-05T23:00'),pole('polar-julio','2027-07-10T23:30')]},
  {id:'travesia',title:'¿Dónde estamos?',about:'Tres medidas en el Atlántico, sin saber el lugar',roll:9,help:false,blind:true,
    brief:'Llevas días sin ver tierra. Toma la altura en tres sitios, saca la latitud y descubre a la altura de qué costa navegas.',
    sights:[sun('sur-lisboa','2027-05-12',{lat:38.7,lon:-10.5},'Lisboa'),
      pole('ouessant','2027-01-28T20:30',{lat:48.45,lon:-6.5},'la isla de Ouessant, en Bretaña'),
      sun('canarias','2027-12-08',{lat:28.1,lon:-16.5},'Las Palmas de Gran Canaria')]}
] as const satisfies readonly Lesson[]
export type LessonId=typeof lessons[number]['id']

export type Facts={height:number,shift:number,air:number,latitude:number}
/** True values of a sight. `air`: what refraction adds to the height. `shift` is what has to be added at the end:
    the declination of the Sun, or minus what the star stands over the pole. */
export function facts(s:Sight):Facts{
  return {height:altitude(s.body,s.utc,s.at),shift:s.body==='sol'?declination(s.utc):-overPole(s.utc,s.at),air:lifted(s.body,s.utc,s.at),latitude:s.at.lat}
}
/** The almanac prints whole minutes. */
export const printed=(d:number)=>Math.round(d*60)/60
export const latitude=(body:Body,height:number,shift:number,air=0)=>(body==='sol'?90-(height-air):height-air)+shift
export function angle(d:number){
  const m=Math.round(Math.abs(d)*60)
  return (d<0&&m?'−':'')+Math.floor(m/60)+'° '+String(m%60).padStart(2,'0')+'′'
}

// The swing. The boat rolls about an axis below the hand; the point where
// the instrument hangs is pushed sideways, and the pendulum answers.
const g=9.81,arm=2.3,length=.3,natural=Math.sqrt(g/length),damping=.16
/** Lean of the boat in degrees. Two swells of different period, never the same twice. */
export const lean=(t:number,roll:number)=>roll*(.72*Math.sin(t*1.13)+.28*Math.sin(t*1.71+1.3))
const push=(t:number,roll:number)=>-roll*(.72*1.13**2*Math.sin(t*1.13)+.28*1.71**2*Math.sin(t*1.71+1.3))*arm/g
export function pendulum(roll:number){
  let t=0,swing=0,rate=0,spare=0
  return {
    get t(){return t},
    /** Degrees away from plumb. */
    get swing(){return swing},
    get lean(){return lean(t,roll)},
    /** Leaves it hanging from the hand, still crooked. */
    release(from=13){swing=from;rate=0},
    step(dt:number){
      spare+=Math.min(.5,Math.max(0,dt))
      const h=1/240
      while(spare>=h){
        rate+=(-(natural**2)*(swing-push(t,roll))-2*damping*natural*rate)*h
        swing+=rate*h
        t+=h
        spare-=h
      }
    }
  }
}

/** What an error of the latitude is worth. One minute of latitude is one nautical mile. */
export const miles=(found:number,real:number)=>Math.round(Math.abs(found-real)*60)
export const limit=60
export const points=(off:number)=>Math.max(0,Math.min(100,Math.round(100-(off-5)*50/(limit-5))))
export const slip=15
/** One go at a lesson. A sight that ends more than `limit` miles away is repeated. */
export function sitting(lesson:Lesson){
  const queue=[...lesson.sights],won:number[]=[]
  let slips=0,tries=0
  return {
    get current(){return queue[0] as Sight|undefined},
    get done(){return !queue.length},
    get progress(){return won.length/lesson.sights.length},
    get number(){return won.length+1},
    get score(){return won.length?Math.round(won.reduce((a,b)=>a+b,0)/won.length):0},
    /** Added when the declination or the correction was used the wrong way. */
    wrong(){slips++},
    /** Closes the sight with the latitude found. */
    close(found:number){
      const s=queue[0],off=miles(found,s.at.lat),ok=off<=limit
      // Each repeat of the same sight takes something off as well.
      const got=ok?Math.max(10,points(off)-slip*(slips+tries)):0
      if(ok){
        queue.shift()
        won.push(got)
        tries=0
      }else tries++
      slips=0
      return {off,ok,got}
    }
  }
}

// Kept on the device like the rest of the training, in a record of its own.
export type AstrolabeRecord={v:1,lessons:Partial<Record<LessonId,{at:number,best:number}>>}
export const key='ria-astrolabio'
export function parse(text:string|null|undefined):AstrolabeRecord{
  const clean:AstrolabeRecord={v:1,lessons:{}}
  let saved:unknown
  try{saved=JSON.parse(text??'')}catch{return clean}
  if(!saved||typeof saved!=='object'||(saved as {v?:unknown}).v!==1)return clean
  const l=(saved as {lessons?:unknown}).lessons
  if(l&&typeof l==='object')for(const {id} of lessons){
    const m=(l as Record<string,{at?:unknown,best?:unknown}|undefined>)[id],at=m?.at,best=m?.best
    if(typeof at==='number'&&Number.isFinite(at)&&at>=0&&typeof best==='number'&&best>=0&&best<=100)clean.lessons[id]={at,best:Math.round(best)}
  }
  return clean
}
export function merge(a:AstrolabeRecord,b:AstrolabeRecord):AstrolabeRecord{
  const out:AstrolabeRecord={v:1,lessons:{...a.lessons}}
  for(const {id} of lessons){
    const x=a.lessons[id],y=b.lessons[id]
    if(y)out.lessons[id]=x?{at:Math.max(x.at,y.at),best:Math.max(x.best,y.best)}:y
  }
  return out
}
export function progress(store:Pick<Storage,'getItem'|'setItem'>|undefined,now:()=>number=Date.now){
  let record:AstrolabeRecord
  try{record=parse(store?.getItem(key))}catch{record=parse(null)}
  return {
    get record(){return record},
    best:(id:LessonId)=>record.lessons[id]?.best,
    passed:(id:LessonId)=>!!record.lessons[id],
    pass(id:LessonId,score:number){
      record.lessons[id]={at:now(),best:Math.max(score,record.lessons[id]?.best??0)}
      try{store?.setItem(key,JSON.stringify(record))}catch{}
    }
  }
}
