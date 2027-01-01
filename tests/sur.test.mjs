import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import {annex,barbaria,casetes,clubs,hotel,mola,pier,salt,shades,sheds,stores} from '../src/sur-site.ts'

// Ses Salines, Cala Saona, Barbaria y la Mola: lo construido pisa tierra, los
// acantilados miden lo que miden y las salidas siguen a flote.
const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url)
const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'),
  await Promise.all(eivissa.crags.map(async c=>new Uint8Array(await readFile(at(c.name+'.bin'))))))
const {height}=field

test('los faros del sur están en su sitio y a su altura',()=>{
  for(const [name,site,low,high] of [['La Mola',mola,110,135],['Cap de Barbaria',barbaria,50,75]]){
    const b=eivissa.beacons.find(b=>b.name===name)
    assert.equal(b.look,'own')
    assert.ok(Math.hypot(b.x-site.x,b.z-site.z)<3,name)
    const y=height(site.x,site.z)
    assert.ok(y>low&&y<high,name+' '+y)
  }
})
test('la pared cae al mar en la Mola y en Barbaria',()=>{
  for(const [site,reach,drop] of [[mola,260,100],[barbaria,220,40]]){
    let least=Infinity
    for(let a=0;a<64;a++)least=Math.min(least,height(site.x+reach*Math.cos(a*Math.PI/32),site.z+reach*Math.sin(a*Math.PI/32)))
    assert.ok(height(site.x,site.z)-least>drop,String(least))
  }
})
test('casas, almacenes, sal y chiringuitos pisan tierra',()=>{
  const dry=(x,z,what)=>assert.ok(height(x,z)>.3,what+' '+x+' '+z+' '+height(x,z))
  for(const [name,plan] of Object.entries({hotel,annex,casetes,faro:mola.house}))for(const [x,z] of plan)dry(x,z,name)
  for(const s of stores){
    const x=s.plan.reduce((t,p)=>t+p[0],0)/s.plan.length,z=s.plan.reduce((t,p)=>t+p[1],0)/s.plan.length
    dry(x,z,'almacén')
  }
  for(const s of salt){dry(...s.a,'sal');dry(...s.b,'sal')}
  for(const c of clubs)dry(c.x,c.z,'chiringuito')
})
test('el cargadero sale de tierra y acaba en el agua',()=>{
  assert.ok(height(...pier.to)<=0,String(height(...pier.to)))
})
test('los varaderos están en la orilla y las sombrillas en la arena',()=>{
  const all=sheds(height)
  assert.ok(all.length>=20,String(all.length))
  for(const s of all)assert.ok(Math.abs(s.y)<5,JSON.stringify(s))
  const beds=shades(height)
  assert.ok(beds.length>60,String(beds.length))
  for(const s of beds)assert.ok(height(s.x,s.z)>.2)
})
test('las salidas del sur quedan a flote y lejos de la roca',()=>{
  for(const name of ['Ses Salines','Cala Saona','Faro de la Mola','Cap de Barbaria']){
    const s=eivissa.starts.find(s=>s.name===name)
    for(let r=0;r<=40;r+=10)for(let a=0;a<16;a++){
      const y=height(s.x+r*Math.cos(a*Math.PI/8),s.z+r*Math.sin(a*Math.PI/8))
      assert.ok(y<=0,name+' '+r+' '+y)
    }
  }
})
