import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {sunk} from '../src/norte/morrazo-ground.ts'
import {bouzasWatch,bouzasPoint,carrier,terminal} from '../src/bouzas-site.ts'
import {carrierHull,parkedCar,hullCoating,stations} from '../src/ro-ro.ts'
import {openingView} from '../src/chart-sight.ts'
import {landmarks,sightline} from '../src/landmarks.ts'
import {starts} from '../src/navigation.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {base,height}=await coastField(await read('vigo'),await read('harbours'))

test('Bouzas tiene mar al pie del muro y tierra bajo la plataforma',()=>{
  for(let u=-terminal.length/2;u<=terminal.length/2;u+=.5){
    for(const v of [-6,-1,0]){
      const p=bouzasPoint(u,v)
      assert.equal(height(p.x,p.z),0)
    }
    for(let v=0;v<=terminal.depth;v+=2){
      const p=bouzasPoint(u,v)
      assert.ok(height(p.x,p.z)<terminal.top)
    }
    const edge=bouzasPoint(u,terminal.depth)
    assert.ok(height(edge.x,edge.z)>1.2)
  }
  // La malla de 32 m también cruza la zapata de Domaio. Comprobar
  // las tres cotas originales sin excluir ningún rectángulo de la ría.
  const domaio=new Map([['5568,-5120',1],['5600,-5120',2],['5600,-5088',1]])
  let changes=0
  for(let k=0;k<base.land.length;k++){
    if(!base.land[k]||base.land[k]===base.surface[k])continue
    const x=base.x0+k%base.width*base.step,z=base.z0+Math.floor(k/base.width)*base.step
    // The small harbours of morrazo.ts list their own vertices.
    if(sunk.some(p=>p[0]===x&&p[1]===z))continue
    // The built moles of Baiona, Canido, Panxón, Aldán and Ons also replace their coarse shoals.
    if(z>13000||(z=== -14816&&(x=== -16672||x=== -16640))||(x>= -6144&&x<= -5888&&z>=5440&&z<=5536)||(x>= -8096&&x<= -7904&&z>=11328&&z<=11424)||(x>= -7840&&x<= -7712&&z>= -4320&&z<= -4224))continue
    const point=x+','+z
    if(domaio.has(point)){
      assert.equal(base.land[k],domaio.get(point))
      assert.equal(base.surface[k],-2)
      domaio.delete(point)
      continue
    }
    assert.ok(Math.hypot(x-terminal.x,z-terminal.z)<490)
    assert.ok(base.land[k]>base.surface[k])
    changes++
  }
  assert.equal(domaio.size,0)
  assert.ok(changes>0&&changes<40)
})

test('El portacoches y los turismos tienen paños orientados y sin caras vacías',()=>{
  for(const geom of [carrierHull(),parkedCar()]){
    const {position:p,normal:n}=geom.attributes
    for(let i=0;i<p.count;i+=3){
      const vertex=k=>new T.Vector3().fromBufferAttribute(p,i+k)
      const t=new T.Triangle(vertex(0),vertex(1),vertex(2))
      assert.ok(t.getArea()>1e-6)
      const normal=t.getNormal(new T.Vector3())
      for(let j=0;j<3;j++){
        const v=new T.Vector3().fromBufferAttribute(n,i+j)
        assert.ok(Math.abs(v.length()-1)<1e-5&&normal.dot(v)>.66)
      }
    }
    geom.dispose()
  }
})

test('La planta de contacto del portacoches sigue la flotación y conserva el paso exterior',()=>{
  const mesh=new T.Mesh(carrierHull(),new T.MeshBasicMaterial())
  for(const [z,w] of stations.slice(1,-1))for(const sign of [-1,1]){
    const ray=new T.Raycaster(new T.Vector3(25*sign,.31,z),new T.Vector3(-sign,0,0))
    const hit=ray.intersectObject(mesh)[0]
    assert.ok(hit&&Math.abs(hit.point.x-w*sign)<.02)
    const p=bouzasPoint(z-94,-17.6-sign*w)
    assert.equal(height(p.x,p.z),0)
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('Los prismáticos de Bouzas encuadran de proa a popa también en vertical',()=>{
  const {place,mark}=openingView('bouzas')
  assert.equal(starts[place],bouzasWatch)
  assert.equal(openingView('terminal').place,place)
  assert.equal(landmarks[mark].x,carrier.x)
  const eye={...bouzasWatch,y:2.47}
  const mid=sightline(eye,landmarks[mark])
  assert.ok(Math.abs(mid.bearing-bouzasWatch.look)<1)
  for(const u of [-91,91])for(const v of [-15.8,15.8]){
    const corner=sightline(eye,{...bouzasPoint(u-94,v-17.6),y:20})
    assert.ok(Math.abs(corner.bearing-mid.bearing)<Math.atan(Math.tan(Math.PI/9)/3)*180/Math.PI)
  }
})

test('La pintura lleva UV finitas y el nombre se lee en el sentido de cada banda',()=>{
  const g=carrierHull(),{uv,position:p}=g.attributes
  for(let i=0;i<p.count;i++){
    assert.ok(uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1)
    if(Math.abs(p.getX(i))>14&&Math.abs(p.getZ(i))<52){
      assert.ok(Math.abs((uv.getX(i)-.5)*188+Math.sign(p.getX(i))*p.getZ(i))<.001)
    }
  }
  const map=hullCoating()
  assert.equal(map.colorSpace,T.NoColorSpace)
  assert.ok(map.generateMipmaps&&map.image.data.length<=1024*1024)
  g.dispose()
  map.dispose()
})