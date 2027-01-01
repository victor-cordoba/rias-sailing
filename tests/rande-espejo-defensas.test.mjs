import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {bridgeLight,dolphinCover,dolphinPlan} from '../src/bridge-light.ts'
import {Fn,vec3,vec4} from 'three/tsl'
import {bridgeExposure,randeImage} from '../src/rande-espejo.ts'
import {dolphins,dolphinCrown} from '../src/rande-balizas-site.ts'
import {rande} from '../src/navigation.ts'
import {buildRande} from '../src/rande.ts'

const a=rande.bearing*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
const ray=(u,h,v)=>new T.Vector3(u*s+v*c,h,-u*c+v*s)
const point=(u,v)=>[rande.x+u*s+v*c,rande.z-u*c+v*s]

test('Las cuatro defensas usan la misma ortofoto, anchura y cota que el hormigón',()=>{
  const scene=new T.Scene()
  const structure=buildRande(scene,[]).structure
  scene.updateMatrixWorld()
  const mesh=structure.getObjectByName('Rande · duques de alba')
  assert.equal(dolphinPlan.feet.length,4)
  for(const [i,{x,z,beam}] of dolphins.entries()){
    const foot=dolphinPlan.feet[i]
    assert.deepEqual([foot.x,foot.z,foot.wide],[x,z,beam/2])
    const [east,south]=point(x,z)
    const top=new T.Raycaster(new T.Vector3(east,9,south),ray(0,-1,0)).intersectObject(mesh)[0]
    assert.ok(Math.abs(top.point.y-dolphinCrown)<.001)
    // El rayo nace fuera de la defensa. Antes de alcanzar la cornisa
    // recorre el hormigón de la cara o pasa por el agua del chaflán.
    for(let j=0;j<16;j++)for(const side of [-9,-7.15,-6.8,-6.08,-5.37,-4.21,0,4.21,5.37,6.08,6.8,7.15,9]){
      const dx=Math.sin(j*Math.PI/8),dz=Math.cos(j*Math.PI/8)
      const u=x+dz*side-18*dx,v=z-dx*side-18*dz
      const [east,south]=point(u,v)
      for(const y of [-1.8,2.3]){
        const cast=new T.Raycaster(new T.Vector3(east,y,south),ray(dx,.045,dz).normalize())
        const hit=cast.intersectObject(mesh).some(p=>p.point.y<=dolphinCrown)
        const t=.5*(dolphinCrown-y)/.045
        assert.equal(dolphinCover(u,v,dx*t,dz*t)>.5,hit,dolphins[i].id+' '+[j,side,y])
      }
    }
  }
})

test('Al subir la marea se acortan la sombra solar y la imagen devuelta por la ola',()=>{
  for(const {x,z,beam} of dolphins){
    const side=Math.sign(z),p=point(x,z-side*(beam/2+3))
    const sun=ray(0,1,side).normalize()
    assert.equal(bridgeLight(sun,1,0)(...p),.51)
    assert.equal(bridgeLight(sun,1,2.3)(...p),1)
    assert.equal(bridgeLight(sun,0,0)(...p),1)
    const level=dolphinCrown-3
    assert.ok(Math.abs(bridgeLight(sun,1,level)(...p)-.755)<1e-8)
    assert.equal(bridgeLight(sun,1,dolphinCrown)(...p),1)
    // La normal que aleja el rayo del duque no devuelve su imagen.
    for(const y of [-1.8,0,2.3]){
      const t=.5*(dolphinCrown-y)
      const v=z-side*(beam/2+3)
      assert.equal(dolphinCover(x,v,0,side*t),+(y<level))
      assert.equal(dolphinCover(x,v,0,-side*t),0)
    }
  }
})

test('Cine conserva el espejo del modelo y Ahorro recibe solo una imagen de la defensa',()=>{
  for(const {x,z,beam} of dolphins){
    const side=Math.sign(z),p=point(x,z-side*(beam/2+3))
    const reflected=ray(0,1,side).normalize(),down=ray(0,-1,0)
    const regular=bridgeLight(down,1)
    const saving=bridgeLight(down,1,0,true)
    assert.equal(bridgeExposure(...p,1,0,.16),0)
    assert.ok(bridgeExposure(...p,2,0,.16)>0)
    assert.equal(bridgeExposure(...p,3,0,.16),0)
    assert.equal(regular(...p,reflected,.8),1)
    assert.equal(saving(...p,reflected,0),1)
    assert.equal(saving(...p,reflected,.8),1-.56*.8)
    assert.equal(saving(...p,down,.8),1)
    assert.equal(bridgeLight(down,1,2.3,true)(...p,reflected,.8),1)
  }
})

test('El Sol vertical conserva las esquinas, los pasos junto a las pilas y el vano',()=>{
  const shade=bridgeLight(ray(0,1,0),1)
  for(const {x,z,beam} of dolphins){
    const sign=x<0?1:-1
    assert.equal(shade(...point(x,z)),.51)
    assert.equal(shade(...point(x+sign*5.4,z+beam/2-1)),.51)
    assert.equal(shade(...point(x-sign*5.4,z+beam/2-1)),1)
    assert.equal(shade(...point(x,Math.sign(z)*28)),1)
  }
  for(let x=-140;x<=150;x+=2)for(const z of [-44,41])assert.equal(shade(...point(x,z)),1)
})

test('GLSL y WGSL reciben los cuatro emplazamientos en la misma pasada sin consultar texturas',()=>{
  // Generar el código de la máscara de rande-espejo-medidas en Node.
  // No inicializar un contexto gráfico ni sustituir la prueba sobre agua.
  for(const forceWebGL of [true,false]){
    const canvas={width:480,height:320,style:{},addEventListener(){},removeEventListener(){}}
    const renderer=new T.WebGPURenderer({canvas,forceWebGL})
    const mirror=randeImage(),sea=new T.MeshStandardNodeMaterial()
    sea.outputNode=Fn(()=>vec4(vec3(mirror.sample().a),1))()
    const plane=new T.Mesh(new T.PlaneGeometry(5000,5000),sea)
    const builder=renderer.backend.createNodeBuilder(plane,renderer)
    builder.camera=new T.PerspectiveCamera(50,1.5,.075,3600)
    builder.scene=new T.Scene()
    builder.build()
    const code=builder.fragmentShader
    assert.ok(code.includes('reflectVector'))
    for(const {x,z} of dolphins)for(const n of [x,z,dolphinCrown])assert.ok(code.includes(String(n)),String(n))
    assert.doesNotMatch(code,/\btexture\w*\s*\(/)
    plane.geometry.dispose()
    sea.dispose()
  }
})
