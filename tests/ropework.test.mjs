import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import {cuts,headsailAngle} from '../src/player-boat.ts'
import {shapeCloth,sailColumns,sailRows} from '../src/cloth-shape.ts'
import {headsailSheets,sheetLead,braid,winch} from '../src/ropework.ts'

test('La funda trenzada repite en las dos direcciones y comparte textura',()=>{
  const map=braid()
  assert.equal(braid(),map)
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.ok(new Set(map.image.data).size>50)
  assert.equal(map.generateMipmaps,true)
})

for(const boat of ['j80','oceanis'])test(boat+' · las dos escotas siguen el puño al virar y al acuartelar',()=>{
  const [y,z,rise,foot,rake,up]=cuts[boat].jib
  const sail=new T.BufferAttribute(new Float32Array(sailRows*sailColumns*3),3)
  const hull=new T.Group(),jib=new T.Group(),cruiser=boat==='oceanis'
  const move=headsailSheets(hull,cruiser)
  const ropes=hull.getObjectByName('Escotas de foque')
  const axis=new T.Vector3(0,rise,rake).normalize()
  const mat=new T.Matrix4(),v=new T.Vector3(),tip=new T.Vector3(),end=new T.Vector3()
  jib.position.set(0,y,z)
  assert.equal(ropes.count,18)
  for(let boom=-84;boom<=84;boom+=4)for(const load of [0,1])for(const held of [-1,0,1]){
    const angle=headsailAngle(boom,held)
    if(held)assert.equal(Math.sign(angle),held)
    jib.quaternion.setFromAxisAngle(axis,angle*Math.PI/180)
    shapeCloth(sail,rise,foot,rake,angle,load,4.2,up)
    move(jib,sail,angle,load)
    tip.fromBufferAttribute(sail,sail.count-1).applyQuaternion(jib.quaternion).add(jib.position)
    for(let i=0;i<ropes.count;i++){
      ropes.getMatrixAt(i,mat)
      assert.ok(mat.determinant()>1e-5,'tramo degenerado')
      v.set(0,-.5,0).applyMatrix4(mat)
      assert.ok(v.distanceTo(i%9?end:tip)<.0011,'interrupción de la escota')
      end.set(0,.5,0).applyMatrix4(mat)
      if(i%9===8)assert.ok(end.distanceTo(new T.Vector3(...sheetLead(cruiser,i<9?-1:1)))<.0006)
      for(let j=0;j<=4;j++){
        v.set(0,j*.25-.5,0).applyMatrix4(mat)
        const mast=Math.hypot(v.x,v.z-(cruiser?-1.1:-.65))
        assert.ok(mast>(cruiser?.099:.073),'intersección con mástil')
        if(v.z>(cruiser?-3.38:-1.565))assert.ok(v.y>(cruiser?1.654:1.041),'intersección con caseta')
      }
    }
  }
})

test('Winches · el cabo de 12 mm libra el tambor, los dos labios, los rodillos y el brazo',()=>{
  for(const side of [-1,1])for(const [origin,r,entry,turns] of [
    [[side*.779,.829,.26],.067,[side*.694,1.074,.012],3],
    [[side*1.345,1.827,2.97],.073,[side*1.484,1.821,1.992],4],
    [[side*.596,1.735,.87],.073,[side*.646,1.696,.392],4]
  ]){
    const [x,y,z]=origin
    const cylinders=[[x,y,z,r,turns===3?.116:.122]]
    const metal={
      box(){},
      disc:(u,v,w,radius,h)=>cylinders.push([u,v,w,radius,h]),
      rod:([a,b,c],[d,e,f],radius)=>{
        if(a===d&&c===f)cylinders.push([a,b,c,radius,e-b])
      }
    }
    let points
    winch(metal,{run:curve=>{points=curve}},origin,r,[entry],0xffffff,turns)
    const end=points.findIndex((p,i)=>i>40&&Math.abs(p[2]-z)<1e-8)
    assert.ok(end>90)
    const gap=Array(cylinders.length).fill(Infinity)
    for(let i=0;i<end+3;i++)for(let n=0;n<=24;n++){
      // Inspect chords between the samples, where a straight segment
      // inscribed in a circular helix gets closest to the barrel.
      const [u,v,w]=points[i].map((a,j)=>a+(points[i+1][j]-a)*n/24)
      for(const [j,[cx,cy,cz,radius,h]] of cylinders.entries()){
        const outward=Math.max(0,Math.hypot(u-cx,w-cz)-radius)
        gap[j]=Math.min(gap[j],Math.hypot(outward,Math.max(cy-v,v-cy-h,0))-.006)
      }
    }
    assert.ok(Math.min(...gap)>0,'Contacto en '+origin+' '+Math.min(...gap))
    assert.ok(gap[1]>.0009&&gap[2]>.0009)
  }
})
