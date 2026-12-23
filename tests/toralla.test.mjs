import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {stripData} from '../scripts/geo/alcabre.mjs'
import {coastField} from '../src/height-field.ts'
import {nearSpan,onSpan,span,islandRamp,shoreRamp,torallaSand,torallaWatch,tower,westWatch} from '../src/toralla-site.ts'
import {departureProblem} from '../src/chart-travel.ts'
import {chartPlace,localName} from '../src/chart-places.ts'
import {starts} from '../src/navigation.ts'
import {openingView} from '../src/chart-sight.ts'
import {landmarks,sightline,behindLand} from '../src/landmarks.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const island=await read('toralla')
const {base,patches,height}=await coastField(await read('vigo'),island)
const p=patches.find(p=>p.contains(tower.x,tower.z))

test('El GeoTIFF usa offsets de cuatro bytes y longitudes de dos, sin concatenar franjas',()=>{
  const bytes=new Uint8Array(70000)
  const view=new DataView(bytes.buffer)
  view.setUint32(0,66781,true)
  view.setUint32(4,66213,true)
  view.setUint16(8,136,true)
  view.setUint16(10,321,true)
  const a=stripData(bytes,view,0,8,0)
  assert.equal(a.byteOffset,66781)
  assert.equal(a.length,136)
  const b=stripData(bytes,view,0,8,1)
  assert.equal(b.byteOffset,66213)
  assert.equal(b.length,321)
  view.setUint32(4,69900,true)
  assert.throws(()=>stripData(bytes,view,0,8,1),/inválida/)
})

test('Toralla · derivado MDT25 y textura de 3-4',async()=>{
  const hash=v=>createHash('sha256').update(v).digest('hex')
  const photo=await readFile(new URL('../public/geodata/3-4.bin',import.meta.url))
  assert.equal(hash(photo),'d88c0274d2df6353f4a1a8b382f60ca45f0e1ed75566bd2fd2bf1e6e21562fb0')
  assert.equal(hash(gunzipSync(Uint8Array.from(atob(island),c=>c.charCodeAt(0)))),'daa0dd4e79d533163f3dad5188d7ed5bfa27d50cdc087010083d0537f15a7fbf')
  assert.deepEqual([p.width,p.rows,p.step,p.peak],[109,157,8,18])
  assert.equal(p.land.filter(h=>h>0).length,2177)
  for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
    if(i&&j&&i<p.width-1&&j<p.rows-1)continue
    const x=p.x0+i*p.step,z=p.z0+j*p.step
    assert.equal(p.sample(x,z),base.sample(x,z))
  }
})

test('Toralla · el cuello rocoso sigue unido y la arena se limita a las calas',()=>{
  assert.ok(height(tower.x,tower.z)>=5)
  for(let z=4452;z<=4560;z++){
    const x=-5902-(z-4460)*.15
    assert.ok(height(x,z)>1.2,'Cuello sumergido en '+z)
    assert.equal(torallaSand(x,z,height(x,z)),0)
  }
  assert.ok(torallaSand(-5894,4748,2)>.9)
  assert.ok(torallaSand(-6011,4854,1.2)>.9)
  assert.equal(torallaSand(-6260,4849,2),0)
})

test('Ponte de Toralla · extremos en tierra y carta cerrada solo en el eje y sus márgenes',()=>{
  for(const side of [-1,1]){
    const end=onSpan(0,side*span.length/2)
    assert.ok(height(end.x,end.z)>0)
    const limit=span.length/2+(side<0?islandRamp:shoreRamp)
    for(let v=span.length/2;v<limit;v+=.25){
      for(const u of [-4.54,0,4.54])assert.equal(nearSpan(onSpan(u,side*v)),true)
      assert.equal(nearSpan(onSpan(4.56,side*v)),false)
    }
    assert.equal(nearSpan(onSpan(0,side*(limit+.25))),false)
    assert.equal(nearSpan(onSpan(0,side*(limit+.25)),.3),true)
    for(const level of [0,.4,.8,1.2])for(const hull of ['j80','ilca','oceanis']){
      for(let i=-116;i<=116;i+=4){
        const centre=onSpan(0,i),clear=onSpan(side*24,i)
        assert.equal(height(centre.x,centre.z),0)
        assert.match(departureProblem(centre,hull,height,level,[]),/Toralla/)
        assert.equal(departureProblem(clear,hull,height,level,[]),'')
        assert.equal(nearSpan(onSpan(side*4.54,i)),true)
        assert.equal(nearSpan(onSpan(side*4.56,i)),false)
      }
    }
  }
})

test('Carta y minimapa · una sola Toralla sobre la isla, dos salidas en agua',()=>{
  for(const mini of [true,false]){
    const places=starts.map(s=>chartPlace(s,true,mini)).filter(p=>p?.name==='Toralla')
    assert.deepEqual(places,[{name:'Toralla',x:tower.x,z:tower.z}])
  }
  for(const site of [torallaWatch,westWatch]){
    assert.equal(localName(site.name),'Toralla')
    assert.equal(height(site.x,site.z),0)
  }
})

test('Prismáticos · la torre se ve desde ambas bandas y el puente desde la oriental',()=>{
  for(const [key,site,title] of [['toralla',torallaWatch,'Torre de Toralla'],
    ['ponte-toralla',torallaWatch,'Ponte de Toralla'],['poniente',westWatch,'Torre de Toralla']]){
    const v=openingView(key)
    assert.equal(starts[v.place].name,site.name)
    const mark=landmarks[v.mark]
    assert.equal(mark.name,title)
    const eye={...site,y:2.47}
    assert.equal(behindLand(eye,mark,height),false)
    const {range,bearing}=sightline(eye,mark)
    assert.ok(range>470&&range<900)
    assert.ok(Math.abs(bearing-site.look)<34)
  }
})
