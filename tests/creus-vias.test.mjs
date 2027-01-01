import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import * as W from '../src/world-creus.ts'
import {inTown,towns} from '../src/creus-pueblos-site.ts'

const far=Object.values(W).find(v=>v?.starts),b=far.bounds
const url=f=>new URL('../public/geodata/creus/'+f,import.meta.url)
const json=async f=>JSON.parse(await readFile(url(f),'utf8'))
const at=(x,z)=>x>=b.x&&x<b.x+b.width&&z>=b.z&&z<b.z+b.depth

test('Las cajas de los pueblos son las mismas en el juego y en los guiones',async()=>{
  const boxes=JSON.parse(await readFile(new URL('../scripts/mapas/frontera-cajas.json',import.meta.url),'utf8'))
  for(const [k,v] of Object.entries(towns))assert.deepEqual([...v],boxes[k],k)
  assert.ok(inTown(-10200,-15800));assert.ok(!inTown(0,0))
})
test('Cada casa está en su pueblo, tiene una altura creíble y un lado por esquina',async()=>{
  const all=await json('frontera.json')
  assert.deepEqual(Object.keys(all).sort(),Object.keys(towns).sort())
  for(const [k,list] of Object.entries(all)){
    const [x0,z0,x1,z1]=towns[k];assert.ok(list.length>90,k)
    for(const [top,roof,,,sides,p] of list){
      let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i]/5/p.length;z+=p[i+1]/5/p.length}
      assert.ok(x>x0-40&&x<x1+40&&z>z0-40&&z<z1+40,`${k} ${x} ${z}`)
      assert.ok(top>10&&top<1700&&roof>=0&&roof<=2,`${k} ${top}`)
      assert.equal(sides.length*2,p.length)
    }
  }
})
test('Las vías caben en el mapa, sin saltos y con un ancho real',async()=>{
  const tracks=await json('vias.json'),list=Array.isArray(tracks)?tracks:Object.values(tracks).flat()
  assert.ok(list.length>60)
  const gauges=new Set()
  for(const [yard,gauge,p] of list){
    assert.ok(yard===0||yard===1);gauges.add(gauge);assert.ok(gauge>1400&&gauge<1700,String(gauge))
    for(let i=0;i<p.length;i+=2)assert.ok(at(p[i]/10,p[i+1]/10))
  }
  assert.ok(gauges.size>=2,'falta el ancho ibérico o el internacional')
})
test('Lo nuevo de la frontera pesa poco',async()=>{
  let n=0;for(const f of ['frontera.json','vias.json','cerbere.bin','cerbere.webp'])n+=(await stat(url(f))).size
  assert.ok(n<320e3,String(n))
})
