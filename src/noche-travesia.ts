// A short passage at night, sailed for real: find a lighthouse, enter
// between two lateral buoys, pass a south cardinal on its safe side, keep
// clear of a trawler and finish at a safe water mark. The marks are practice
// marks of the game, not the real buoyage of the ría.
import {turnWords} from './overboard.ts'
import {riaBeacons as beacons} from './beacons.ts'
import {rad,signed,type Input,type State} from './sim.ts'
import type {MarkKind,ShipKind} from './noche.ts'

export type PlacedMark={kind:MarkKind,x:number,z:number}
export type PlacedShip={kind:ShipKind,x:number,z:number,heading:number,speed:number}
const origin={x:-1900,z:-1800}
const guide=beacons.find(b=>b.name==='A Guía')!
export const passageStart=()=>({x:origin.x,z:origin.z,heading:125,speed:2.4,boom:-44})
const at=(x:number,z:number)=>({x:origin.x+x,z:origin.z+z})
export const passageMarks:readonly PlacedMark[]=[
  {kind:'babor',...at(300,-24)},{kind:'estribor',...at(300,30)},
  {kind:'sur',...at(530,6)},{kind:'aguas',...at(1080,110)}]
const cardinal=passageMarks[2],finish=passageMarks[3]
/** Where the trawler's track crosses the way to the last mark. */
const crossing=origin.x+800
export const clearance=60,reach=40
export type Check={name:string,ok:boolean,note:string}

export function nightPassage(){
  const score={mode:'noche' as const,best:100,done:false,hint:'',task:'',step:1}
  const checks:Check[]=[]
  let leg=0,since=0,held=-1,begun=false,near=Infinity
  let ship:PlacedShip|undefined
  const next=(s:State,name:string,ok:boolean,note:string)=>{
    checks.push({name,ok,note})
    leg++
    score.step=leg+1
    since=s.time
    held=-1
  }
  const bearing=(s:State,p:{x:number,z:number})=>signed(Math.atan2(p.x-s.x,s.z-p.z)/rad-s.heading)
  const range=(s:State,p:{x:number,z:number})=>Math.hypot(p.x-s.x,p.z-s.z)
  /** The order that turns the boat towards a point, or nothing if on course. */
  const towards=(s:State,p:{x:number,z:number},room=7)=>{
    const b=bearing(s,p)
    return Math.abs(b)<=room?'':'Lleva la proa a '+(b>0?'estribor':'babor')+': '+turnWords(s,b)
  }
  function update(s:State,c:Input){
    if(score.done)return
    if(!begun){begun=true;since=s.time}
    const waited=s.time-since,rudder=Math.abs(c.tiller)>.15
    // The last answer stays on screen for a moment.
    const last=checks.at(-1),told=last&&waited<6?(last.ok?'✓ ':'✗ ')+last.note:''
    if(leg===0){
      score.hint='1 · Busca el faro de A Guía'
      const order=towards(s,guide)
      score.task=waited<18?'Blanco: 2 ocultaciones, luego 1, cada 20 s':order||(rudder?'Centra la caña':'Eso es. Mantén la proa en él')
      if(order||rudder)held=-1
      else if(held<0)held=s.time
      else if(s.time-held>4)next(s,'Faro de A Guía',true,'Tienes A Guía por la proa')
    }else if(leg===1){
      score.hint='2 · Una roja y una verde'
      const middle={x:passageMarks[0].x+14,z:(passageMarks[0].z+passageMarks[1].z)/2}
      score.task=told||(waited<20?'Entras a puerto: pasa entre las dos':towards(s,middle,6)||'Roja por babor, verde por estribor')
      if(s.x>passageMarks[0].x){
        const ok=s.z>passageMarks[0].z&&s.z<passageMarks[1].z
        next(s,'Canal de entrada',ok,ok?'Roja a babor y verde a estribor':'Has pasado por fuera del canal')
      }
    }else if(leg===2){
      score.hint='3 · Blanca: 6 centelleos y 1 largo'
      const pass={x:cardinal.x+10,z:cardinal.z+32}
      score.task=told||(waited<22?'¿Qué cardinal es? Pásala por su lado bueno':towards(s,pass,6)||'Cardinal sur: déjala por babor')
      if(s.x>cardinal.x){
        const ok=s.z>cardinal.z+3
        next(s,'Cardinal sur',ok,ok?'Pasas por el sur: agua buena':'Era una cardinal sur: se pasa por su sur')
        // Set her going so that nobody turning means a close meeting.
        const slant=Math.max(-35,Math.min(35,signed(s.heading-90)))*rad,speed=1.6
        const eta=(crossing-s.x)/Math.max(1.2,s.speed*Math.cos(slant))
        ship={kind:'arrastre',x:crossing,z:s.z+(crossing-s.x)*Math.tan(slant)+speed*eta,heading:0,speed}
      }
    }else if(leg===3&&ship){
      const d=range(s,ship)
      near=Math.min(near,d)
      const astern={x:ship.x,z:ship.z+95}
      score.hint='4 · Verde sobre blanca, y una roja'
      score.task=told||(waited<20?'Míralo con los prismáticos. Pasa a más de '+clearance+' m':
        s.x<ship.x-10?towards(s,astern,8)||'Arrastra: pásale lejos por la popa · '+Math.round(d)+' m':'Déjalo atrás · '+Math.round(d)+' m')
      if(s.x>ship.x+25||s.x>ship.x-10&&d>clearance+60){
        const ok=near>=clearance
        next(s,'Arrastrero',ok,(ok?'Bien apartado: a ':'Demasiado cerca: a ')+Math.round(near)+' m')
      }
    }else{
      const d=range(s,finish)
      score.hint='5 · Blanca, 1 destello largo'
      score.task=told||(waited<14?'Cada 10 s: aguas navegables. Llega a ella':towards(s,finish)||'A '+Math.round(d)+' m. Acércate a menos de '+reach)
      if(d<reach){
        next(s,'Aguas navegables',true,'Has llegado')
        score.done=true
        score.hint='Travesía hecha'
        score.task='✓ Has llegado de noche'
      }
    }
    // Well off the way, or sailing back, any order starts by returning.
    if(!score.done&&leg&&(Math.abs(s.z-origin.z)>330||s.x<origin.x-150)){
      const goal=leg===1?passageMarks[1]:leg===2?cardinal:finish
      score.task='Te alejas. '+(towards(s,goal,12)||'Sigue así')
    }
    // Missing the gate of a leg to one side never leaves the boat stuck.
    if(ship){
      ship.x+=Math.sin(ship.heading*rad)*ship.speed/60
      ship.z-=Math.cos(ship.heading*rad)*ship.speed/60
    }
  }
  return {score,update,checks,marks:passageMarks,
    get ship(){return ship},get misses(){return checks.filter(k=>!k.ok).length}}
}
export type NightPassage=ReturnType<typeof nightPassage>
