import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PerspectiveCamera,Scene,Vector3} from 'three/webgpu'
import {vistas} from '../scripts/qa/cangas-salgueiron.mjs'
import {buildSalgueiron} from '../src/cangas-salgueiron.ts'
import {salgueironWater,spillways} from '../src/cangas-desagues.ts'
import {coastField} from '../src/height-field.ts'
import {manualTide} from '../src/tide.ts'
import {waterGrid} from '../src/water-grid.ts'
import {nightLevel} from '../src/daylight.ts'

const source=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height,patches}=await coastField(await source('vigo'),await source('harbours'))
const mouths=spillways(height)
const x=-4758,z=-1554

test('Salgueirón · los dos chorros parten de los umbrales de la foto del dique',()=>{
  const sills=[]
  buildSalgueiron((x,z,a)=>({
    at:(u,v)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)}),
    put(colour,u,y,v,w,h){
      if(colour===0x5c5c4b)sills.push({x,z,c:Math.cos(a),s:Math.sin(a),lip:u+w/2,y:y+h/2})
    },beam(){}
  }))
  assert.equal(sills.length,2)
  const {ojo,mira,fov}=vistas.peirao
  const lens=new PerspectiveCamera(fov,1.5,.1,1000)
  lens.position.set(...ojo)
  lens.lookAt(...mira)
  lens.updateMatrixWorld()
  for(const [i,{bank,...mouth}] of mouths.entries()){
    assert.deepEqual(mouth,sills[i])
    const p=new Vector3(mouth.x,1.36,mouth.z).project(lens)
    // Cangas. Galiza-55, Lmbuga (2013). 1882 px de ancho.
    assert.ok(Math.abs((1+p.x)*941-[1134,795][i])<50)
    const patch=patches.find(p=>p.contains(mouth.x,mouth.z))
    assert.equal(patch.step,8)
    const {x,z,c,s}=mouth
    for(let u=0;u<2.46;u+=.05)for(let v=-.65;v<=.65;v+=.05){
      const ground=patch.sample(x+c*u+s*v,z-s*u+c*v)
      assert.ok(Math.abs(ground-bank(u,v))<1e-7)
    }
  }
})

test('Salgueirón · una malla local que duerme lejos y bajo el agua',()=>{
  const scene=new Scene()
  const draw=salgueironWater(scene,height)
  const unused=()=>assert.fail('Consulta del agua fuera de Cangas')
  draw(0,0,27,unused,false)
  assert.equal(scene.children.length,0)
  draw(x,z,27,()=>0,false)
  const [m]=scene.children,g=m.geometry
  assert.equal(scene.children.length,1)
  assert.ok(m.visible&&m.material.forceSinglePass&&!m.material.depthWrite)
  const total=g.drawRange.count
  const bytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)
    +g.index.array.byteLength+m.material.map.image.data.byteLength
  assert.ok(total>0&&total/3<=1500&&bytes<=64*1024)
  const saved=g.attributes.position.array.slice(),revision=g.attributes.position.version
  draw(0,0,27,unused,false)
  assert.ok(!m.visible)
  assert.equal(g.attributes.position.version,revision)
  draw(x,z,27,()=>1.2,false)
  assert.ok(!m.visible)
  assert.equal(g.drawRange.count,0)
  draw(x,z,27,(_,z)=>z< -1550?1.2:.7,false)
  assert.equal(g.drawRange.count,total/2)
  draw(x,z,90,()=>0,false)
  assert.equal(g.drawRange.count,total/2)
  draw(x,z,90,()=>0,true)
  assert.equal(g.drawRange.count,total)
  draw(x,z,27,()=>0,false)
  assert.deepEqual(g.attributes.position.array,saved)
  assert.equal(scene.children.length,1)
  nightLevel(true)
  assert.ok(m.material.color.r<.1)
  nightLevel(false)
  m.material.dispose()
})

test('Salgueirón · la caída llega al talud y la espuma sigue los triángulos del mar',()=>{
  const scene=new Scene(),draw=salgueironWater(scene,height)
  const tide=manualTide(height),{lines,pos,surfaceY}=waterGrid(),update=tide.grid(lines)
  const sea=(u,v)=>surfaceY(u-x,v-z)
  for(const level of [0,.3,.65,.9]){
    tide.set(level)
    update(pos.array,27,.55,x,z)
    draw(x,z,27,sea,true)
    const {geometry:g,visible}=scene.children[0]
    assert.ok(visible)
    const {position:p,color,uv}=g.attributes
    assert.ok(p.array.every(Number.isFinite)&&uv.array.every(Number.isFinite))
    assert.ok(color.array.every((v,i)=>i%4!==3||v>=0&&v<=1))
    for(const {x,z,c,s,bank,y,lip} of mouths){
      let source=false,hit=false,foam=false
      for(let index=0;index<g.drawRange.count;index++){
        const k=g.index.getX(index)
        const a=p.getX(k),b=p.getZ(k),h=p.getY(k)
        const u=(a-x)*c-(b-z)*s,v=(a-x)*s+(b-z)*c
        if(Math.abs(v)>2)continue
        if(Math.abs(u-lip)<.002&&Math.abs(h-y)<.025)source=true
        if(Math.abs(v)<.15&&u<1&&Math.abs(h-Math.max(bank(u,v),sea(a,b)))<.025)hit=true
        if(u>.5&&u<2.4&&color.getW(k)>.001&&Math.abs(h-sea(a,b)-.016)<.0001)foam=true
      }
      // Con nivel 0,90 m una cresta cubre la salida sur en este instante.
      const dry=sea(x+lip*c,z-lip*s)<y
      assert.deepEqual([source,hit,foam],[dry,dry,dry],'Nivel '+level+', z '+z)
    }
  }
  scene.children[0].material.dispose()
})

test('Salgueirón · dos segundos de escorrentía continua bajo una ola oblicua',()=>{
  const scene=new Scene(),draw=salgueironWater(scene,height)
  let previous,colour,travel=0
  for(let step=0;step<=120;step++){
    const time=27+step/60
    draw(x,z,time,(u,v)=>.28+.16*Math.sin(1.2*time+.5*(u+v)),false)
    const {position:p,color}=scene.children[0].geometry.attributes
    if(previous)for(let k=0;k<p.count;k++){
      // Al terminar el vuelo, la gota se apaga antes de volver al origen.
      if(color.getW(k)<.2||colour[4*k+3]<.2)continue
      travel=Math.max(travel,Math.hypot(p.getX(k)-previous[3*k],
        p.getY(k)-previous[3*k+1],p.getZ(k)-previous[3*k+2]))
    }
    previous=p.array.slice()
    colour=color.array.slice()
  }
  assert.ok(travel>.005&&travel<.06,'Paso máximo en metros '+travel)
  scene.children[0].material.dispose()
})
