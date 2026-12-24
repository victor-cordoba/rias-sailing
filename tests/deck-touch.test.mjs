import test from 'node:test'
import assert from 'node:assert/strict'
import {gesture,hold,slip} from '../src/deck-touch.ts'

test('un gesto hacia arriba suelta la escota mordida',()=>{
  assert.equal(gesture(-slip-1,60,true),'free')
  assert.equal(gesture(-slip-1,900,true),'free')
})
test('tirar hacia abajo o mantener el dedo caza',()=>{
  assert.equal(gesture(slip,60,true),'haul')
  assert.equal(gesture(0,hold,false),'haul')
})
test('un roce corto todavía no decide nada',()=>{
  assert.equal(gesture(3,60,true),undefined)
})
test('una escota ya suelta no se suelta otra vez',()=>{
  assert.equal(gesture(-slip-1,60,false),undefined)
  assert.equal(gesture(-slip-1,900,false),undefined)
})
