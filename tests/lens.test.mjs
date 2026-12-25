import test from 'node:test'
import assert from 'node:assert/strict'
import {lens,powers,pinchRatio} from '../src/lens.ts'

test('Prismáticos · el aumento arranca en 3× y no sale de sus topes',()=>{
  assert.equal(lens.power,3)
  assert.equal(lens.label(),'3×')
  lens.scale(100)
  assert.equal(lens.power,powers.max)
  lens.scale(.001)
  assert.equal(lens.power,powers.min)
  lens.set(NaN)
  assert.equal(lens.power,powers.min)
  lens.set(3)
})

test('Prismáticos · los botones recorren las marcas y avisan una vez por cambio',()=>{
  const heard=[]
  lens.watch(x=>heard.push(x))
  lens.set(3)
  for(let i=0;i<8;i++)lens.step(1)
  assert.deepEqual(heard,[5,7,10,12])
  lens.set(4.5)
  assert.equal(lens.label(),'4,5×')
  lens.step(-1)
  assert.equal(lens.power,3)
  lens.set(4.5)
  lens.step(1)
  assert.equal(lens.power,5)
  for(let i=0;i<8;i++)lens.step(-1)
  assert.equal(lens.power,2)
  lens.set(11.96)
  assert.equal(lens.label(),'12×')
  lens.set(3)
})

test('Prismáticos · separar los dedos amplía y juntarlos reduce',()=>{
  assert.ok(pinchRatio(100,150)>1)
  assert.ok(pinchRatio(150,100)<1)
  assert.equal(pinchRatio(10,200),1)
  lens.set(3)
  lens.scale(pinchRatio(100,200))
  assert.equal(lens.power,6)
  lens.set(3)
})
