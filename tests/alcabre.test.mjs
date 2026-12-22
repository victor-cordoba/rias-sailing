import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {toETRS89,grid8} from '../scripts/geo/alcabre.mjs'
import {coastField} from '../src/height-field.ts'
import {coverRows,coverStep,coverNorth,coverWest} from '../src/alcabre-cover.ts'
import {alcabreSand,alongMuseum,lantern,museumWatch,pierSlabs} from '../src/alcabre-site.ts'
import {openingView} from '../src/chart-sight.ts'
import {landmarks,sightline,behindLand} from '../src/landmarks.ts'
import {starts} from '../src/navigation.ts'

const read=(name,format)=>readFile(new URL('../'+name,import.meta.url),format)
const grid=await read('src/alcabre.b64','utf8')
const {base,height,patches}=await coastField(await read('src/vigo.b64','utf8'),grid)
const p=patches.find(p=>p.x0===-4544)
const hash=b=>createHash('sha256').update(b).digest('hex')

test('El origen de la carta se transforma al huso 29N sin trasladarlo al centro GLB',()=>{
  const [east,north]=toETRS89(0,0)
  assert.ok(Math.abs(east-522440.14)<.1&&Math.abs(north-4676903.65)<.1)
  for(const x of [p.x0,p.east])for(const z of [p.z0,p.south]){
    const [e,n]=toETRS89(x,z)
    assert.ok(e>516000&&e<532000&&n>4674000&&n<4684000)
  }
  assert.throws(()=>grid8(()=>NaN),/Fuera del MDT05/)
})

test('Las huellas identifican la malla de Alcabre sin comprimir y su tesela, independientemente de gzip',async()=>{
  const bytes=gunzipSync(Uint8Array.from(atob(grid),c=>c.charCodeAt(0)))
  assert.equal(hash(bytes),'41dc3c1d16713c174678fcc8fb77922c4a7971a044596fbb5c4068d9ad5b9a5c')
  const photo=await read('public/geodata/4-4.jpg')
  assert.equal(hash(photo),'0e60d772cc8462edf546b222045679adae74e96b862123086c74eab2f8f918e7')
  assert.ok(photo.length<240000)
  assert.equal(coverRows.length,46)
  assert.equal(coverNorth+coverStep*coverRows.length,p.south)
  assert.ok(coverRows.every(r=>/^[.Ttr]+$/.test(r)&&coverWest+coverStep*r.length===p.east))
})

test('La malla de 8 m enlaza con los cuatro lados y conserva las cotas fuera del espigón',()=>{
  assert.deepEqual([p.width,p.rows,p.step,p.peak],[189,141,8,54])
  let edited=0
  for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
    const x=p.x0+i*8,z=p.z0+j*8,k=i+j*p.width
    const d=Math.min(i,j,p.width-1-i,p.rows-1-j)
    if(!d)assert.ok(Math.abs(p.surface[k]-base.sample(x,z))<.001)
    if(d<8||!p.land[k]||p.land[k]===p.surface[k])continue
    assert.ok(p.land[k]>p.surface[k])
    assert.ok(x>=-3440&&x<=-3272&&z>=1992&&z<=2152)
    edited++
  }
  assert.equal(edited,49)
})

test('Las losas tapan la tierra. Agua al este, piedra al oeste y arena fuera del dique',()=>{
  for(const slab of pierSlabs){
    for(let u=slab.u-slab.length/2;u<=slab.u+slab.length/2;u+=.5){
      for(let v=slab.v-slab.width/2;v<=slab.v+slab.width/2;v+=.5){
        const q=alongMuseum(u,v)
        assert.ok(height(q.x,q.z)<slab.top)
        assert.equal(alcabreSand(q.x,q.z,0),0)
      }
      const q=alongMuseum(u,slab.v+slab.width/2)
      assert.equal(height(q.x,q.z),0)
    }
  }
  for(let u=23;u<118;u++){
    const q=alongMuseum(u,-7)
    assert.ok(height(q.x,q.z)>1.2)
  }
  for(const [x,z] of [[-3368,2218],[-3696,2374],[-3948,2625]]){
    assert.ok(alcabreSand(x,z,1)>.8)
    assert.equal(alcabreSand(x,z,7),0)
  }
})

test('El museo y el faro se divisan desde la nueva salida en el agua',()=>{
  const a=openingView('alcabre'),b=openingView('espigon')
  assert.equal(starts[a.place],museumWatch)
  assert.equal(a.place,b.place)
  assert.equal(landmarks[b.mark].x,lantern.x)
  assert.equal(height(museumWatch.x,museumWatch.z),0)
  const eye={...museumWatch,y:2.47}
  for(const {mark} of [a,b]){
    const {bearing,range}=sightline(eye,landmarks[mark])
    assert.ok(Math.abs(bearing-museumWatch.look)<12)
    assert.ok(range>700&&range<750)
    assert.ok(!behindLand(eye,landmarks[mark],height))
  }
})
