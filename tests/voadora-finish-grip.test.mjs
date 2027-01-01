import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {uniform} from 'three/tsl'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {launchHelm,launchRim} from '../src/launch-helm.ts'
import {launchPanel} from '../src/launch-panel.ts'
import {launchFittings} from '../src/launch-finish-fittings.ts'
import {gripMap} from '../src/launch-finish-grip.ts'

const bytes=readFileSync(new URL('../public/modelos/planeadora.glb',import.meta.url))
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
function rig(){
  const hull=new T.Group(),copy=scene.clone()
  copy.rotation.y=Math.PI
  hull.add(copy)
  launchPanel(hull)
  launchHelm(hull,0,1)
  const wheel=hull.getObjectByName('Volante · A Voadora')
  return {hull,wheel,g:wheel.geometry,mat:wheel.material}
}

test('Aro · el pespunte ocupa la cara interior y el relieve se suaviza a distancia',()=>{
  const map=gripMap(),{data,width:n,height}=map.image
  assert.equal(map,gripMap())
  assert.ok(map.generateMipmaps&&map.minFilter===T.LinearMipmapLinearFilter)
  assert.equal(map.anisotropy,1,'El muestreo debe admitir los UV constantes de los radios')
  assert.equal(map.wrapS,T.RepeatWrapping)
  assert.equal(map.wrapT,T.RepeatWrapping)
  assert.ok(n===height&&data.byteLength<=256*256*4)
  let stitches=0,fine=0,distant=0
  // Promedia las dos pendientes sobre cuadros de unos 6 mm de lado.
  // Así se detectan tanto un relieve plano como una inclinación fija.
  const span=n/16
  for(let y=0;y<n;y+=span)for(let x=0;x<n;x+=span)for(let c=0;c<2;c++){
    let sum=0
    for(let j=y;j<y+span;j++)for(let i=x;i<x+span;i++){
      const k=4*(j*n+i),slope=(data[k+c]-127.5)/255
      sum+=slope
      fine+=slope*slope
      if(c===0&&data[k+3]>127){
        assert.ok(j/n>.38&&j/n<.49)
        if(j===7*n/16&&data[4*(j*n+(i+1)%n)+3]<=127)stitches++
      }
    }
    distant+=sum*sum/(span*span)
  }
  assert.equal(stitches,12)
  assert.ok(Math.sqrt(fine/(2*n*n))>.035&&distant<fine*.06)
})

test('Aro · una sola malla y una textura para el grano, la rugosidad y el hilo',()=>{
  const {hull,wheel,g,mat}=rig(),wet=uniform(0)
  const {position,normal,color,finish}=g.attributes,index=g.index
  const count=hull.children.length,panel=hull.getObjectByName('Instrumentos · A Voadora')
  const ink=panel.material.emissiveNode
  launchFittings(hull,wet)
  assert.equal(wheel.geometry,g)
  assert.equal(wheel.material,mat)
  assert.equal(hull.children.length,count)
  assert.equal(panel.material.emissiveNode,ink)
  assert.equal(g.groups.length,0)
  assert.equal(g.index,index)
  assert.equal(index.count,2576*3)
  for(const a of [position,normal,color,finish])assert.ok(Object.values(g.attributes).includes(a))
  const textureNodes=new Set()
  for(const node of [mat.colorNode,mat.roughnessNode,mat.normalNode]){
    let rain=false
    node.traverse(child=>{
      if(child===wet)rain=true
      if(child.isTextureNode)textureNodes.add(child)
    })
    assert.ok(rain)
  }
  assert.equal(textureNodes.size,1)
  assert.equal([...textureNodes][0].value,gripMap())
  mat.metalnessNode.traverse(node=>assert.ok(!node.isTextureNode))
})

test('Aro · giro solidario y continuidad de las dos vueltas sin coordenadas en el acero',()=>{
  const {hull,g}=rig()
  launchFittings(hull)
  const {position:p,finish,gripLoop:uv}=g.attributes
  assert.equal(uv.array.byteLength,8208)
  const fixed=uv.array.slice()
  for(const steer of [-1,-.5,0,.5,1]){
    launchHelm(hull,steer,1)
    const wheel=hull.getObjectByName('Volante · A Voadora')
    assert.deepEqual(uv.array,fixed)
    assert.ok(Math.abs(wheel.rotation.z+.42*steer)<1e-6)
  }
  let rim=0
  for(let i=0;i<p.count;i++){
    if(finish.getY(i)>.08||Math.hypot(p.getX(i),p.getY(i))<.13){
      assert.equal(uv.getX(i)+uv.getY(i),0)
      continue
    }
    const u=uv.getX(i)*2*Math.PI,v=uv.getY(i)*2*Math.PI
    const r=launchRim.radius+.016*Math.cos(v)
    const want=new T.Vector3(r*Math.cos(u),r*Math.sin(u),.016*Math.sin(v))
    assert.ok(want.distanceTo(new T.Vector3().fromBufferAttribute(p,i))<.00001)
    if(i%65)assert.ok(uv.getX(i)>uv.getX(i-1))
    if(i>=65)assert.ok(uv.getY(i)>uv.getY(i-65))
    rim++
  }
  assert.equal(rim,65*13)
})

test('Aro · si cambia la geometría se conserva el acabado liso',()=>{
  const {hull,g,mat}=rig()
  g.attributes.position.setZ(82,.031)
  launchFittings(hull)
  assert.equal(g.hasAttribute('gripLoop'),false)
  assert.equal(mat.colorNode,null)
  assert.equal(mat.normalNode,null)
})
