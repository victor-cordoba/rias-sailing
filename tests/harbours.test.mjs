import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {coastField} from '../src/height-field.ts'
import {starts} from '../src/navigation.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const data=await read('harbours')
const {base,patches,height}=await coastField(await read('vigo'),data)

test('La costa local coincide con los recortes del MDT05 revisados',()=>{
  assert.equal(createHash('sha256').update(data).digest('hex'),'1def49ead584f9c13c2d1778a5546ecc1904201349ce13b02545038f60d3a38a')
  assert.deepEqual(patches.map(p=>[p.x0,p.z0,p.width,p.rows,p.step]),
    [[-1152,-896,401,257,8],[-5248,-2304,289,145,8],[4320,-6176,289,329,8]])
  assert.ok(Number.isNaN(height(-26000,0)))
  for(const {x,z,name} of starts)assert.equal(height(x,z),0,name)
})

test('Los bordes de 8 m siguen los triángulos de 32 m, incluidos los faldones',()=>{
  for(const p of patches){
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      if(i&&j&&i<p.width-1&&j<p.rows-1)continue
      const x=p.x0+i*p.step,z=p.z0+j*p.step
      assert.equal(p.sample(x,z),base.sample(x,z))
    }
  }
})

test('La carta y los contactos interpolan la diagonal de la malla local',()=>{
  for(const p of patches){
    let changed=0
    for(let j=9;j<p.rows-10;j+=2)for(let i=9;i<p.width-10;i+=2){
      const x=p.x0+i*8,z=p.z0+j*8,k=i+j*p.width,w=p.width
      const a=p.surface[k],b=p.surface[k+1],c=p.surface[k+w],d=p.surface[k+w+1]
      assert.equal(height(x+2,z+2),Math.max(0,(2*a+b+c)/4))
      assert.equal(height(x+6,z+6),Math.max(0,(b+c+2*d)/4))
      if((a>0)!==(base.sample(x,z)>0))changed++
    }
    assert.ok(changed>5)
  }
})

import {coastLight} from '../src/coast-light.ts'
test('La silueta de costa y edificios responde a la dirección del reflejo',()=>{
  const profile=coastLight((_x,z)=>z>500?100:0,[{x:0,z:-250,top:35,radius:20}])
  profile.update(0,0)
  assert.equal(profile.cover({x:1,y:0,z:0},0,0),0)
  assert.ok(profile.cover({x:0,y:.07,z:-.9975},0,-20)>0)
  assert.ok(profile.cover({x:0,y:.08,z:.9968},0,20)>0)
  assert.equal(profile.cover({x:0,y:.5,z:-.866},0,-20),0)
  profile.update(600,0)
  assert.equal(profile.cover({x:0,y:.07,z:-.9975},0,-20),0)
})
