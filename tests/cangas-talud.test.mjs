import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {positionLocal,texture,uniform,vec2} from 'three/tsl'
import {bank,salgueironBank} from '../src/cangas-talud.ts'
import {peirao} from '../src/cangas-salgueiron-site.ts'
import {spillways} from '../src/cangas-desagues.ts'
import {coastField} from '../src/height-field.ts'
import {stoneMap} from '../src/granite.ts'
import {market} from '../src/cangas.ts'

const source=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height,patches}=await coastField(await source('vigo'),await source('harbours'))
const margin=(x,z)=>Math.min(...[bank.across,bank.along].map(a=>
  a.half-Math.abs((x-bank.x)*a.x+(z-bank.z)*a.z)))

test('Salgueirón · la franja cubre el terreno expuesto desde el borde de cada salida hasta el mar',()=>{
  const mouths=spillways(height)
  assert.equal(mouths.length,2)
  for(const q of mouths){
    const edge=q.bank(0,0)/(q.bank(0,0)-q.bank(1,0))
    assert.ok(edge>1.1&&edge<1.3)
    for(const v of [-.45,0,.45])for(let i=0;i<=20;i++){
      const u=edge*i/20
      const x=q.x+q.c*u+q.s*v,z=q.z-q.s*u+q.c*v
      assert.ok(margin(x,z)>0)
      assert.ok(height(x,z)<bank.low)
      assert.ok(Math.abs(height(x,z)-Math.max(0,q.bank(u,v)))<1e-6)
    }
  }
})

test('Salgueirón · el recorte queda en la tesela del mercado de Cangas, fuera del paseo y las naves',()=>{
  const p=patches.find(q=>q.contains(market.x,market.z))
  assert.equal(p.source,'mdt')
  assert.equal(p.step,8)
  const {across:a,along:b,fade}=bank
  assert.ok(bank.low<bank.high&&bank.high<peirao.floor)
  assert.ok(margin(market.x,market.z)<-fade)
  for(const u of [-a.half-fade,a.half+fade])for(const v of [-b.half-fade,b.half+fade]){
    const x=bank.x+a.x*u+b.x*v,z=bank.z+a.z*u+b.z*v
    assert.ok(p.contains(x,z))
    const dx=x-peirao.x,dz=z-peirao.z
    assert.ok(dx*Math.cos(peirao.angle)-dz*Math.sin(peirao.angle)>peirao.face)
    const along=dx*Math.sin(peirao.angle)+dz*Math.cos(peirao.angle)
    assert.ok(along>peirao.north&&along<peirao.south)
  }
})

test('Salgueirón · la marea mueve la humedad y se conservan las dos lecturas de granito',()=>{
  const map=stoneMap(),u=positionLocal.x,v=positionLocal.z
  const fine=texture(map,vec2(u,v).div(4.7)),broad=texture(map,vec2(u.div(17),v.div(12)))
  const grit=broad.r.sub(.8),level=uniform(0)
  const rise=positionLocal.y.sub(level).add(grit.mul(.54))
  const {mask,colour,ao}=salgueironBank(fine.r,grit,rise)
  const inputs=node=>{
    const values=new Set()
    node.traverse(n=>values.add(n))
    return values
  }
  const footprint=inputs(mask),tint=inputs(colour),shade=inputs(ao)
  assert.ok(footprint.has(positionLocal)&&!footprint.has(level))
  assert.ok(shade.has(mask)&&!shade.has(level))
  assert.ok(tint.has(rise)&&tint.has(level))
  const samples=nodes=>new Set([...nodes].filter(n=>n.isTextureNode))
  assert.equal(samples(footprint).size,0)
  assert.equal(samples(shade).size,0)
  assert.deepEqual(samples(tint),new Set([fine,broad]))
})
