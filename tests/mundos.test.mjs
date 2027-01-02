import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {creus} from '../src/world-creus.ts'
import {eivissa} from '../src/world-eivissa.ts'
import {brava} from '../src/world-brava.ts'
import {bravasur} from '../src/world-bravasur.ts'
import {maresme} from '../src/world-maresme.ts'
import {barcelona} from '../src/world-barcelona.ts'
import {garraf} from '../src/world-garraf.ts'
import {daurada} from '../src/world-daurada.ts'
import {dauradasur} from '../src/world-dauradasur.ts'
import {delta} from '../src/world-delta.ts'
import {worldOf,world,galicia,worlds} from '../src/world.ts'
import {farField} from '../src/far-field.ts'
import {edgeObstacles,legObstacles,legsOf,mooredObstacles,moor} from '../src/far-works.ts'
import {slug} from '../src/places.ts'

const at=name=>new URL('../public/'+name,import.meta.url)

test('Sin elegir nada se navega en las Rías, y la dirección manda sobre lo guardado',()=>{
  assert.equal(world.id,'rias')
  assert.equal(galicia,true)
  assert.equal(worldOf('',null),'rias')
  assert.equal(worldOf('','creus'),'creus')
  assert.equal(worldOf('?mapa=eivissa','creus'),'eivissa')
  assert.equal(worldOf('?mapa=marte','basura'),'rias')
  assert.equal(new Set(worlds.map(w=>w.id)).size,11)
})

for(const far of [creus,eivissa,brava,bravasur,maresme,barcelona,garraf,daurada,dauradasur,delta])test('Mapa completo: '+far.name,async t=>{
  const folder='geodata/'+far.id+'/'
  const field=await farField(new Uint8Array(await readFile(at(folder+'relieve.bin'))),await readFile(at(folder+'finos.txt'),'utf8'),
    await Promise.all((far.crags??[]).map(async c=>new Uint8Array(await readFile(at(folder+c.name+'.bin'))))),
    await Promise.all((far.strips??[]).map(async name=>({name,bytes:new Uint8Array(await readFile(at(folder+name)))}))))
  const works=JSON.parse(await readFile(at(folder+'obras.json'),'utf8')),legs=legsOf(works)
  const fleet=moor(legs,far.anchorages??[],field.height,far.wind.from,far.starts)
  const obstacles=[...legObstacles(legs),...edgeObstacles(works),...mooredObstacles(fleet)]

  await t.test('El relieve cubre justo el mapa',()=>{
    const {base}=field,{x,z,width,depth}=far.bounds
    assert.deepEqual([base.x0,base.z0,base.east-base.x0,base.south-base.z0],[x,z,width,depth])
    assert.ok(width%4096===0&&depth%4096===0)
  })
  await t.test('Todas las salidas flotan, con 60 m de agua alrededor y sin nada delante',()=>{
    for(const s of far.starts){
      for(let a=0;a<360;a+=30)for(const r of [0,30,60]){
        const x=s.x+r*Math.sin(a*Math.PI/180),z=s.z-r*Math.cos(a*Math.PI/180)
        assert.equal(field.height(x,z),0,s.name)
      }
      for(const o of obstacles)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>o.radius+15,s.name+' sale encima de un obstáculo')
    }
  })
  await t.test('Cada salida arranca navegando, con 400 m libres por la proa',()=>{
    for(const s of far.starts){
      const off=Math.abs((s.course-far.wind.from+540)%360-180),a=s.course*Math.PI/180
      assert.ok(off>=50&&off<=120,s.name+' sale a '+off+'° del viento')
      for(let r=0;r<=400;r+=10)assert.equal(field.height(s.x+r*Math.sin(a),s.z-r*Math.cos(a)),0,s.name)
    }
  })
  await t.test('Cada salida está en un grupo del menú y tiene foto',async()=>{
    const listed=far.zones.flatMap(z=>z.places.map(p=>p[0])),photos=new Set(await readdir(at('ajustes/')))
    assert.deepEqual([...listed].sort(),far.starts.map(s=>s.name).sort())
    for(const s of far.starts)assert.ok(photos.has(slug(s.name)+'.webp'),s.name)
    assert.ok(photos.has('mapa-'+far.id+'.webp'))
  })
  await t.test('Cada tesela tiene su fotografía',async()=>{
    const files=new Set(await readdir(at(folder)))
    for(const name of far.tiles)assert.ok(files.has(name+'.webp'),name)
  })
  await t.test('Los faros altos se levantan en tierra',()=>{
    for(const b of far.beacons)if(b.look==='masonry'||b.look==='spiral'){
      const near=[0,20,40].some(r=>[0,60,120,180,240,300].some(a=>field.height(b.x+r*Math.cos(a),b.z+r*Math.sin(a))>0))
      assert.ok(near,b.name)
    }
  })
  await t.test('Los choques son números válidos',()=>{
    assert.ok(obstacles.length>100)
    for(const o of obstacles)assert.ok([o.x,o.z,o.radius].every(Number.isFinite)&&o.radius>0)
  })
})
