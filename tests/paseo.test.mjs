import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {coastField} from '../src/height-field.ts'
import {paseoEdge,paseoGrids,paseoLevel,paseoShore,paseoWalk} from '../src/paseo-site.ts'
import {paseoRows,stations} from '../src/paseo.ts'
import {terrace} from '../src/homes.ts'
const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {patches,height}=await coastField(await read('vigo'),await read('harbours'))
const grids=patches.filter(p=>p.source==='paseo')

test('El paseo de Baiona es llano tras el muro y no asoma tierra delante',()=>{
  for(const p of stations(paseoWalk,5)){
    const l=Math.hypot(p.nx,p.nz),at=u=>height(p.x+p.nx/l*u,p.z+p.nz/l*u)
    if(paseoEdge(p.x,p.z).past||p.s<20)continue
    assert.ok(at(17)<=paseoLevel&&at(17)>paseoLevel-1.4,`calzada ${p.x} ${p.z} ${at(17)}`)
  }
  for(const p of stations(paseoShore,5)){
    const l=Math.hypot(p.nx,p.nz)
    assert.ok(height(p.x-p.nx/l*2,p.z-p.nz/l*2)<.6,`orilla ${p.x} ${p.z}`)
  }
})

test('Las tres mallas del paseo casan punto por punto en sus juntas',()=>{
  assert.equal(grids.length,paseoGrids.length)
  let shared=0
  for(const a of grids)for(const b of grids)if(a!==b)for(let j=0,k=0;j<a.rows;j++)for(let i=0;i<a.width;i++,k++){
    const x=a.x0+i*8,z=a.z0+j*8
    if(x<b.x0||x>b.east||z<b.z0||z>b.south)continue
    const here=a.surface[k],there=b.sample(x,z)
    // One blend ends under two metres of water, out of sight.
    assert.ok(Math.abs(here-there)<1e-4||here< -1.7&&there< -1.7,`${x} ${z}`)
    shared++
  }
  assert.ok(shared>50)
})

test('Árboles, coches y casas del paseo quedan en tierra y conservan la planta',()=>{
  const {trees,cars}=paseoRows()
  assert.ok(trees.length>60&&cars.length>40)
  for(const p of [...trees,...cars])assert.ok(paseoEdge(p.x,p.z,paseoWalk).inland>4)
  const block={x:-9900,z:13900,w:42,d:26,a:.6,h:9,roof:[90,90,90]},houses=terrace(block)
  assert.equal(houses.length,8)
  assert.ok(Math.abs(houses.reduce((s,p)=>s+p.w*p.d,0)-42*26)<1e-6)
  assert.deepEqual(terrace({...block,x:0}),[{...block,x:0}])
})
