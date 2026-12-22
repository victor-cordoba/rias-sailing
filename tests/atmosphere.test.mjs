import test from 'node:test'
import assert from 'node:assert/strict'
import {cloudBanks,marineSky} from '../src/marine-sky.ts'
import {foamAlpha,lace} from '../src/spindrift.ts'
import * as T from 'three/webgpu'

test('Nubes · horizonte continuo al cruzar el oeste',()=>{
  for(const y of [0,.06,.12,.5,.98]){
    const x=-Math.sqrt(1-y*y)
    const a=cloudBanks(x,y,.0000001),b=cloudBanks(x,y,-.0000001)
    for(const key of ['low','high']){
      assert.ok(Math.abs(a[key]-b[key])<.0001)
      assert.ok(a[key]>=0&&a[key]<=1)
    }
  }
})

test('Luz · puesta de sol repetible y mapa único al cambiar de ambiente',()=>{
  const {dome,paint}=marineSky()
  const map=dome.material.map
  const set=evening=>paint(new T.Color(0xffb897),new T.Color(0x555b8a),
    new T.Vector3(-1,.02,0).normalize(),new T.Color(0xff9e52),.54,evening,false)
  set(true)
  const initial=map.image.data.slice()
  set(false)
  assert.notDeepEqual(map.image.data,initial)
  set(true)
  assert.equal(map,dome.material.map)
  assert.deepEqual(map.image.data,initial)
})

test('Estela · los bordes desaparecen y la espuma empalma al repetir',()=>{
  let low=1,high=0
  for(let i=0;i<80;i++){
    const t=i/80
    assert.equal(foamAlpha(0,t),0)
    assert.equal(foamAlpha(1,t),0)
    const alpha=foamAlpha(.5,t)
    assert.ok(alpha>=0&&alpha<=1)
    assert.ok(Math.abs(alpha-foamAlpha(.5,t+1))<.000001)
    low=Math.min(low,alpha);high=Math.max(high,alpha)
  }
  assert.ok(high-low>.4)
})

test('Espuma de cantil · la deriva permanece continua, con bordes invisibles',()=>{
  for(let u=0;u<=32;u++)for(let v=0;v<35;v++){
    const a=lace(u/32,v/35)
    assert.ok(a>=0&&a<=1)
    assert.ok(Math.abs(a-lace(u/32,v/35+1))<1e-6)
    if(u===0||u===32)assert.equal(a,0)
  }
})
