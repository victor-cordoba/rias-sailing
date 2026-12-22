import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {manualTide,inland} from '../src/tide.ts'
import {coastField} from '../src/height-field.ts'
import {contact} from '../src/navigation.ts'
import {start,wave} from '../src/sim.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('cies'))

test('El nivel manual solo admite el intervalo simulado y respeta la fase del oleaje',()=>{
  const tide=manualTide(height)
  assert.equal(tide.level,0)
  const samples=[[-16200,3840,176,1],[-14106,2350,1745,.7],[150,-60,3,0],[5558,-4933,90,1]]
  const base=samples.map(p=>tide.surface(...p))
  for(const level of [.4,.8,1.2,0]){
    tide.set(level)
    samples.forEach((p,i)=>assert.ok(Math.abs(tide.surface(...p)-base[i]-level)<1e-10))
  }
  for(const bad of [NaN,-.01,1.21,Infinity])assert.throws(()=>tide.set(bad),RangeError)
  assert.equal(tide.level,0)
})

test('Rodas · el agua avanza por el arenal sin dar paso sobre terreno sin sonda',()=>{
  for(const [z,ref] of [[2368,4.25],[2510,12.25]]){
    let x=-14016
    while(x> -14500&&height(x,z)===0)x-=.25
    assert.ok(height(x,z)>0)
    const distance=level=>inland(height,x,z,-1,0,level,47)
    assert.equal(distance(0),0)
    assert.ok(distance(.4)<=distance(.8)&&distance(.8)<=distance(1.2))
    const high=distance(1.2)
    assert.ok(Math.abs(high-ref)<=.5)
    const wet=x-high+.25
    assert.ok(height(wet,z)>0&&height(wet,z)<=1.2)
    assert.ok(height(x-high,z)>1.2)
    assert.equal(contact({...start(),x:wet,z},height,[]),'Encallado')
    console.log('Rodas Z',z,'avance simulado a +1,2 m',high,'m')
  }
})

test('El borde busca la primera duna y acota el recorrido de perfiles planos',()=>{
  assert.equal(inland(x=>x>=3&&x<=6?2:0,0,0,1,0,1,20),3)
  assert.equal(inland(()=>.1,0,0,0,-1,1,22),22)
})

import {breakers,breakerCover,lagoonSites,wash,washProfile,spray} from '../src/breakers.ts'
import {atlantic} from '../src/swell.ts'
import {Scene} from 'three/webgpu'
import {makeWake} from '../src/wake.ts'

test('En pausa se eleva la misma estela sin registrar puntos ficticios',()=>{
  const scene=new Scene(),wake=makeWake(scene)
  const s=start()
  wake(s,0,0,()=>0,0)
  s.time=1
  wake(s,0,0,()=>0,0)
  const g=scene.children[0].geometry
  const length=g.drawRange.count
  assert.ok(length>0)
  const p=g.attributes.position
  const y=p.getY(1)
  wake(s,0,0,()=>1.2,1.2)
  assert.equal(g.drawRange.count,length)
  assert.ok(Math.abs(p.getY(1)-y-1.2)<1e-5)
})

import {sanMartino,place} from '../src/san-martino.ts'
import {nosaSenora} from '../src/nosa.ts'

test('El color del agua llega al nuevo borde de San Martiño y Nosa Señora y es reversible',()=>{
  const south=sanMartino(height)
  const live=south.edges.map((d,i)=>{
    const p=place(i*4-200,d)
    return d-inland(height,p.x,p.z,-Math.SQRT1_2,Math.SQRT1_2,1.2,32)
  })
  const i=23
  assert.ok(south.edges[i]-live[i]>=16)
  const p=place(i*4-200,(south.edges[i]+live[i])/2)
  assert.equal(south.tint(p.x,p.z),0)
  assert.ok(south.tint(p.x,p.z,live)>.7)
  assert.equal(south.tint(p.x,p.z),0)

  const cala=nosaSenora(height)
  const rise=cala.line.map(({x,z})=>z-inland(height,x,z,0,-1,1.2,22))
  const j=cala.line.findIndex(p=>p.x===-14388)
  const {x,z}=cala.line[j],mid=(z+rise[j])/2
  assert.ok(z-rise[j]>=11)
  assert.equal(cala.tint(x,mid),0)
  assert.ok(cala.tint(x,mid,rise)>.5)
  assert.equal(cala.tint(x,mid),0)
})

test('La cresta de poniente gobierna la flotación y el pulso de las rompientes',()=>{
  const tide=manualTide(height)
  const {x,z}=lagoonSites(height).coast.find(p=>p.z===2368)
  const power=tide.exposure(x-32,z)
  assert.ok(power>.75)
  let max=0,min=1
  for(let i=0;i<180;i++){
    const time=i/10
    const swell=atlantic(x,z,time)
    const actual=tide.surface(x,z,time,1)-wave(x,z,time,1)
    assert.ok(Math.abs(actual-tide.exposure(x,z)*swell)<1e-10)
    assert.equal(wash(x,z,time,0),0)
    const pulse=wash(x,z,time,power)
    assert.ok(pulse>=0&&pulse<=power)
    if(swell>.3)assert.ok(pulse>.8*power)
    if(swell<-.3)assert.ok(pulse<.2*power)
    min=Math.min(min,pulse)
    max=Math.max(max,pulse)
  }
  assert.ok(max-min>.65)
})

