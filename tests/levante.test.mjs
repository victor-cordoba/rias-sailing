import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import {coastStrips,rim,square} from '../src/poniente-land.ts'
import {crowd} from '../src/beach-people.ts'
import {beaches,coves,llauts,quays,venues} from '../src/levante-site.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url),bytes=async name=>new Uint8Array(await readFile(at(name)))
const relief=await bytes('relieve.bin'),fine=await readFile(at('finos.txt'),'utf8'),crags=await Promise.all(eivissa.crags.map(c=>bytes(c.name+'.bin')))
const coasts=await Promise.all(eivissa.strips.map(async name=>({name,bytes:await bytes(name)})))
const general=await farField(relief,fine,crags),strip=await coastStrips(coasts,general.height),land=await farField(relief,fine,crags,coasts)
const own=strip.pieces.filter(p=>/^(levante|migjorn)-/.test(p.name))

test('El este y el sur tienen su relieve de 2 m, y cada pieza su foto',async()=>{
  const files=(await readdir(at(''))).filter(f=>/^(levante|migjorn)-.*webp$/.test(f)).sort()
  assert.deepEqual(files,own.map(p=>p.name+'.webp').sort())
  for(const [x,z] of [[15870,-14840],[17250,-12780],[16140,-11610],[15110,-10640],[9500,-3670],[-9075,5940],[-8030,5820],[-6495,5715]])assert.ok(strip.find(x,z),x+','+z)
  for(const p of own)assert.ok(p.surface.every(Number.isFinite),p.name)
})
test('Las franjas casan entre ellas y con el relieve general',()=>{
  let shared=0,edges=0
  const read=(g,x,z)=>g.surface[Math.round((z-g.z0)/2)*g.width+Math.round((x-g.x0)/2)]
  for(const a of own)for(let x=a.x0+2*rim;x<a.east-2*rim;x+=square)for(let z=a.z0+2*rim;z<a.south-2*rim;z+=square){
    if(!a.covers(x+1,z+1))continue
    for(const [dx,dz] of [[square,0],[0,square],[-square,0],[0,-square]]){
      const b=strip.find(x+dx+1,z+dz+1),ex=dx>0?x+square:x,ez=dz>0?z+square:z
      if(b===a)continue
      if(!b){
        const px=dx>0?ex-.01:dx<0?ex:x+128,pz=dz>0?ez-.01:dz<0?ez:z+128
        assert.ok(Math.abs(land.height(px,pz)-general.height(px,pz))<.6,a.name+' '+px+','+pz);edges++
        continue
      }
      for(let t=0;t<=square;t+=16){
        const px=dx?ex:x+t,pz=dz?ez:z+t
        assert.ok(Math.abs(read(a,px,pz)-read(b,px,pz))<.05,a.name+' '+b.name+' '+px+','+pz);shared++
      }
    }
  }
  assert.ok(shared>500&&edges>100,shared+' '+edges)
})
test('Varaderos, casas y terrazas pisan tierra; los llaüts y los muelles, agua',()=>{
  for(const {name,sheds} of coves)for(const [x,z,turn] of sheds){
    assert.ok(land.height(x,z)>0,name+' '+x+','+z)
    let run=0
    while(run<16&&land.height(x+Math.sin(turn)*run,z+Math.cos(turn)*run)>0)run+=.5
    assert.ok(run<16,name+' '+x+','+z+' sin agua delante')
  }
  for(const {name,parts} of venues)for(const p of parts)if(p.is==='house')assert.ok(land.height(p.x,p.z)>0,name+' '+p.x+','+p.z)
  for(const b of llauts)assert.equal(land.height(b.x,b.z),0,'barco '+b.x+','+b.z)
  for(const q of quays)if(!q.a)assert.ok(q.p.some((v,i)=>i%2===0&&land.height(v,q.p[i+1])===0),'muelle '+q.p)
})
test('Las salidas nuevas flotan, con 400 m libres y lejos de los barcos fondeados',()=>{
  for(const name of ['Es Figueral','Pou des Lleó','Cala Llonga','Es Jondal','Sa Caleta']){
    const s=eivissa.starts.find(s=>s.name===name),a=s.course*Math.PI/180
    for(let r=0;r<=400;r+=10)assert.equal(land.height(s.x+r*Math.sin(a),s.z-r*Math.cos(a)),0,name)
    for(let q=0;q<360;q+=30)assert.equal(land.height(s.x+60*Math.sin(q*Math.PI/180),s.z-60*Math.cos(q*Math.PI/180)),0,name)
    for(const b of llauts)assert.ok(Math.hypot(b.x-s.x,b.z-s.z)>40,name)
  }
})
test('La gente está en arena seca, y quien se baña, en el agua',()=>{
  for(const b of beaches){
    const {folk}=crowd(b,land.height),ashore=folk.filter(f=>!f.afloat)
    assert.ok(ashore.length>=b.people*.6,b.name+' '+ashore.length+' de '+b.people)
    assert.ok(folk.length-ashore.length>=b.bathers*.5,b.name+' se bañan '+(folk.length-ashore.length))
    for(const f of ashore){const y=land.height(f.x,f.z);assert.ok(y>0&&y<6,b.name+' '+y)}
  }
})
test('Una franja en el centro de la tesela no deja sin pinos el monte de Cala Llonga',async()=>{
  // El arbolado mide la distancia en el centro: ahí detailAt da el paso del relieve general, no los 2 m.
  const centre=key=>{const [i,j]=key.split('-').map(Number);return [-22528+4096*i+2048,-24576+4096*j+2048]}
  assert.ok(strip.find(...centre('7-5')),'la franja pasa por el centro de 7-5')
  assert.match(await readFile(new URL('../src/far-land.ts',import.meta.url),'utf8'),/step:2,loaded,ground:spacing/)
  assert.match(await readFile(new URL('../src/woodland.ts',import.meta.url),'utf8'),/at\.ground\?\?at\.step/)
})
