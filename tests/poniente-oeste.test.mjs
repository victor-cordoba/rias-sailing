import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import {coastStrips,rim,square} from '../src/poniente-land.ts'
import {boathouses,cubells} from '../src/poniente-site.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url),bytes=async name=>new Uint8Array(await readFile(at(name)))
const general=await farField(await bytes('relieve.bin'),await readFile(at('finos.txt'),'utf8'),await Promise.all(eivissa.crags.map(c=>bytes(c.name+'.bin'))))
const coasts=await Promise.all(['poniente.bin'].map(async name=>({name,bytes:await bytes(name)})))
const strip=await coastStrips(coasts,general.height)
const land=await farField(await bytes('relieve.bin'),await readFile(at('finos.txt'),'utf8'),await Promise.all(eivissa.crags.map(c=>bytes(c.name+'.bin'))),coasts)

test('La franja de poniente va de Santa Agnès a Es Cubells y cada pieza tiene su foto',async()=>{
  assert.ok(strip.pieces.length>=50)
  const files=new Set(await readdir(at('')))
  for(const p of strip.pieces)assert.ok(files.has(p.name+'.webp'),p.name)
  assert.equal([...files].filter(f=>/^poniente-.*webp$/.test(f)).length,strip.pieces.length)
  for(const [x,z] of [[-7350,-14300],[-9700,-10000],[-10330,-8020],[-12230,-5160],[-15060,-2250],[-16040,700],[-16020,3340],[-13560,6360]])assert.ok(strip.find(x,z),x+','+z)
  for(const p of strip.pieces)assert.ok(p.surface.every(Number.isFinite),p.name)
})
test('Dos cuadros vecinos comparten la misma orilla, sin escalón',()=>{
  let shared=0
  for(const a of strip.pieces)for(const b of strip.pieces){
    if(a===b||Math.abs(a.x0-b.x0)+Math.abs(a.z0-b.z0)>2200)continue
    for(const [dx,dz] of [[square,0],[0,square]])for(let x=a.x0+2*rim;x<a.east-2*rim;x+=square)for(let z=a.z0+2*rim;z<a.south-2*rim;z+=square){
      if(!a.covers(x+1,z+1)||!b.covers(x+dx+1,z+dz+1))continue
      for(let t=0;t<=square;t+=8){
        const px=x+dx+(dx?0:t),pz=z+dz+(dz?0:t),read=g=>g.surface[Math.round((pz-g.z0)/2)*g.width+Math.round((px-g.x0)/2)]
        assert.ok(Math.abs(read(a)-read(b))<.05,a.name+' '+b.name+' '+px+','+pz+' '+read(a)+' '+read(b));shared++
      }
    }
  }
  assert.ok(shared>1000,String(shared))
})
test('Donde acaba la franja, casa con el relieve general',()=>{
  let edges=0
  for(const p of strip.pieces)for(let x=p.x0+2*rim;x<p.east-2*rim;x+=square)for(let z=p.z0+2*rim;z<p.south-2*rim;z+=square){
    if(!p.covers(x+1,z+1))continue
    for(const [out,px,pz] of [[[x-1,z+128],x,z+128],[[x+128,z-1],x+128,z],[[x+square+1,z+128],x+square-.01,z+128],[[x+128,z+square+1],x+128,z+square-.01]]){
      if(strip.find(...out))continue
      assert.ok(Math.abs(land.height(px,pz)-general.height(px,pz))<.6,p.name+' '+px+','+pz);edges++
    }
  }
  assert.ok(edges>100)
})
test('Los varaderos pisan tierra, con el agua delante, y la iglesia está sobre el acantilado',()=>{
  for(const {name,sheds} of boathouses)for(const [x,z,turn] of sheds){
    assert.ok(land.height(x,z)>0,name+' '+x+','+z)
    let run=0
    while(run<16&&land.height(x+Math.sin(turn)*run,z+Math.cos(turn)*run)>0)run+=.5
    assert.ok(run<16,name+' '+x+','+z+' sin agua delante')
  }
  assert.ok(land.height(cubells.x,cubells.z)>90)
})
test('Con la franja, todas las salidas siguen flotando y con 400 m libres',()=>{
  for(const s of eivissa.starts){
    const a=s.course*Math.PI/180
    for(let r=0;r<=400;r+=10)assert.equal(land.height(s.x+r*Math.sin(a),s.z-r*Math.cos(a)),0,s.name)
    for(let q=0;q<360;q+=30)for(const r of [30,60])assert.equal(land.height(s.x+r*Math.sin(q*Math.PI/180),s.z-r*Math.cos(q*Math.PI/180)),0,s.name)
  }
})
test('Solo quedan abiertas las últimas piezas pedidas, y al reabrir una sale igual',async()=>{
  const [first,...others]=strip.pieces,before=first.surface,copy=before.slice()
  assert.equal(first.surface,before,'sigue abierta')
  for(const p of others)p.surface
  assert.notEqual(first.surface,before,'se cerró')
  assert.deepEqual(first.surface,copy)
  for(const p of others)p.surface
  await first.warm()
  assert.deepEqual(first.surface,copy)
  const {rough}=first
  for(let j=0;j<rough.rows;j+=5)for(let i=0;i<rough.width;i+=5)assert.equal(rough.surface[j*rough.width+i],copy[8*(j*first.width+i)])
})