test('La salpicadura atlántica responde a la cresta previa y se apaga a cubierto',()=>{
  const {x,z,phase}=lagoonSites(height).coast.find(p=>p.z===2368)
  let active=0,quiet=0
  for(let i=0;i<400;i++){
    const time=i/10
    const jet=spray(x,z,time,1,phase)
    assert.ok(jet>=0&&jet<=1)
    assert.equal(spray(x,z,time,.35,phase),0)
    if(wash(x,z,time-.31,1)<=.4){
      assert.equal(jet,0)
      quiet++
    }
    if(jet>.35)active++
  }
  assert.ok(quiet>80&&active>20)
})

test('Cantil · la espuma remonta la roca, sigue la marea y vuelve al mismo instante',()=>{
  const scene=new Scene(),tide=manualTide(height)
  const draw=breakers(scene,height,tide.exposure)
  const {coast}=lagoonSites(height)
  const group=scene.children.find(p=>p.name.startsWith('Lago dos Nenos'))
  const foam=group.children.find(p=>!p.isInstancedMesh)
  const vertices=foam.geometry.attributes.position
  assert.equal(foam.geometry.attributes.normal.count,vertices.count)
  const stride=vertices.count/coast.length
  const index=coast.findIndex(p=>p.z===2368)
  function render(level){
    tide.set(level)
    draw(0,-15090,2420,()=>level,level)
    const {geometry}=foam
    const used=new Set(geometry.index.array.subarray(0,geometry.drawRange.count))
    assert.ok(geometry.index.array.subarray(geometry.drawRange.count).every(v=>v===0))
    for(const [i,{x,z}] of coast.entries()){
      const k=i*stride
      const profile=washProfile(height,coast[i],level)
      if(!profile){
        for(let j=0;j<stride;j++)assert.equal(used.has(k+j),false)
        continue
      }
      const u=vertices.getX(k)
      assert.ok(u>=x+profile.offset&&u<=x+profile.offset+6)
      if(level>0)assert.ok(height(u,z)>level-.005)
      assert.ok(vertices.getY(k)>=Math.max(level,height(u,z))-.01)
      assert.equal(vertices.getZ(k),z)
      assert.ok(Math.abs(vertices.getY(k+stride-1)-level-.085)<.001)
    }
    return vertices.getX(index*stride)
  }
  const first=render(0)
  assert.ok(first>coast[index].x+.5)
  const initial=vertices.array.slice()
  const size=foam.geometry.drawRange.count
  const indices=foam.geometry.index.array.slice(0,size)
  const colours=foam.geometry.attributes.color.array.slice()
  for(let k=0;k<size;k+=3){
    const strip=v=>v%stride<7?0:v%stride<11?1:2
    assert.equal(strip(indices[k]),strip(indices[k+1]))
    assert.equal(strip(indices[k]),strip(indices[k+2]))
  }
  assert.ok(size>0)
  render(.4)
  render(.8)
  assert.ok(render(1.2)>first)
  assert.ok(foam.geometry.drawRange.count<size)
  render(0)
  assert.deepEqual(vertices.array,initial)
  assert.deepEqual(foam.geometry.attributes.color.array,colours)
  assert.equal(foam.geometry.drawRange.count,size)
  assert.deepEqual(foam.geometry.index.array.slice(0,size),indices)
})

test('Una roca cubierta no transmite la rompiente al otro lado del agua',()=>{
  const west={x:0,z:0,west:true}
  assert.equal(washProfile(x=>x>=9?5:x>4?0:1,west,1.2),undefined)
  assert.equal(washProfile(()=>.5,west,.8),undefined)
  assert.equal(washProfile(x=>x/8,west,1.2).offset,9.75)
  assert.equal(washProfile((x,z)=>-z/8,{...west,west:false},1.2).offset,9.75)
  const coast=lagoonSites(height).coast
  const totals=[]
  for(const level of [0,.4,.8,1.2]){
    const active=coast.map(p=>washProfile(height,p,level)).filter(Boolean)
    totals.push(active.length)
    for(const {offset,reach} of active)assert.ok(offset<=24&&reach<=6)
  }
  assert.deepEqual(totals,[280,280,279,255])
  console.log('Lago · perfiles de rompiente activos a 0, +0,4, +0,8, +1,2 m',totals)
})

test('Cantil del Lago · la espuma deja huecos móviles entre grupos de olas',()=>{
  const span=lagoonSites(height).coast.filter(p=>p.z>=2200&&p.z<=2612)
  const {exposure}=manualTide(height)
  const sample=t=>span.map(({x,z,phase})=>{
    const power=exposure(x-32,z)
    return breakerCover(wash(x,z,t,power),wash(x,z,t-1.67,power),phase,t)
  })
  const initial=sample(0)
  for(const t of [0,1.2,3.8,6,9.4]){
    const alpha=sample(t)
    assert.ok(alpha.every(a=>a>=0&&a<=1))
    assert.ok(alpha.filter(a=>a<.18).length>span.length*.2)
    assert.ok(alpha.filter(a=>a>.55).length>span.length*.2)
    if(t===3.8)assert.ok(alpha.filter((a,i)=>Math.abs(a-initial[i])>.4).length>span.length*.42)
  }
  assert.deepEqual(sample(0),initial)
})
