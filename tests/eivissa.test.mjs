import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {eivissa} from '../src/world-eivissa.ts'
import {farField} from '../src/far-field.ts'
import {decode} from '../src/height-field.ts'
import {berthed,dolphins,portObstacles} from '../src/eivissa-port.ts'
import {hullShell} from '../src/eivissa-solid.ts'

const at=name=>new URL('../public/geodata/eivissa/'+name,import.meta.url)
const field=await farField(new Uint8Array(await readFile(at('relieve.bin'))),await readFile(at('finos.txt'),'utf8'))
const hill=await decode(new Uint8Array(await readFile(at('dalt-vila.bin'))))
const town=JSON.parse(await readFile(at('dalt-vila.json'),'utf8'))

test('Dalt Vila: el peñón fino tapa al relieve general dentro de las murallas',()=>{
  // El borde oeste cae en la costura de dos teselas y solo tiene paso de 32 m.
  let over=0,all=0
  for(let x=2100;x<2500;x+=10)for(let z=1290;z<1500;z+=10){
    const y=hill.sample(x,z)
    if(y<3)continue
    all++;if(field.height(x,z)>y)over++
  }
  assert.ok(all>600,'cubre el recinto')
  assert.ok(over/all<.02,over+' de '+all+' puntos asoman')
})
test('Dalt Vila: cada casa tiene una planta válida y se apoya entre el mar y la catedral',()=>{
  assert.ok(town.casas.length>800)
  for(const c of town.casas){
    assert.ok(c.length>=11&&c.length%2===1,'planta de '+c[0])
    assert.ok(c[1]>=0&&c[1]<900&&c[2]>c[1]+15&&c[2]<1150,'cotas de '+c[0]+': '+c[1]+' a '+c[2])
  }
})
test('Dalt Vila: los muros suben del pie al adarve y el recinto cierra',()=>{
  for(const [side,runs] of town.muros){
    assert.ok(side===1||side===-1)
    for(const r of runs)for(let i=0;i<r.length;i+=4)assert.ok(r[i+2]-r[i+3]>=29&&r[i+2]-r[i+3]<=221,'muro de '+(r[i+2]-r[i+3])/10+' m')
  }
  // OpenStreetMap parte el recinto: el tramo que falta junto a la catedral es otra vía.
  const ring=town.muros[0][1],shut=town.muros[3][1].flatMap(r=>Array.from({length:r.length/4},(_,i)=>[r[4*i],r[4*i+1]]))
  for(const [x,z] of [ring[0].slice(0,2),ring.at(-1).slice(-4,-2)])assert.ok(shut.some(q=>Math.hypot(q[0]-x,q[1]-z)<15),'hueco en '+x/10+','+z/10)
})
test('Puerto de Ibiza: barcos y duques de alba flotan en agua libre y lejos de las salidas',()=>{
  const fleet=berthed(field.height)
  assert.ok(fleet.length>35,fleet.length+' yates')
  for(const [x,z] of dolphins)assert.equal(field.height(x,z),0)
  for(const o of portObstacles(field.height)){
    assert.ok([o.x,o.z,o.radius].every(Number.isFinite))
    for(const s of eivissa.starts)assert.ok(Math.hypot(o.x-s.x,o.z-s.z)>o.radius+60,s.name)
  }
  for(let i=0;i<fleet.length;i++)for(let j=0;j<i;j++){
    const a=fleet[i],b=fleet[j],d=Math.hypot(a.x-b.x,a.z-b.z)
    assert.ok(d>Math.min(a.b,b.b)*.95,'yates encima: '+Math.round(a.x)+','+Math.round(a.z))
  }
})
test('Los cascos del puerto son simétricos y no tienen vértices rotos',()=>{
  const p=hullShell(30,6.8,2.7,1.2).getAttribute('position');let sum=0
  for(let i=0;i<p.count;i++){assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));sum+=p.getX(i)}
  assert.ok(Math.abs(sum)<p.count*.05)
})
