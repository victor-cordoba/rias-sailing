import {knot,signed,type Input,type State} from './sim.ts'

// Las dos escotas del foque del J/80, una por winche. Solo existen en la
// práctica desde cubierta: en el resto del juego las lleva la tripulación.
export type Side='port'|'starboard'
export type Deck=Record<Side,number>
export const other=(side:Side):Side=>side==='port'?'starboard':'port'
export const sideName=(side:Side)=>side==='port'?'babor':'estribor'
/** The clew belongs on the side away from the wind. */
export const leeSide=(apparentAngle:number):Side=>apparentAngle>0?'port':'starboard'
const unit=(n:number)=>Math.max(0,Math.min(1,n))

/** 0 slack to 1 hard in. The last turns need the handle if the sail pulls. */
export function haul(deck:Deck,side:Side,apparentAngle:number,dt:number){
  const loaded=leeSide(apparentAngle)===side?unit((Math.abs(apparentAngle)-14)/14):0
  const rate=deck[side]<.5?.62:.62-.46*loaded
  deck[side]=unit(deck[side]+rate*dt)
}
/** Loose the turns. It runs out by itself in about half a second. */
export function runOut(deck:Deck,letGo:Record<Side,boolean>,dt:number){
  for(const side of ['port','starboard'] as const)if(letGo[side]){
    deck[side]=unit(deck[side]-dt*2.4)
    if(!deck[side])letGo[side]=false
  }
}
/** Drive kept, how loose the jib flies, and which way it pushes the bow. */
export function jibWork(deck:Deck,apparentAngle:number){
  const lee=leeSide(apparentAngle),held=deck[other(lee)]*unit(Math.abs(apparentAngle)/7)
  const set=unit(deck[lee]/.85)
  // Hauled on the windward side the sail is aback, whatever the new sheet does.
  const back=unit((held-.18)/.4)
  return {drive:(.58+.42*set*set)*(1-.5*back),loose:(1-set)*(1-back),back:back?-Math.sign(apparentAngle)*back:0}
}

export type Review={side:Side,release:'pronto'|'bien'|'tarde',haul:number,least:number,entry:number}
export function verdict(r:Review){
  const notes:string[]=[]
  if(r.release==='pronto')notes.push('Largaste pronto y el foque flameó antes de virar')
  if(r.release==='tarde')notes.push('Largaste tarde y el foque se acuarteló')
  if(r.haul>7)notes.push('Tardaste '+Math.round(r.haul)+' s en cazar la nueva escota')
  if(r.least<r.entry*.4)notes.push('Perdiste mucha velocidad')
  return {clean:!notes.length,text:notes[0]??'Virada limpia: mínima de '+(r.least/knot).toFixed(1).replace('.',',')+' kn'}
}

type Phase='gather'|'turn'|'across'|'steady'|'done'
/** Two tacks, one to each side, judged by when each sheet is worked. */
export function deckTack(){
  const score={mode:'deck' as const,best:100,done:false,hint:'',task:'',step:1}
  const reviews:Review[]=[]
  let phase:Phase='gather',side=0,entry=0,least=0,freed:number|undefined,crossed=0,hauled:number|undefined,since=-1
  function begin(){phase='gather';side=0;freed=hauled=undefined;since=-1}
  function update(s:State,c:Input){
    const deck=s.deck
    if(!deck||phase==='done')return
    const angle=signed(c.from-s.heading)
    const helm=(to:number)=>to>0?'babor':'estribor'
    if(phase==='gather'){
      const lee=leeSide(angle)
      const ready=Math.abs(angle)<72&&Math.abs(angle)>34&&s.speed>3.1*knot&&deck[lee]>.7&&deck[other(lee)]<.2
      if(ready){
        since=since<0?s.time:since
        if(s.time-since>1.5){phase='turn';side=Math.sign(angle);entry=least=s.speed}
      }else since=-1
      score.hint=(reviews.length?'Otra vez, por la otra amura':'Ciñe y coge velocidad')
      score.task=deck[other(lee)]>=.2?'Suelta la mordaza de '+sideName(other(lee)):deck[lee]<=.7?'Tira de la escota de '+sideName(lee)
        :Math.abs(angle)>=72?'Orza: caña a '+helm(-angle):Math.abs(angle)<=34?'Arriba un poco: caña a '+helm(-angle):'Mantén el rumbo'
      return
    }
    const old=leeSide(side),fresh=other(old),into=side*angle
    least=Math.min(least,s.speed)
    if(freed===undefined&&deck[old]<.4)freed=into
    if(phase==='turn'){
      entry=Math.max(entry,s.speed)
      score.hint='1 · Vira'
      score.task=into<14&&freed===undefined?'¡Suelta la mordaza de '+sideName(old)+'!':'Caña a '+helm(side)
      if(into>80||s.time-since>90&&into>30&&s.speed<1)begin()
      else if(into<-3){phase='across';crossed=s.time}
      return
    }
    if(phase==='across'){
      if(hauled===undefined&&deck[fresh]>.8)hauled=s.time-crossed
      score.hint='2 · Cambia el foque'
      score.task=freed===undefined?'¡Suelta la mordaza de '+sideName(old)+'!':hauled===undefined?'Tira de la escota de '+sideName(fresh):'Centra la caña'
      if(into>8)begin()
      else if(freed!==undefined&&hauled!==undefined){phase='steady';since=-1}
      return
    }
    score.hint='3 · Recupera velocidad'
    score.task=into>-34?'Sigue virando: caña a '+helm(side):into<-70?'Orza un poco: caña a '+helm(-angle):Math.abs(c.tiller)>.2?'Centra la caña':'Mantén el rumbo'
    if(into<-34&&into>-80&&s.speed>entry*.72&&Math.abs(c.tiller)<.25){
      since=since<0?s.time:since
      if(s.time-since>=1){
        reviews.push({side:old,release:freed!>20?'pronto':freed!<-14?'tarde':'bien',haul:hauled!,least,entry})
        score.step=reviews.length+1
        if(reviews.length===2){phase='done';score.done=true;score.hint='Las dos viradas hechas'
          score.task=reviews.map(r=>verdict(r)).find(v=>!v.clean)?.text??'✓ Dos viradas limpias'}
        else begin()
      }
    }else since=-1
  }
  return {score,reviews,update,get phase(){return phase}}
}

export const deckStart=(from:number)=>({heading:(from-50+360)%360,speed:4.2*knot,boom:-20,deck:{port:1,starboard:0} as Deck})
