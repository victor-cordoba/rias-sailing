import test from 'node:test'
import assert from 'node:assert/strict'
import {placeNames} from '../src/chart-labels.ts'

test('Los rótulos de Rande y San Simón no se pisan ni ocultan el barco en horizontal',()=>{
  const towns=[{x:420,y:39,name:'Puente de Rande',width:119},{x:435,y:26,name:'San Simón',width:82}]
  const boat={x:350,y:62,rx:16,ry:16}
  const labels=placeNames(690,125,towns,[boat])
  assert.equal(labels.length,2)
  const [a,b]=labels
  assert.ok(Math.abs(a.cx-b.cx)>(a.width+b.width)/2||Math.abs(a.cy-b.cy)>18)
  for(const {cx,cy,width} of labels){
    assert.ok(cx-width/2>=0&&cx+width/2<=690&&cy>=9&&cy<=116)
    assert.ok(Math.abs(boat.x-cx)>boat.rx+width/2||Math.abs(boat.y-cy)>boat.ry+9)
  }
})

test('Se ocultan las etiquetas sin espacio y las que están fuera de la carta',()=>{
  const town={x:55,y:61,width:111,name:'Náutico'}
  assert.deepEqual(placeNames(100,130,[town],[]),[])
  assert.deepEqual(placeNames(740,340,[{...town,x:-2}],[]),[])
  assert.deepEqual(placeNames(740,340,[town],[{x:90,y:51,rx:120,ry:90}]),[])
})
