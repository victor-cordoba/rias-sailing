import test from 'node:test'
import assert from 'node:assert/strict'
import {press} from '../src/press.ts'

function rig(){
  const button={setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:60,top:0,bottom:32})}
  let count=0
  press(button,()=>count++)
  const at=(pointerId,clientX=30,clientY=16)=>({pointerId,clientX,clientY})
  return {button,at,count:()=>count}
}

test('Auto responde al segundo dedo, que en el móvil no genera un click',()=>{
  const {button,at,count}=rig()
  button.onpointerdown(at(7));button.onpointerup(at(7))
  assert.equal(count(),1)
})

test('Un toque con click cuenta una vez y el teclado también activa Auto',()=>{
  const {button,at,count}=rig()
  button.onpointerdown(at(1));button.onpointerup(at(1));button.onclick({detail:1})
  assert.equal(count(),1)
  button.onclick({detail:0})
  assert.equal(count(),2)
})

test('Soltar lejos o perder el dedo no cambia nada',()=>{
  const {button,at,count}=rig()
  button.onpointerdown(at(1));button.onpointerup(at(1,200,16))
  button.onpointerdown(at(2));button.onpointercancel(at(2));button.onpointerup(at(2))
  assert.equal(count(),0)
})
