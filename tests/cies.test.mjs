import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {sandWater} from '../src/sand-water.ts'
import {coastField} from '../src/height-field.ts'
import {starts} from '../src/navigation.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const data=await read('cies')
const {height,base,patches}=await coastField(await read('vigo'),(await read('harbours'))+'\n'+data)

test('Cíes · mallas, texturas PNOA y coordenadas de llegada',async()=>{
  const meta=JSON.parse(await readFile(new URL('../public/geodata/cies.json',import.meta.url)))
  const sha=v=>createHash('sha256').update(v).digest('hex')
  assert.equal(sha(data),meta['cies.b64'].sha256)
  for(const name of ['1-3.webp','1-4.webp']){
    assert.equal(sha(await readFile(new URL('../public/geodata/'+name,import.meta.url))),meta[name].sha256)
  }
  const grids=patches.filter(p=>p.x0< -12000)
  assert.equal(grids.length,5)
  for(const p of grids){
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      if(i&&j&&i<p.width-1&&j<p.rows-1)continue
      const x=p.x0+i*p.step,z=p.z0+j*p.step
      assert.equal(p.sample(x,z),base.sample(x,z))
    }
  }
  const site=starts.find(p=>p.name==='Cíes · Rodas')
  assert.equal(height(site.x,site.z),0)
  assert.ok(grids.some(p=>p.contains(site.x,site.z)))
})

test('La franja turquesa de Rodas sigue la playa y no invade el lago ni la cara atlántica',()=>{
  const tint=sandWater(Array.from({length:201},(_,i)=>-14300+i/2))
  assert.equal(tint(-14300,2410),0)
  assert.equal(tint(-15000,2400),0)
  assert.equal(tint(-14250,1890),0)
  assert.equal(tint(-13000,2400),0)
  assert.equal(tint(-14250,2410),1)
  assert.ok(tint(-14210,2410)>tint(-14000,2410))
})
