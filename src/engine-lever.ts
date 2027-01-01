import {detent} from './engine.ts'
import {stamped} from './assets.ts'

// Palanca monomando sobre un deslizador de -100 (atrás) a 100 (avante). El
// deslizador sigue guardando el valor y lanzando «input»; la palanca lo mueve
// y lo dibuja. Sirve para cualquier panel: engineLever(document.querySelector('#gas')).

/** The picture: 51 frames of scripts/palanca/palanca.py, 2 degrees apart. */
const throwing=50,frames=51,columns=13,rows=4,arm=94,sight=78,tall=190
/** The finger travels a little more than the grip: finer control in harbour. */
const reach=1.3
const rad=Math.PI/180,clamp=(x:number,m=1)=>Math.max(-m,Math.min(m,x))
/** Height of the grip over the axle as the skipper sees it, in pixels of the picture. */
export const gripAt=(value:number)=>arm*Math.cos((clamp(value)*throwing-sight)*rad)
export const valueAt=(y:number)=>clamp((sight-Math.acos(clamp(y/arm))/rad)/throwing)
/** In the notch the lever stands still; beyond it, it clunks into gear. */
export const frameAt=(value:number)=>Math.round(((detent(value)?clamp(value):0)*throwing+throwing)/(2*throwing)*(frames-1))
/** One key press on the lever. It always stops at neutral before changing gear. */
export function notchBy(value:number,step:number){
  const lever=detent(value),next=clamp(lever+step)
  if(Math.abs(next)<.005||lever*next<0)return 0
  return Math.sign(next)*(.12+.88*Math.abs(next))
}

export function engineLever(input:HTMLInputElement){
  const box=document.createElement('div'),face=document.createElement('i')
  box.className='engine-lever'
  face.ariaHidden='true'
  face.style.backgroundImage=`url("${stamped(import.meta.env.BASE_URL+'palanca/palanca.webp')}")`
  input.replaceWith(box)
  box.append(input,face)
  input.step='0.1'
  input.setAttribute('aria-orientation','vertical')
  let shown=-1,grab:{finger:number,y:number,grip:number}|undefined
  function draw(){
    const frame=frameAt(+input.value/100)
    if(frame===shown)return
    shown=frame
    face.style.backgroundPosition=frame%columns/(columns-1)*100+'% '+Math.floor(frame/columns)/(rows-1)*100+'%'
  }
  function set(value:number){
    const text=String(Math.round(value*1000)/10)
    if(text!==input.value){
      input.value=text
      input.dispatchEvent(new Event('input',{bubbles:true}))
    }
    draw()
  }
  function key(e:KeyboardEvent){
    if(e.ctrlKey||e.metaKey||e.altKey)return false
    const value=+input.value/100,fine=e.shiftKey?.01:.05
    const step=({ArrowUp:fine,ArrowRight:fine,ArrowDown:-fine,ArrowLeft:-fine,PageUp:.25,PageDown:-.25} as Record<string,number>)[e.key]
    if(step){
      // Holding the key down does not run through neutral.
      if(!e.repeat||detent(value))set(notchBy(value,step))
    }else if(e.key==='n'||e.key==='N'||e.key==='0')set(0)
    else return false
    e.preventDefault()
    return true
  }
  box.addEventListener('pointerdown',e=>{
    if(grab||e.button)return
    e.preventDefault()
    grab={finger:e.pointerId,y:e.clientY,grip:gripAt(detent(+input.value/100)?+input.value/100:0)}
    box.setPointerCapture(e.pointerId)
    box.classList.add('held')
  })
  box.addEventListener('pointermove',e=>{
    if(grab?.finger!==e.pointerId)return
    const scale=tall/face.getBoundingClientRect().height/reach,low=gripAt(-1),high=gripAt(1)
    const y=grab.grip+(grab.y-e.clientY)*scale
    // Past the stop the grip waits for the finger, not for the way back.
    if(y<low||y>high)grab={...grab,y:e.clientY,grip:Math.max(low,Math.min(high,y))}
    set(valueAt(y))
  })
  // Si entra otra orden, perder el agarre sin repetir el último movimiento
  // ni emitir un input que pueda sobrescribir la nueva posición.
  function release(){
    if(!grab)return
    const id=grab.finger
    grab=undefined
    box.classList.remove('held')
    if(box.hasPointerCapture(id))box.releasePointerCapture(id)
  }
  function drop(e:PointerEvent){
    if(grab?.finger!==e.pointerId)return
    release()
    if(!detent(+input.value/100))set(0)
  }
  box.addEventListener('pointerup',drop)
  box.addEventListener('pointercancel',drop)
  box.addEventListener('lostpointercapture',drop)
  input.addEventListener('keydown',key)
  input.addEventListener('input',draw)
  draw()
  /** draw() after changing input.value by hand; key() for the keyboard of the game. */
  return {draw,key,release}
}
