import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Matrix4,Mesh,Raycaster,Vector3} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {readHomes,terrace,homesGeometry} from '../src/homes.ts'
import {buildSalgueiron} from '../src/cangas-salgueiron.ts'
import {promenadeRow} from '../src/cangas-marina.ts'
import {frontageGrid} from '../src/frontage.ts'

const source=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await source('vigo'),await source('harbours'))
const data=await readFile(new URL('../public/geodata/casas-4-3.bin',import.meta.url))
const list=readHomes(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'4-3')
const blocks=list.flatMap(terrace).filter(p=>p.facade)

test('Salgueirón · los miradores viajan en la tesela de las casas, con normales hacia fuera',()=>{
  assert.equal(blocks.length,2)
  let triangles=0,bytes=0
  for(const p of blocks){
    const {geometry:g,far}=homesGeometry([p],height)
    const {position,normal,tint,uv}=g.attributes
    const c=Math.cos(p.a),s=Math.sin(p.a)
    const v=(a,i)=>new Vector3().fromBufferAttribute(a,g.index.getX(i))
    assert.equal(g.index.count,far)
    triangles+=g.index.count/3
    bytes+=g.index.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)
    for(let i=0;i<g.index.count;i+=3){
      const a=v(position,i),b=v(position,i+1),d=v(position,i+2)
      const face=b.sub(a).cross(d.sub(a))
      assert.ok(face.length()>1e-4&&face.normalize().dot(v(normal,i))>.999)
    }
    let attic=0
    for(let i=0;i<position.count;i++){
      const x=position.getX(i)-p.x,z=position.getZ(i)-p.z
      assert.ok(Math.abs(c*x+s*z)<=p.w/2+.54)
      assert.ok(Math.abs(c*z-s*x)<=p.d/2+.54)
      if(position.getY(i)>height(p.x,p.z)+p.h+.1&&tint.getW(i)===1){
        assert.equal(uv.getY(i),9)
        attic++
      }
    }
    assert.equal(attic,4,'Dos paños con ventanas sobre la terraza')
    g.dispose()
  }
  assert.ok(triangles<240&&bytes<20000)
})

test('Salgueirón · cuatro terrazas con un metro libre entre la barandilla y el fondo',()=>{
  const p=blocks.find(b=>b.facade.pattern===2)
  const {geometry}=homesGeometry([p],height)
  const mesh=new Mesh(geometry),c=Math.cos(p.a),s=Math.sin(p.a)
  const depth=(along,level)=>{
    const u=-p.w/2-4,v=p.d/2-along
    const eye=new Vector3(p.x+c*u-s*v,height(p.x,p.z)+level*p.h/8,p.z+s*u+c*v)
    const [hit]=new Raycaster(eye,new Vector3(c,0,s)).intersectObject(mesh)
    return hit.distance-4
  }
  for(let i=4;i<8;i++){
    assert.ok(Math.abs(depth(10.7,i+.56)-1.14)<.001,'Falta el muro del fondo')
    assert.ok(Math.abs(depth(10.7,i+.21)-.07)<.001,'Falta la barandilla')
    assert.ok(Math.abs(depth(7,i+.56))<.001,'Se retranqueó el paño contiguo')
  }
  assert.ok(Math.abs(depth(10.7,3.56))<.001)
  mesh.material.dispose()
  geometry.dispose()
})

test('Salgueirón · seis balcones en el bloque ocre sin invadir la casa del paseo',()=>{
  const row=promenadeRow,parts=[]
  buildSalgueiron((x,z,angle)=>{
    const c=Math.cos(angle),s=Math.sin(angle)
    const at=(u,v)=>({x:x+c*u+s*v,z:z-s*u+c*v})
    return {at,beam(){},put(tone,u,y,v,w,h,d,kind,storeys){
      if(x!==-4835.5||z!==-1554)return
      const q=at(u,v)
      const matrix=new Matrix4().makeRotationY(angle).scale(new Vector3(w,h,d)).setPosition(q.x,y,q.z)
      parts.push({matrix,storeys,kind,w,h,d,y})
      for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2]){
        const p=at(u+dx,v+dz)
        const street=(p.x-row.x)*Math.cos(row.angle)-(p.z-row.z)*Math.sin(row.angle)
        assert.ok(street< -8.7)
      }
    }}
  })
  assert.ok(parts.length<=40)
  const slabs=parts.filter(p=>p.kind==='balcony'&&p.w>1)
  const rails=parts.filter(p=>p.kind==='balcony'&&p.h<.08)
  assert.equal(slabs.length,6)
  for(const slab of slabs)assert.equal(rails.filter(p=>p.y>slab.y&&p.y<slab.y+1.2).length,4)
  const front=parts.find(p=>p.kind==='house'&&p.storeys===6&&p.d>5)
  const {across,along,floors}=frontageGrid(front,'house')
  assert.deepEqual([across,along,floors],[0,2,6])
})
