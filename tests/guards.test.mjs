import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {guards,skirt} from '../src/guards.ts'
import {lifebuoy} from '../src/lifebuoy.ts'
import {sailColumns as cols,sailRows as rows,shapeCloth} from '../src/cloth-shape.ts'
import {cuts,headsailAngle} from '../src/player-boat.ts'
import {cruiserFrame} from '../src/sections.ts'
import {station} from '../src/hull.ts'

const centre=row=>row.reduce((v,q)=>v.add(new T.Vector3(...q)),new T.Vector3()).divideScalar(row.length)
function measure(cruiser){
  const bases=[],tubes=[]
  const m={
    rod(){},box(){},
    disc(x,y,z,r,h){if(r===.032)bases.push({x,y,z,r,h})},
    loft(rows){tubes.push(rows)}
  }
  for(const side of [-1,1])guards(m,side,cruiser)
  return {bases,tubes}
}

test('Los pies apoyan en cubierta y las esquinas curvadas terminan en sus anclajes',()=>{
  for(const cruiser of [false,true]){
    const {bases,tubes}=measure(cruiser)
    assert.equal(bases.length,cruiser?20:18)
    assert.equal(tubes.length,8)
    for(const p of bases)for(let i=0;i<48;i++){
      const a=i*Math.PI/24,x=p.x+p.r*Math.cos(a),z=p.z+p.r*Math.sin(a)
      const f=cruiser?cruiserFrame(z):station(z)
      const h=cruiser?f.deck:f.sheer
      assert.ok(h>p.y&&h<p.y+p.h)
      assert.ok(Math.abs(x)<f.beam*(cruiser?.981:.974)-(cruiser?0:.016))
      if(cruiser&&z< -4.5)assert.ok(Math.abs(x)>.082,'Pie sobre el botalón')
    }
    let ends=0
    for(const tube of tubes){
      for(const ring of tube){
        assert.equal(ring.length,12)
        assert.ok(ring.flat().every(Number.isFinite))
      }
      const last=tube.at(-1),end=centre(last)
      if(end.distanceTo(new T.Vector3(...last[0]))<.012)continue
      assert.ok(bases.some(p=>Math.hypot(p.x-end.x,p.z-end.z)<1e-6))
      ends++
    }
    assert.equal(ends,4)
  }
})

test('El foque cede sobre el balcón sin invertir paños ni perder puños al cambiar de banda',()=>{
  const g=new T.PlaneGeometry(1,1,cols-1,rows-1),p=g.attributes.position
  const verts=Array.from({length:p.count},()=>new T.Vector3())
  const tmp=new T.Vector3(),face=new T.Triangle()
  for(const id of ['j80','oceanis']){
    const [y,z,h,chord,rake,rise]=cuts[id].jib
    const guard=skirt(id==='oceanis'),jib=new T.Group()
    jib.position.set(0,y,z)
    const axis=new T.Vector3(0,h,rake).normalize()
    const rail=[]
    for(const tube of measure(id==='oceanis').tubes){
      const path=tube.map(centre)
      if(path[0].z>0)continue
      for(let j=1;j<path.length;j++){
        const n=Math.ceil(path[j-1].distanceTo(path[j])/.024)
        for(let i=0;i<=n;i++)rail.push(path[j-1].clone().lerp(path[j],i/n))
      }
    }
    for(const boom of [-90,-63,-45,-33,-18,0,18,33,45,63,90])for(const load of [0,.5,1]){
      const angle=headsailAngle(boom,0)
      jib.quaternion.setFromAxisAngle(axis,angle*Math.PI/180)
      shapeCloth(p,h,chord,rake,angle,load,3.7,rise)
      const clew=new T.Vector3().fromBufferAttribute(p,p.count-1)
      guard(p,jib)
      assert.ok(clew.equals(tmp.fromBufferAttribute(p,p.count-1)))
      for(let i=0;i<p.count;i++){
        if(i%cols===0)assert.equal(Math.abs(p.getX(i)),0)
        verts[i].fromBufferAttribute(p,i).applyQuaternion(jib.quaternion).add(jib.position)
      }
      for(let i=g.index.count-14*(cols-1)*6;i<g.index.count;i+=3){
        const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
        const det=(p.getY(b)-p.getY(a))*(p.getZ(c)-p.getZ(a))-(p.getZ(b)-p.getZ(a))*(p.getY(c)-p.getY(a))
        assert.ok(det<0,'Pliegue invertido en '+id)
        if(a<(rows-5)*cols)continue
        face.set(verts[a],verts[b],verts[c])
        const z0=Math.min(verts[a].z,verts[b].z,verts[c].z)-.03,z1=Math.max(verts[a].z,verts[b].z,verts[c].z)+.03
        for(const q of rail){
          if(q.z<z0||q.z>z1)continue
          assert.ok(face.closestPointToPoint(q,tmp).distanceTo(q)>.019,'El foque atraviesa el balcón')
        }
      }
    }
  }
})

test('Salvavidas con caras hacia fuera y paso central libre en ambos espejos',()=>{
  for(const cruiser of [false,true]){
    let foam
    const parts={loft(rings){foam??=rings},rod(){},box(){}}
    lifebuoy(parts,parts,cruiser)
    for(const ring of foam)for(const [x,y,z] of ring){
      assert.ok(Math.abs(x)>.39&&y>(cruiser?1.06:.73))
      assert.ok(z>(cruiser?4.98:3.93))
    }
    const i=Math.floor(foam.length/2),point=new T.Vector3(...foam[i][0])
    const normal=new T.Triangle(point,new T.Vector3(...foam[i+1][0]),new T.Vector3(...foam[i][1])).getNormal(new T.Vector3())
    assert.ok(normal.y>.8)
  }
})
