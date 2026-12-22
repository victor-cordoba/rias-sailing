import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {buildMonterreal,monterrealSand,parador,rampart} from '../src/monterreal.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))

test('Monterreal sigue el promontorio del MDT y conserva las calas laterales',()=>{
  assert.equal(parador.x,-10080)
  assert.equal(parador.z,13168)
  assert.ok(height(parador.x,parador.z)>24)
  for(const [i,p] of rampart.entries()){
    const q=rampart[(i+1)%rampart.length]
    for(let j=0;j<=64;j++){
      const t=j/64,x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t
      const y=height(x,z)
      assert.ok(y>7&&p.top+(q.top-p.top)*t>y+4)
    }
  }
  for(const [x,z] of [[-10240,13504],[-9920,13376],[-9888,13536]]){
    const y=height(x,z)
    assert.ok(y>0&&monterrealSand(x,z,y)>.7)
    assert.equal(monterrealSand(x,z,7),0)
  }
  assert.equal(monterrealSand(-9900,13160,1),0)
})

test('El arbolado y el granito quedan en tierra y dejan el club libre',()=>{
  const counts={}
  let total=0
  const area=(x,z,a)=>({
    put(color,u,y,v,w,h,d,kind='box'){
      const px=x+Math.cos(a)*u+Math.sin(a)*v,pz=z-Math.sin(a)*u+Math.cos(a)*v
      assert.ok([color,px,pz,y,w,h,d].every(Number.isFinite))
      assert.ok(w>0&&h>0&&d>0&&height(px,pz)>0)
      if(kind==='tree')assert.ok(Math.hypot(px-parador.x,pz-parador.z)>=60)
      if(kind==='rock'){
        assert.ok(px<=-10108||pz<=13055)
        const r=Math.max(w,d)*.55
        assert.ok(height(px,pz)>1.2)
        for(const sign of [-1,1]){
          assert.ok(height(px+r*sign,pz)>1.2)
          assert.ok(height(px,pz+r*sign)>1.2)
        }
      }
      counts[kind]=(counts[kind]||0)+1
      total++
    }
  })
  buildMonterreal(area,height)
  assert.ok(counts.tree>300&&counts.rock>100&&counts.ashlar>250)
  assert.ok(total<2600)
})
