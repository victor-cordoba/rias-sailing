import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Box3,Matrix4,PerspectiveCamera,Quaternion,Scene,Triangle,Vector3} from 'three/webgpu'
import {vistas} from '../scripts/qa/cangas-rampa.mjs'
import {vistas as exterior} from '../scripts/qa/cangas-salgueiron.mjs'
import {coastField} from '../src/height-field.ts'
import {buildSalgueiron,salgueironMouths} from '../src/cangas-salgueiron.ts'
import {peirao} from '../src/cangas-salgueiron-site.ts'
import {salgueironWater} from '../src/cangas-desagues.ts'

const source=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await source('vigo'),await source('harbours'))
const slabs=[],crown=[],backing=[]
let pieces=0
buildSalgueiron((x,z,a)=>{
  const c=Math.cos(a),s=Math.sin(a)
  const at=(u,v)=>({x:x+c*u+s*v,z:z-s*u+c*v})
  return {at,put(tone,u,y,v,w,h,d){
    pieces++
    const p=at(u,v)
    if(Math.hypot(p.x+4785.29,p.z+1546.67)>.2||w<4||h>1||d<9)return
    const matrix=new Matrix4().makeRotationY(a).scale(new Vector3(w,h,d)).setPosition(p.x,y,p.z)
    crown.push({matrix,at:(x,y,z)=>new Vector3(x,y,z).applyMatrix4(matrix)})
  },slope(tone,u,v,w,h,d,h0,h1){
    pieces++
    const p=at(u,v)
    const matrix=new Matrix4().makeRotationY(a)
      .multiply(new Matrix4().makeRotationX(Math.atan2(h0-h1,d)))
      .scale(new Vector3(w,h,Math.hypot(d,h1-h0))).setPosition(p.x,(h0+h1)/2,p.z)
    backing.push({matrix,at:(x,y,z)=>new Vector3(x,y,z).applyMatrix4(matrix)})
  },beam(col,b,e,w,kind){
    pieces++
    if(kind!=='ashlar')return
    const start=at(b[0],b[2]),end=at(e[0],e[2])
    const axis=new Vector3(end.x-start.x,e[1]-b[1],end.z-start.z),length=axis.length()
    // El giro de area().beam deja una arista de la sección cuadrada
    // hacia el mar. Recorremos su eje de arriba abajo para medirla.
    const q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize())
    const matrix=new Matrix4().makeRotationFromQuaternion(q).scale(new Vector3(w,length,w))
      .setPosition((start.x+end.x)/2,(b[1]+e[1])/2,(start.z+end.z)/2)
    slabs.push({matrix,at:(x,y,t)=>new Vector3(x,-t,y).applyMatrix4(matrix)})
  }}
})

// Envolvente de la sillería antes del remate en f5798cce.
const old=[[13,10.45,28,13.36,3.16],[32,13.31,41,9.38,2.65],[41,9.38,47,9.74,2.04]]
function inside({x,y,z},[v0,u0,v1,u1,top]){
  const c=Math.cos(peirao.angle),s=Math.sin(peirao.angle)
  const u=(x-peirao.x)*c-(z-peirao.z)*s-u0
  const v=(x-peirao.x)*s+(z-peirao.z)*c-v0
  const a=u1-u0,b=v1-v0,len=Math.hypot(a,b)
  const out=(u*b-v*a)/len,along=(u*a+v*b)/len
  return out<=0&&out>=-5.76&&along>=-.02&&along<=len+.02&&y<=top&&y>=-2
}

test('Salgueirón · saliente y rampa quedan dentro de la sillería y sobre terreno seco',()=>{
  assert.equal(slabs.length,2)
  assert.equal(crown.length,1)
  assert.equal(backing.length,1)
  assert.ok(pieces<360)
  const [first,second]=slabs
  for(const [part,limit] of [[crown[0],old[0]],[backing[0],old[1]],[first,old[1]],[second,old[2]]]){
    for(const x of [-.5,.5])for(const y of [-.5,.5])for(let j=0;j<=64;j++){
      const point=part.at(x,y,j/64-.5)
      assert.ok(inside(point,limit))
      assert.ok(height(point.x,point.z)>.2)
    }
  }
  const inv=first.matrix.clone().invert()
  for(let i=1;i<32;i++){
    const p=backing[0].at(.38,.5,i/32-.5).applyMatrix4(inv)
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<.5)
  }
  const start=first.at(.5,.5,-.5),end=second.at(.5,.5,.5)
  const bend=first.at(.5,.5,.5),next=second.at(.5,.5,-.5)
  const run=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  assert.ok(Math.abs(run(start,bend)+run(next,end)-12.6)<.15)
  assert.ok(bend.distanceTo(next)<.05)
  assert.ok(start.y-end.y>1.8&&start.y-end.y<2.4)
  assert.ok(end.y<1.2&&end.y>height(end.x,end.z))
  assert.ok(second.at(.5,-.5,.5).y<height(end.x,end.z))
})

test('Salgueirón · la rampa y el hormigón dejan libres las dos bocas y el agua',()=>{
  const [north,south]=salgueironMouths()
  assert.ok(Math.hypot(north.x+4781.66208,north.z+1558.4944)<.001)
  assert.ok(Math.hypot(south.x+4782.51944,south.z+1545.77093)<.001)
  assert.ok(crown[0].at(0,-.5,0).y>1.845+.4)
  const scene=new Scene(),draw=salgueironWater(scene,height)
  const inverses=[...slabs,...crown,...backing].map(p=>p.matrix.clone().invert())
  const box=new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5))
  const triangle=new Triangle()
  for(const level of [0,.65,.94,1.2]){
    draw(-4750,-1536,27,()=>level,false)
    const [mesh]=scene.children,{index,drawRange,attributes}=mesh.geometry
    assert.equal(mesh.visible,level<1.045)
    assert.equal(drawRange.count,mesh.visible?index.count:0)
    for(let i=0;i<drawRange.count;i+=3)for(const inv of inverses){
      triangle.setFromAttributeAndIndices(attributes.position,index.getX(i),index.getX(i+1),index.getX(i+2))
      triangle.a.applyMatrix4(inv)
      triangle.b.applyMatrix4(inv)
      triangle.c.applyMatrix4(inv)
      assert.ok(!box.intersectsTriangle(triangle))
    }
  }
  const [mesh]=scene.children
  mesh.material.map.dispose()
  mesh.material.dispose()
  mesh.geometry.dispose()
})

test('Salgueirón · la vista del cantil reproduce el recorte del teleobjetivo desde el dique',()=>{
  function lens({ojo,mira,fov},aspect){
    const camera=new PerspectiveCamera(fov,aspect,.1,1000)
    camera.position.set(...ojo)
    camera.lookAt(...mira)
    camera.updateMatrixWorld()
    return camera
  }
  const full=lens(exterior.peirao,1882/1255),detail=lens(vistas.cantil,960/640)
  assert.deepEqual(full.position,detail.position)
  // Cangas. Galiza-55. Verificar las cuatro esquinas de la ventana
  // ante cualquier ajuste futuro de la cámara de la foto completa.
  for(const x of [0,1000])for(const y of [875,1205]){
    const p=new Vector3(2*x/1882-1,1-2*y/1255,.5).unproject(full).project(detail)
    assert.ok(Math.abs((p.x+1)*480-x*.96)<6)
    assert.ok(Math.abs((1-p.y)*320-160-(y-875)*.96)<6)
  }
})
