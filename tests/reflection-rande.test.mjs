import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {coastLight} from '../src/coast-light.ts'

function index(profile,bearing,sine){
  const {top,layers,curve}=profile
  const row=Math.round((layers-1)*(1+curve)*sine/(sine+curve))
  return Math.round(bearing*top.length/360)+row*top.length
}

test('Rande a 042° · la cresta de 18 km no blanquea la ladera de 7 km',async()=>{
  const [base,ports]=await Promise.all(['vigo','harbours'].map(name=>
    readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')))
  const {height,peak}=await coastField(base,ports)
  const view=coastLight(height,[],peak)
  assert.ok(view.update(480,-338))
  const west=index(view,42,0),east=index(view,42.5,0)
  // The measured top changes ridge here. Retain that change for the
  // horizon, but use the closer hillside for lower reflected rays.
  assert.ok(view.range[west]<8000&&view.range[east]>17000)
  for(const sine of [0,.004,.009,.014,.017]){
    const a=view.depth[index(view,42,sine)]
    const b=view.depth[index(view,42.5,sine)]
    assert.ok(a>6000&&b>6000&&a<8000&&b<8000)
    assert.ok(Math.abs(a-b)<400)
  }
  assert.ok(view.depth[index(view,43,.02)]>16000)
  assert.ok(Number.isFinite(view.depth[index(view,43,.02)]))
  assert.equal(view.update(481,-337),false)
})

test('La fachada más cercana tapa solo su altura y cruza el norte sin costura',()=>{
  const port=[
    {x:0,z:-70,top:2.8,radius:3,color:0xab573c},
    {x:0,z:-150,top:19,radius:7,color:0x3f6ca1}
  ]
  for(const buildings of [port,[...port].reverse()]){
    const view=coastLight((_x,z)=>z< -800?180:0,buildings,180)
    view.update(0,0)
    for(const bearing of [359.5,0,.5]){
      const lower=index(view,bearing,.01),upper=index(view,bearing,.07)
      assert.equal(view.colour[lower],port[0].color)
      assert.equal(view.colour[upper],port[1].color)
      assert.equal(view.colour[index(view,bearing,.155)],0)
    }
    assert.ok(view.update(0,0,3))
    assert.equal(view.colour[index(view,0,.01)],port[1].color)
  }
})
