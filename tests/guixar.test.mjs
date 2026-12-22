import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {buildGuixar,guixarFenders,guixarFrame,guixarHeight,guixarPoint} from '../src/guixar.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height,patches}=await coastField(await read('vigo'),await read('harbours'))

test('Guixar deja libre el cantil completo, los dos extremos y la maniobra del carguero',()=>{
  const {x,z,length,top}=guixarFrame
  const p=patches.find(grid=>grid.contains(x,z))
  assert.equal(p.step,8)
  const at=(u,v)=>{
    const q=guixarPoint(u,v)
    return height(q.x,q.z)
  }
  for(let u=-length/2;u<=length/2;u+=.25){
    for(const v of [-40,-12,-5,-1,0,2])assert.equal(at(u,v),0)
    assert.ok(at(u,8)>1.2)
    assert.ok(at(u,12)>3&&at(u,12)<top)
    assert.ok(at(u,140)<top)
  }
  for(const side of [-1,1]){
    // The signed skirt stays below water even at the corner of an 8 m triangle.
    for(let d=0;d<=8;d+=.25){
      const q=guixarPoint(side*(length/2+d),0)
      assert.ok(p.sample(q.x,q.z)<0)
    }
    for(const [u,v] of [[side*341,0],[0,-46],[0,146]]){
      const q=guixarPoint(u,v)
      assert.equal(guixarHeight(q.x,q.z,6),6)
    }
  }
  assert.equal(guixarHeight(x,z,-2),-2)
  assert.equal(guixarHeight(x,z,0),0)
})

test('Las defensas comparten huella con el contacto y la marea solo mueve la mancha',()=>{
  const boxes=[],beams=[]
  const put=wet=>(color,u,y,v,w,h,d,kind='box')=>boxes.push({u,y,v,w,h,d,kind,wet})
  const beam=(color,a,b,w,kind='box')=>beams.push({a,b,w,kind})
  buildGuixar({put:put(false),beam},{put:put(true)})
  for(const {u,y,v,w,h,d,wet} of boxes){
    assert.ok([u,y,v,w,h,d].every(Number.isFinite)&&w>0&&h>0&&d>0)
    if(wet)assert.ok(y+h/2<.7)
  }
  for(const {a,b,w} of beams){
    assert.ok([...a,...b,w].every(Number.isFinite)&&w>0)
    assert.ok(a.some((n,i)=>n!==b[i]))
  }
  assert.ok(boxes.length+beams.length<1350)
  assert.ok(boxes.some(b=>b.wet))
  assert.equal(guixarFenders.length,32)
  for(const {u,v,width,depth} of guixarFenders){
    assert.ok(Math.abs(u)+width/2<guixarFrame.length/2)
    assert.ok(boxes.some(b=>!b.wet&&b.u===u&&b.w===width&&b.h>3))
    const strips=boxes.filter(b=>b.kind==='fitting'&&Math.abs(b.u-u)<width/2&&b.h>3)
    assert.equal(strips.length,2)
    for(const b of strips)assert.ok(Math.abs(b.v-b.d/2-(v-depth/2))<1e-6)
  }
  assert.equal(boxes.filter(b=>b.kind==='fitting'&&b.w>.6&&b.h<.06).length,8*18)
  const cargo=boxes.filter(b=>b.kind==='cargo')
  assert.equal(cargo.length,1)
  const [load]=cargo
  assert.equal(load.u,134)
  assert.equal(load.v,-22)
  // Four tiers on the feeder plus the highest manual tide.
  assert.ok(load.y-load.h/2>8.12+3*2.64+2.59/2+1.2)
})
