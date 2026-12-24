import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {samilGrid,samilMark,samilWatch,sandEdge,samilSand} from '../src/samil-site.ts'
import {lagaresBank} from '../src/lagares-site.ts'
import {samilWater,samilSurf} from '../src/samil-surf.ts'
import {waterGrid} from '../src/water-grid.ts'
import {manualTide} from '../src/tide.ts'
import {starts} from '../src/navigation.ts'
import {openingView} from '../src/chart-sight.ts'
import {landmarks,behindLand} from '../src/landmarks.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const vigo=await read('vigo'),alcabre=await read('alcabre')
const {base,patches,height}=await coastField(vigo,alcabre)
const patch=patches.find(p=>p.source==='samil')

test('Samil y Alcabre comparten tesela sin tocarse ni perder la interpolación en los bordes',async()=>{
  const measured=patches.find(p=>!p.interpolated)
  assert.equal(measured.step,8)
  assert.equal(patch.step,8)
  assert.equal(patch.width*patch.rows,23901)
  assert.ok(measured.south<patch.z0)
  for(const p of [patch,measured]){
    let changed=0
    for(let j=0;j<p.rows;j++)for(let i=0;i<p.width;i++){
      const x=p.x0+i*p.step,z=p.z0+j*p.step,k=j*p.width+i,original=base.sample(x,z)
      assert.equal(height(x,z),Math.max(0,p.surface[k]))
      if(p===patch)assert.equal(p.land[k],Math.max(0,original))
      if(p.surface[k]!==original){
        assert.ok(i>0&&i<p.width-1&&j>0&&j<p.rows-1)
        if(p===patch)assert.ok(z>3136&&z<4416&&x>sandEdge(z)-54&&x<sandEdge(z)+140||lagaresBank(x,z)<=40)
        changed++
      }
    }
    assert.ok(changed>0)
  }
  for(const [x,z] of [[samilGrid.x0-2,3497],[-3962,2904],[-3804,5000]]){
    assert.equal(height(x,z),Math.max(0,base.sample(x,z)))
  }
  let error
  try{await coastField(vigo,alcabre+' '+alcabre)}catch(e){error=e}
  assert.match(String(error),/Detalle de puerto/)
})

test('El visor de Samil parte en el agua y apunta al puesto sin taparlo la duna',()=>{
  const {place,mark}=openingView('samil')
  assert.equal(starts[place],samilWatch)
  assert.equal(height(samilWatch.x,samilWatch.z),0)
  assert.equal(landmarks[mark].x,samilMark.x)
  assert.equal(landmarks[mark].z,samilMark.z)
  assert.equal(behindLand({...samilWatch,y:2.47},landmarks[mark],height),false)
  assert.ok(samilSand(samilMark.x,samilMark.z,height(samilMark.x,samilMark.z))>.9)
  assert.equal(samilSand(samilMark.x,3055,0),0)
  assert.equal(samilSand(samilMark.x,3555,10),0)
})

test('La orilla se calcula en cada triángulo una vez por nivel y retorna a su sitio',()=>{
  let calls=0
  const {lines,tint,setLevel}=samilWater((x,z)=>{calls++;return height(x,z)})
  setLevel(0)
  const initial=lines.slice(),count=calls
  setLevel(0)
  assert.equal(calls,count)
  assert.equal(lines.length,281)
  let prev=initial
  for(const level of [.4,.8,1.2]){
    setLevel(level)
    for(let i=0;i<lines.length;i++){
      const x=lines[i],z=3216+4*i
      assert.ok(x>prev[i])
      assert.ok(Math.abs(patch.sample(x,z)-level)<.001)
      assert.ok(height(x+.02,z)>level)
      if(level===1.2)assert.ok(x-initial[i]>17&&x-initial[i]<30)
      if(z>3300&&z<4250){
        assert.ok(tint(x,z)>.99&&tint(x-140,z)<.51)
        assert.equal(tint(x-320,z),0)
        assert.equal(tint(x+16,z),0)
      }
    }
    prev=lines.slice()
  }
  setLevel(0)
  assert.deepEqual(lines,initial)
  assert.equal(tint(-3960,3000),0)
})

