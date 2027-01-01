import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import {coastStrips,rim,square} from '../src/poniente-land.ts'
import {beaches,boathouses,slips,serra,grossa} from '../src/tramuntana-site.ts'
import {beds,flats,terraced} from '../src/tramuntana-hotels.ts'
import {crowd} from '../src/beach-people.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url),bytes=async name=>new Uint8Array(await readFile(at(name)))
const relief=await bytes('relieve.bin'),patches=await readFile(at('finos.txt'),'utf8'),crags=await Promise.all(eivissa.crags.map(c=>bytes(c.name+'.bin')))
const general=await farField(relief,patches,crags)
const coasts=await Promise.all(eivissa.strips.map(async name=>({name,bytes:await bytes(name)})))
const strips=await coastStrips(coasts,general.height),land=await farField(relief,patches,crags,coasts)
const north=strips.pieces.filter(p=>p.name.startsWith('tramuntana-'))

test('La franja de tramuntana va del cap des Mossons a Cala Sant Vicent y cada pieza tiene su foto',async()=>{
  const files=new Set(await readdir(at('')))
  for(const p of north)assert.ok(files.has(p.name+'.webp'),p.name)
  assert.equal([...files].filter(f=>/^tramuntana-.*webp$/.test(f)).length,north.length)
  for(const [x,z] of [[-1000,-17180],[2620,-17890],[7530,-19860],[8055,-20070],[11000,-20860],[12358,-19660],[15900,-17250],[17248,-17742]])
    assert.ok(strips.find(x,z),x+','+z)
  for(const p of north)assert.ok(p.surface.every(Number.isFinite),p.name)
})
test('Los cuadros del norte comparten la orilla entre sí y con los de las otras franjas',()=>{
  const owner=new Map(),key=(x,z)=>x+','+z
  for(const p of strips.pieces)for(let x=p.x0+2*rim;x<p.east-2*rim;x+=square)for(let z=p.z0+2*rim;z<p.south-2*rim;z+=square)if(p.covers(x+1,z+1)){
    assert.ok(!owner.has(key(x,z)),'dos dueños en '+x+','+z);owner.set(key(x,z),p)
  }
  const read=(g,x,z)=>g.surface[Math.round((z-g.z0)/2)*g.width+Math.round((x-g.x0)/2)]
  let shared=0,joints=0
  for(const a of north)for(let x=a.x0+2*rim;x<a.east-2*rim;x+=square)for(let z=a.z0+2*rim;z<a.south-2*rim;z+=square){
    if(!a.covers(x+1,z+1))continue
    for(const [dx,dz] of [[square,0],[-square,0],[0,square],[0,-square]]){
      const b=owner.get(key(x+dx,z+dz))
      if(!b||b===a)continue
      for(let t=0;t<=square;t+=8){
        const px=dx?x+(dx>0?square:0):x+t,pz=dz?z+(dz>0?square:0):z+t
        assert.ok(Math.abs(read(a,px,pz)-read(b,px,pz))<.05,a.name+' '+b.name+' '+px+','+pz);shared++
      }
      if(!b.name.startsWith('tramuntana-'))joints++
    }
  }
  assert.ok(shared>1000,String(shared));assert.ok(joints>0,'toca la franja de poniente')
})
test('Donde acaba la franja, casa con el relieve general',()=>{
  let edges=0
  for(const p of north)for(let x=p.x0+2*rim;x<p.east-2*rim;x+=square)for(let z=p.z0+2*rim;z<p.south-2*rim;z+=square){
    if(!p.covers(x+1,z+1))continue
    for(const [out,px,pz] of [[[x-1,z+128],x,z+128],[[x+128,z-1],x+128,z],[[x+square+1,z+128],x+square-.01,z+128],[[x+128,z+square+1],x+128,z+square-.01]]){
      if(strips.find(...out))continue
      assert.ok(Math.abs(land.height(px,pz)-general.height(px,pz))<.6,p.name+' '+px+','+pz);edges++
    }
  }
  assert.ok(edges>100)
})
test('Varaderos y barcas en raíles pisan tierra y tienen el agua delante',()=>{
  const reach=(x,z,turn,far)=>{let run=0;while(run<far&&land.height(x+Math.sin(turn)*run,z+Math.cos(turn)*run)>0)run+=.5;return run}
  for(const {name,sheds} of boathouses)for(const [x,z,turn] of sheds){
    assert.ok(land.height(x,z)>.3,name+' '+x+','+z);assert.ok(reach(x,z,turn,16)<16,name+' '+x+','+z+' sin agua delante')
  }
  for(const [x,z,turn] of slips){assert.ok(land.height(x,z)>.3,x+','+z);assert.ok(reach(x,z,turn,20)<20,x+','+z+' sin agua delante')}
  for(const b of serra)assert.ok(land.height(b.x,b.z)>15)
  assert.ok(land.height(grossa.x,grossa.z)>35)
})
test('Los hoteles son plantas cerradas sobre tierra, y los de terrazas retroceden piso a piso',()=>{
  const area=p=>p.reduce((n,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return n+x*v-u*z},0)/2
  for(const [floors,plan] of flats){
    assert.ok(floors>=2&&floors<=7&&plan.length>=4&&area(plan)>60,String(plan[0]))
    const x=plan.reduce((n,p)=>n+p[0],0)/plan.length,z=plan.reduce((n,p)=>n+p[1],0)/plan.length
    assert.ok(land.height(x,z)>0,x+','+z)
  }
  for(const h of terraced)for(let i=1;i<h.floors.length;i++)assert.ok(area(h.floors[i].p)<=area(h.floors[i-1].p)+.5,h.name+' '+i)
})
test('La gente de cada playa cabe en la arena y nadie se tumba sobre una hamaca',()=>{
  for(const b of beaches){
    const {folk}=crowd(b,land.height),ashore=folk.filter(f=>!f.afloat)
    assert.ok(ashore.length>=b.people*.8,b.name+' '+ashore.length);assert.ok(folk.length-ashore.length>=b.bathers*.7,b.name+' en el agua')
    for(const f of ashore)assert.ok(land.height(f.x,f.z)>0&&beds.every(([x,z])=>Math.hypot(x-f.x,z-f.z)>2),b.name)
  }
})
