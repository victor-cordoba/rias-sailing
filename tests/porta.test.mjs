import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Group} from 'three/webgpu'
import {batch} from '../src/deck.ts'
import {coastField} from '../src/height-field.ts'
import {atlantic,homeward} from '../src/guide.ts'
import {landmarks,sightline,behindLand} from '../src/landmarks.ts'
import {buildPorta,lightPorta} from '../src/porta.ts'

test('A Porta se distingue desde el Freu y queda tras la isla desde Rodas',async()=>{
  const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
  const {height,patches}=await coastField(await read('vigo'),await read('cies'))
  const target=landmarks.find(p=>p.name==='Faro da Porta')
  assert.deepEqual(target,{name:'Faro da Porta',...lightPorta})
  const {x,y,z}=target
  assert.equal(x,-15760+280*2)
  assert.equal(z,2836+346*2)
  assert.equal(patches.find(p=>p.contains(x,z))?.step,8)
  assert.ok(Math.abs(y-height(x,z)-6.28)<.01)
  const eye=point=>({...point,y:2.1})
  assert.equal(behindLand(eye(atlantic.start),target,height),true)
  for(const tour of [atlantic,homeward]){
    for(const [name,degrees,metres] of [['Entre las islas',316.6,407],['Costa de granito',36.2,474]]){
      const at=eye(tour.legs.find(p=>p.name===name))
      assert.equal(height(at.x,at.z),0)
      assert.equal(behindLand(at,target,height),false)
      const line=sightline(at,target)
      assert.ok(Math.abs(line.bearing-degrees)<.1&&Math.abs(line.range-metres)<1)
    }
  }
  const group=new Group()
  buildPorta(batch(group,.03,.78),height)
  assert.equal(group.children.length,1)
  const shape=group.children[0].geometry
  assert.ok(shape.index.count/3<1400)
  const p=shape.attributes.position
  let low=Infinity,high=-Infinity
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i),h=p.getY(i)
    assert.ok(Math.hypot(u-x,v-z)<3.4&&height(u,v)>50)
    low=Math.min(low,h)
    high=Math.max(high,h)
  }
  assert.ok(low<height(x,z)&&high>y&&high<y+1.2)
})
