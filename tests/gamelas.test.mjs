import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {varadoiro} from '../src/gamelas.ts'
import {coruxoSand} from '../src/coruxo-site.ts'
import {coruxoPlots} from '../src/coruxo.ts'
import {strandMap} from '../src/strand.ts'

const read=n=>readFile(new URL('../src/'+n+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('toralla'))
const beaches=[
  ['A Fontaíña',5,-4909,4924],['O Baluarte',1,-5031,4966],['Samil',2,-3904,3411]
]
test('Gamelas · solo cargan al aproximarse y no se superponen los dos niveles',()=>{
  const group=new T.Group(),show=varadoiro(group,height)
  show(0,0,true,true)
  assert.equal(group.children.length,0)
  for(const [name,count,x,z] of beaches){
    const objects=()=>group.children.filter(o=>o.name.startsWith('Varadoiro · '+name)&&o.visible)
    for(const [d,zoom,label] of [[420,false,'perfil'],[375,true,'remos'],[100,false,'remos'],[530,false,'perfil']]){
      show(x,z-d,zoom,true)
      const visible=objects()
      assert.equal(visible.length,2)
      const model=visible.find(m=>m.name.endsWith(label))
      assert.equal(model.userData.boats,count)
      assert.ok(model.geometry.index.count/3<count*(label==='perfil'?160:2050))
      const {position,uv,color,normal}=model.geometry.attributes
      assert.ok(model.geometry.index.array.every(i=>i<position.count))
      for(const a of [position,normal,color,uv]){
        assert.equal(a.count,position.count)
        assert.ok(a.array.every(Number.isFinite))
      }
      let contact=0
      for(let i=0;i<position.count;i++){
        const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
        const ground=height(x,z)
        assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<.001)
        assert.ok(ground>1.55&&y>1.45&&y-ground>-.13)
        if(y-ground<0)contact++
      }
      assert.ok(contact>=count*4)
    }
  }
  const n=group.children.length
  show(-4909,4924,true,false)
  assert.ok(!group.children.some(m=>m.name.includes('Fontaíña')&&m.visible))
  show(-4909,4924,false,true)
  assert.equal(group.children.length,n)
  show(0,0,false,false)
  assert.ok(group.children.every(m=>!m.visible))
})
test('Varada · si no hay arena emergida se omite la barca, sin inventar un apoyo',()=>{
  for(const low of [NaN,1.4,0]){
    const g=new T.Group()
    varadoiro(g,()=>low)(-4909,4924,false,true)
    assert.equal(g.children.length,0)
  }
  const {trees,stones}=coruxoPlots(height)
  for(const [x,z] of [[-5031,4966],[-4909,4924],[-4896,4925],[-4848,4914]]){
    assert.ok(coruxoSand(x,z,height(x,z))>.44)
    assert.ok(!trees.concat(stones).some(p=>Math.hypot(p.x-x,p.z-z)<p.w*.5+2.6))
  }
})
test('Arena · textura común con grano, deriva y arribazón separados',()=>{
  const map=strandMap()
  assert.equal(strandMap(),map)
  assert.equal(map.wrapS,T.MirroredRepeatWrapping)
  assert.equal(map.wrapT,map.wrapS)
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter)
  assert.ok(map.generateMipmaps)
  const {data,width,height}=map.image
  assert.equal(data.length,width*height*4)
  let bright=0,dark=0,wrack=0
  for(let i=0;i<data.length;i+=4){
    if(data[i]<120)dark++
    if(data[i]>220)bright++
    if(data[i+2]>125)wrack++
    assert.equal(data[i+3],255)
  }
  assert.ok(dark>100&&bright>100&&wrack>100&&wrack<width*height/2)
})
