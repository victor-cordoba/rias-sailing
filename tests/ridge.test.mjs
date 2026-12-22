import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ridgeScreen} from '../src/ridge.ts'

const eye={x:24,y:2,z:80}
const box={min:{x:5024,y:-6,z:-320},max:{x:6120,y:60,z:480}}
function wall(){
  const width=31,rows=21
  const surface=new Float32Array(width*rows).fill(-2)
  for(let j=0;j<rows;j++)surface[j*width+18]=8
  return {width,rows,surface,step:8,x0:0,z0:0}
}

test('El centro oculto no basta si hay una muesca lateral o una torre visible',()=>{
  const grid=wall()
  const hidden=ridgeScreen(grid,eye)
  assert.ok(hidden(box,0))
  grid.surface[11*grid.width+18]=0
  assert.equal(hidden(box,0),false)
  grid.surface[11*grid.width+18]=8
  assert.equal(hidden({...box,max:{...box.max,y:390}},0),false)
  assert.equal(hidden({...box,min:{...box.min,z:-4600}},0),false)
  assert.equal(hidden({...box,min:{...box.min,y:-100}},0),false)
})

test('El ojo, la cota del lote flotante y el nivel de detalle limitan la oclusión',()=>{
  const grid=wall(),hidden=ridgeScreen(grid,eye)
  assert.equal(hidden(box,0),true)
  const deck={...box,max:{...box.max,y:209.8}}
  assert.ok(hidden(deck,0))
  assert.equal(hidden(deck,1.2),false)
  assert.equal(ridgeScreen(grid,{...eye,y:7})(box,0),false)
  assert.equal(ridgeScreen({...grid,step:32},eye),undefined)
  assert.equal(ridgeScreen(grid,{...eye,x:0}),undefined)
  assert.equal(ridgeScreen(grid,{...eye,x:139}),undefined)
  assert.equal(hidden({...box,min:{...box.min,x:50}},0),false)
})