test('El tren de olas cruza la arena una vez sin perforar la lámina de agua',()=>{
  const tide=manualTide(height),shore=samilWater(height)
  for(const wind of [90,270]){
    tide.setWind(wind)
    for(const level of [0,.4,.8,1.2]){
      tide.set(level)
      shore.setLevel(level)
      for(let i=0;i<shore.lines.length;i+=14){
        const z=3216+4*i
        for(let t=0;t<6;t+=.8){
          let dry=false
          for(let d=-12;d<=12;d+=.5){
            const x=shore.lines[i]+d
            const sand=patch.sample(x,z)>tide.surface(x,z,t,1.5)
            if(dry)assert.ok(sand,'Segundo frente en '+[x,z,t,level])
            if(d===-12)assert.ok(!sand)
            dry=sand
          }
          assert.ok(dry)
        }
      }
    }
  }
})

test('La rompiente comparte altura con el mar, se refuerza con poniente y respeta la pausa',()=>{
  const scene=new T.Scene(),r=samilSurf(scene,height),{mesh}=r
  const {position:p,color:c,normal}=mesh.geometry.attributes
  assert.equal(scene.children.length,1)
  assert.equal(p.count,3091)
  assert.equal(normal.count,p.count)
  assert.equal(mesh.geometry.index.count/3,5040)
  const cx=-3960,cz=3472
  const sea=(x,z)=>-.11+.02*Math.cos(x+z)
  const draw=(from,visible)=>r.update(cx,cz,17,0,from,1.4,sea,visible)
  draw(270,1)
  assert.ok(mesh.visible)
  const verts=p.array.slice(),rgba=c.array.slice()
  let energy=0,troughs=0
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    assert.ok(Number.isFinite(y)&&y>=Math.max(patch.sample(x,z),sea(x-cx,z-cz))+.02)
    if(y<0)troughs++
    assert.ok(c.getW(i)>=0&&c.getW(i)<=1)
    energy+=c.getW(i)
  }
  assert.ok(troughs>100)
  assert.equal(c.getW(0),0)
  assert.equal(c.getW(p.count-1),0)
  draw(90,.5)
  assert.equal(mesh.material.opacity,.5)
  let lee=0
  for(let i=0;i<c.count;i++)lee+=c.getW(i)
  assert.ok(energy>lee*1.6)
  draw(270,0)
  assert.ok(!mesh.visible)
  draw(270,1)
  assert.deepEqual(p.array,verts)
  assert.deepEqual(c.array,rgba)
  r.update(cx,cz,17,1.2,270,1.4,()=>1.2,1)
  assert.ok(p.getX(512)>verts[3*512]+17)
  mesh.material.map.dispose()
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('La cresta no atraviesa el interior de los triángulos de espuma junto al casco',()=>{
  const tide=manualTide(height),grid=waterGrid(),r=samilSurf(new T.Scene(),height)
  tide.setWind(270)
  const {geometry:g,material}=r.mesh,p=g.attributes.position,idx=g.index.array
  const cx=-3960,cz=3472
  let samples=0
  for(const level of [0,1.2])for(let time=0;time<6;time++){
    tide.set(level)
    grid.update(tide.surface,cx,cz,time,1.45)
    r.update(cx,cz,time,level,270,1.45,grid.surfaceY,1)
    for(let k=0;k<idx.length;k+=3){
      const i=idx[k],j=idx[k+1],l=idx[k+2]
      if(Math.abs(p.getZ(i)-cz)>30)continue
      // Ten strictly interior barycentric probes per triangle. A test
      // checking vertices alone would miss cuts along a passing crest.
      for(let a=1;a<5;a++)for(let b=1;b<6-a;b++){
        const c=6-a-b
        const x=(a*p.getX(i)+b*p.getX(j)+c*p.getX(l))/6
        const y=(a*p.getY(i)+b*p.getY(j)+c*p.getY(l))/6
        const z=(a*p.getZ(i)+b*p.getZ(j)+c*p.getZ(l))/6
        const gap=y-Math.max(grid.surfaceY(x-cx,z-cz),patch.sample(x,z))
        assert.ok(gap>0&&gap<.14)
        samples++
      }
    }
  }
  assert.equal(samples,32400)
  material.map.dispose()
  material.dispose()
  g.dispose()
  grid.water.dispose()
})
