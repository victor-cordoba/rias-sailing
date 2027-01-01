import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {bundleText,repack,repackStrip} from '../scripts/arranque/relieve.mjs'
import {home,maps} from '../scripts/arranque/prepara.mjs'
import {coastField,decode,sheet,unbundle} from '../src/height-field.ts'
import {farField} from '../src/far-field.ts'
import {coastStrips} from '../src/poniente-land.ts'
import {worlds} from '../src/world.ts'

const at=path=>new URL('../'+path,import.meta.url),bytes=async path=>new Uint8Array(await readFile(at(path)))
const exact=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)

test('La lista de mapas del arranque es la del juego',()=>{
  assert.deepEqual(['rias',...maps].sort(),worlds.map(w=>w.id).sort())
})
test('El relieve corto devuelve las mismas cotas y ocupa menos',async()=>{
  let before=0,after=0
  const names=(await readdir(at('public/geodata/'))).filter(n=>n.endsWith('.bin')).map(n=>'public/geodata/'+n)
  for(const name of [...names,'public/geodata/eivissa/relieve.bin','public/geodata/creus/castell.bin']){
    const file=await readFile(at(name)),short=repack(file)
    if(!short)continue
    const [a,b]=await Promise.all([file,short].map(f=>sheet(new Uint8Array(f))))
    assert.deepEqual([b.x0,b.z0,b.step,b.width,b.rows,b.peak],[a.x0,a.z0,a.step,a.width,a.rows,a.peak],name)
    assert.deepEqual(b.surface,a.surface,name)
    before+=file.length;after+=short.length
  }
  assert.ok(before>1e6&&after<before*.87,before+' '+after)
})
test('La ría de Vigo sale igual de sus siete textos que del archivo del juego',async()=>{
  const texts=await Promise.all(home.map(n=>readFile(at('src/'+n+'.b64'),'utf8')))
  const list=unbundle(exact(bundleText(texts.join('\n')))),tokens=texts.join('\n').trim().split(/\s+/)
  assert.equal(list.length,tokens.length)
  for(const [i,t] of tokens.entries()){
    const a=await decode(t),b=await decode(list[i])
    assert.deepEqual(b.land,a.land);assert.deepEqual(b.surface,a.surface);assert.equal(b.source,a.source)
  }
  const [base,...detail]=list,old=await coastField(texts[0],texts.slice(1).join('\n')),now=await coastField(base,detail)
  for(let x=-21000;x<16000;x+=313)for(let z=-14000;z<15000;z+=317)assert.equal(now.height(x,z),old.height(x,z))
})
test('Las franjas de Ibiza cortas pisan y dibujan el mismo suelo',async()=>{
  const files=['poniente.bin','tramuntana.bin','levante.bin','migjorn.bin'],load=n=>bytes('public/geodata/eivissa/'+n)
  const general=await farField(await load('relieve.bin'),unbundle(exact(bundleText(await readFile(at('public/geodata/eivissa/finos.txt'),'utf8')))))
  const raw=await Promise.all(files.map(load)),short=raw.map(f=>new Uint8Array(repackStrip(Buffer.from(f))))
  const size=l=>l.reduce((n,f)=>n+f.length,0)
  assert.ok(size(short)<size(raw)*.8,size(raw)+' '+size(short))
  const strips=list=>coastStrips(files.map((name,i)=>({name,bytes:list[i]})),general.height)
  const [a,b]=[await strips(raw),await strips(short)]
  let seen=0
  for(const [n,p] of a.pieces.entries()){
    const q=b.pieces[n],y=p.surface,v=q.surface
    assert.equal(q.name,p.name);assert.deepEqual([q.x0,q.z0,q.width,q.rows],[p.x0,p.z0,p.width,p.rows])
    // Las del cuadro y las seis de alrededor que lee la sombra de las grietas.
    for(let j=0;j<p.rows;j+=3)for(let i=0;i<p.width;i+=3){
      const x=p.x0+2*i,z=p.z0+2*j
      if(![-14,0,14].some(d=>[-14,0,14].some(e=>p.covers(x+d,z+e))))continue
      assert.equal(v[j*p.width+i],y[j*p.width+i],p.name+' '+x+','+z);seen++
    }
  }
  assert.ok(seen>1e6,String(seen))
})
