import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {buildRande} from '../src/rande.ts'
import {halfSpan} from '../src/navigation.ts'
import {roadY} from '../src/rande-traffic.ts'

const root=buildRande(new T.Scene(),[]).structure
const pier=root.getObjectByName('Rande · hormigón de las pilas')
const shelter=pier.geometry.getAttribute('pierShelter')
test('Solo los dos travesaños, los cuatro fustes bajos y sus juntas pierden luz de cielo',()=>{
  assert.ok(shelter.isInstancedBufferAttribute)
  assert.equal(shelter.count,pier.count)
  assert.ok(pier.material.aoNode)
  const matrix=new T.Matrix4()
  const tally=[0,0,0]
  for(let i=0;i<pier.count;i++){
    pier.getMatrixAt(i,matrix)
    const [x,y,z]=new T.Vector3().setFromMatrixPosition(matrix).toArray()
    const scale=new T.Vector3().setFromMatrixScale(matrix)
    const atTower=Math.abs(Math.abs(x)-halfSpan)<.01
    const shaft=atTower&&Math.abs(Math.abs(z)-11.8)<.01&&y<44
    const beam=atTower&&Math.abs(z)<.01&&Math.abs(y-(roadY-6.08))<.01
    const kind=shelter.getX(i)
    assert.equal(kind,shaft?1:beam?2:0,'pieza '+i+' a '+[x,y,z])
    if(kind===1)assert.ok(scale.y<.1||Math.abs(scale.y-39.1)<.01)
    tally[kind]++
  }
  assert.deepEqual(tally.slice(1),[36,2])
})

test('Las defensas distantes comparten material y quedan fuera de la sombra de contacto',()=>{
  const remote=root.getObjectByName('Rande · duques de alba')
  assert.equal(remote.material,pier.material)
  const coverage=remote.geometry.getAttribute('pierShelter')
  assert.equal(coverage.count,remote.geometry.getAttribute('position').count)
  assert.ok(coverage.array.every(x=>x===0))
})
