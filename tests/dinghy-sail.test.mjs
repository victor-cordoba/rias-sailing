import test from 'node:test'
import assert from 'node:assert/strict'
import {cuts} from '../src/player-boat.ts'
import {chord,clothOf,isLivery,liveries,lockers,sailFoot,sailLocker,sailTall} from '../src/dinghy-sail-art.ts'

test('las velas del ILCA se dibujan a la medida de su paño',()=>{
  assert.deepEqual([sailTall,sailFoot],cuts.ilca.main.slice(2,4))
  assert.equal(chord(0),0)
  assert.ok(Math.abs(chord(1)-sailFoot)<1e-9)
  for(let t=.05;t<1;t+=.05)assert.ok(chord(t)>chord(t-.05)&&chord(t)<2.9,'El paño cabe en el lienzo plano')
})
test('el pañol solo acepta velas que existen',()=>{
  assert.deepEqual(Object.keys(liveries),['leon','percebe','solpor','regata','galicia','clasica'])
  assert.ok(isLivery(sailLocker.livery))
  for(const bad of [null,'','toString','sol',3])assert.equal(isLivery(bad),false)
})
test('la vela de regata se adapta al paño de los barcos grandes',()=>{
  for(const boat of ['j80','oceanis']){
    assert.deepEqual(lockers[boat].choice,['clasica','regata'])
    for(const [cut,jib] of [[cuts[boat].main,false],[cuts[boat].jib,true]]){
      const cloth=clothOf(cut,jib)
      assert.ok(Math.abs(cloth.chord(1)-cut[3]*sailTall/cut[2])<1e-9,'El pujamen conserva su proporción')
      assert.equal(cloth.jib,jib)
    }
  }
})
