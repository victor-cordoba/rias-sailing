import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {roadDistance} from '../src/approach.ts'
import {coastField} from '../src/height-field.ts'
import {readHomes} from '../src/homes.ts'
import {rande} from '../src/navigation.ts'
import {randeVillage} from '../src/rande-arbolado.ts'
import {readTrees} from '../src/real-trees.ts'
import {hillTrees,stands} from '../src/woodlots.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))
const tile=async name=>{
  const b=await readFile(new URL('../public/geodata/'+name+'-6-2.bin',import.meta.url))
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)
}
const trees=readTrees(await tile('arboles'),'6-2',height)
const homes=readHomes(await tile('casas'),'6-2')
const south=[5020,-5040,7400,-3300]
const taken=(x,z)=>x>south[0]&&x<south[2]&&z>south[1]&&z<south[3]
const before=trees.filter(p=>!taken(p.x,p.z))
const {sites,distant}=hillTrees(trees,taken,true)
const added=sites.slice(before.length)

test('Rande · las copas de Redondela dejan libres los aleros de la tesela 6-2',()=>{
  // El plano gira al mirar desde el barco. Probar su circunferencia completa
  // contra cada casa girada, con los 45 cm de vuelo del tejado de homes.ts.
  const hitsRoof=p=>homes.some(q=>{
    const x=p.x-q.x,z=p.z-q.z
    if(Math.max(Math.abs(x),Math.abs(z))>(q.w+q.d+p.w)/2+1)return false
    const c=Math.cos(q.a),s=Math.sin(q.a)
    const u=Math.max(0,Math.abs(c*x+s*z)-q.w/2-.45)
    const v=Math.max(0,Math.abs(c*z-s*x)-q.d/2-.45)
    return Math.hypot(u,v)<=p.w/2
  })
  const area=trees.filter(p=>randeVillage(p.x,p.z))
  const expected=area.filter(p=>!hitsRoof(p))
  const ids=area.filter(hitsRoof).sort((a,b)=>a.x-b.x).map(p=>p.x.toFixed(1)+','+p.z.toFixed(1))
  assert.deepEqual(added,expected,'Revisar los centros junto a los aleros\n'+ids.join(' '))
  assert.equal(area.length,714)
  assert.equal(added.length,673)
})

test('Rande · cada grupo nuevo toca el relieve y respeta el acceso de la AP-9',()=>{
  const a=rande.bearing*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  for(const {x,z,w,h,y} of added){
    const dx=x-rande.x,dz=z-rande.z
    assert.ok(roadDistance(s*dx-c*dz,c*dx+s*dz)-w/2>37)
    const ground=height(x,z)
    assert.ok(ground>7&&y<=ground&&ground-y<=h*.35+.001)
  }
  const proxy=stands(south,false,height,()=>0x344435)
  assert.ok(proxy.length>0)
  assert.ok(!proxy.some(p=>randeVillage(p.x,p.z)))
})

test('Rande · el detalle cercano mantiene el orden y la cantidad de copas lejanas',()=>{
  assert.equal(distant,Math.ceil(before.length/2))
  assert.deepEqual(sites.slice(0,before.length),before)
  assert.equal(new Set(sites).size,sites.length)
  assert.deepEqual(hillTrees(trees,taken,false).sites,before)
  assert.deepEqual(hillTrees(trees,()=>false,true).sites,trees)
})
