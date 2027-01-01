import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import * as T from 'three/webgpu'
import {coastField,decode} from '../src/height-field.ts'
import {randeWater} from '../src/rande-relieve.ts'
import {buildRande} from '../src/rande.ts'
import {contact,findContact} from '../src/navigation.ts'
import {departureProblem} from '../src/chart-travel.ts'
import {start} from '../src/sim.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const [vigo,harbours]=await Promise.all(['vigo','harbours'].map(read))
const [coarse,detail,field]=await Promise.all([
  decode(vigo),decode(harbours.trim().split(/\s+/)[2]),coastField(vigo,harbours)
])
const fine=field.patches.find(p=>p.x0===4320)
const objects=[],bridge=buildRande(new T.Scene(),objects).structure
const point=(u,v)=>bridge.localToWorld(new T.Vector3(u,0,v))
const before=(x,z)=>Math.max(0,detail.sample(x,z))
const after=field.height
const index=(g,x,z)=>(z-g.z0)/g.step*g.width+(x-g.x0)/g.step

// Detectar la mancha desde un nodo común a las dos mallas originales.
// La comprobación es independiente de las filas escritas en rande-relieve.
function component(g){
  const w=g.width,keys=new Set([index(g,5600,-5120)])
  for(const k of keys)for(const d of [-1,1,w,-w,w-1,1-w]){
    if(g.land[k+d]>0)keys.add(k+d)
  }
  return keys
}
const copy=g=>({...g,surface:g.surface.slice(),land:g.land.slice()})

test('Domaio · solo cambian 23 vértices de 8 m y tres de 32 m, sin tocar las cotas de origen',()=>{
  const base=copy(coarse),patch=copy(detail)
  randeWater(base,[patch])
  randeWater(base,[patch])
  for(const [raw,masked,game,count,peak] of [[coarse,base,field.base,3,2],[detail,patch,fine,23,7]]){
    const keys=component(raw)
    assert.equal(keys.size,count)
    assert.equal(Math.max(...Array.from(keys,k=>raw.land[k])),peak)
    assert.deepEqual(masked.land,raw.land)
    assert.deepEqual(game.land,raw.land)
    const expected=raw.surface.slice()
    for(const k of keys){
      expected[k]=-2
      assert.equal(game.surface[k],-2)
    }
    assert.deepEqual(masked.surface,expected)
  }
  const baseOnly=copy(coarse)
  randeWater(baseOnly,[])
  assert.deepEqual(baseOnly.surface,base.surface)
})

test('Domaio · una cota distinta o una unión a tierra conservan ambas superficies completas',()=>{
  for(const [which,x,z] of [[0,5600,-5120],[1,5592,-5112],[1,5624,-5112]]){
    const pair=[copy(coarse),copy(detail)],g=pair[which]
    const k=index(g,x,z)
    g.land[k]=g.surface[k]=g.land[k]+1
    const snapshots=pair.map(copy)
    randeWater(pair[0],[pair[1]])
    for(let i=0;i<2;i++){
      assert.deepEqual(pair[i].surface,snapshots[i].surface)
      assert.deepEqual(pair[i].land,snapshots[i].land)
    }
  }
})

test('Rande · la carta y el casco dejan pasar entre la pila y la defensa este con las dos mareas',()=>{
  const gap=point(-175,-30)
  assert.ok(Math.abs(before(gap.x,gap.z)-3.3361158)<.0001)
  assert.equal(after(gap.x,gap.z),0)
  for(const id of ['j80','oceanis'])for(const level of [0,1.2]){
    const boat=start(id)
    assert.ok(departureProblem(gap,id,before,level,objects))
    assert.equal(departureProblem(gap,id,after,level,objects),'')
    for(const heading of [95,275]){
      const check=(p,h)=>contact({...boat,heading,x:p.x,z:p.z},h,objects,level)
      assert.equal(check(gap,before),'Encallado')
      assert.equal(check(gap,after),'')
      for(const x of [-200,200]){
        assert.equal(check(point(x,0),after),'Colisión')
        for(const z of [-28,27])assert.equal(check(point(x,z),after),'')
      }
      const defences=objects.filter(o=>o.hull)
      assert.equal(defences.length,4)
      for(const d of defences)assert.equal(check(d,after),'Colisión')
    }
  }
})

test('Rande · el barrido en ambos sentidos conserva las colisiones del Oceanis con la defensa noroeste',()=>{
  const west=objects.find(o=>o.hull&&o.x<bridge.position.x&&o.z<bridge.position.z)
  assert.ok(west)
  for(const id of ['j80','oceanis'])for(const heading of [95,275]){
    const boat=start(id),hits=[]
    let cleared=0,centre=0
    for(let u=-175;u<=175;u+=2.5)for(let v=-30;v<=30;v+=2.5){
      const {x,z}=point(u,v),pose={...boat,x,z,heading}
      const initial=findContact(pose,before,objects)
      const current=findContact(pose,after,objects)
      assert.equal(after(x,z),0)
      if(initial?.reason==='Encallado'){
        assert.equal(current,undefined)
        cleared++
      }else assert.equal(initial?.reason,current?.reason)
      if(current){
        assert.equal(current.reason,'Colisión')
        assert.equal(current.object,west)
        hits.push([u,v])
      }
      if(u>=-150){
        assert.equal(initial,undefined)
        assert.equal(current,undefined)
        centre++
      }
    }
    assert.equal(centre,3275)
    assert.equal(cleared,id==='j80'?63:65)
    assert.deepEqual(hits,id==='j80'?[]:heading===95?[[-175,30],[-172.5,30]]:[[-175,30]])
  }
})
