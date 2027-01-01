import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DataTexture,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu'
import {aleman,alemanLocal,alemanPoint,clearAlemanCrown} from '../src/rande-aleman-site.ts'
import {alemanFrame} from '../src/rande-aleman.ts'
import {loadingPiers} from '../src/rande-cargadero-surface.ts'
import {coastField} from '../src/height-field.ts'

const approx=(a,b,eps=.00001)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
const {lod}=alemanFrame()
const [detail,silhouette]=lod.levels.map(level=>level.object)
// Las comprobaciones en coordenadas locales no dependen del orden de construcción.
function down(mesh,u,v){
  const ray=new Raycaster(new Vector3(v,35,-u),new Vector3(0,-1,0))
  return ray.intersectObject(mesh,false).map(hit=>hit.point.y)
}

test('Las dos cabezas y la caseta caen sobre las medidas de las ortofotos',()=>{
  const {lod:world}=alemanFrame()
  world.updateMatrixWorld()
  for(const [u,x,z] of [[0,5614.78,-4479.51],[14.5,5617.70,-4493.71],
    [29,5620.61,-4507.92],[31.5,5621.11,-4510.37]]){
    const p=world.localToWorld(new Vector3(0,0,-u))
    approx(p.x,x,.025)
    approx(p.z,z,.025)
    const q=alemanPoint(u,-4.1),local=alemanLocal(q.x,q.z)
    approx(local.u,u)
    approx(local.v,-4.1)
  }
})

test('La cabeza del pórtico y el estribo reciben las dos vigas sin huecos ni losas duplicadas',()=>{
  for(const mesh of [detail,silhouette]){
    for(const v of [-2.51,2.51]){
      for(const u of [.67,1.01,1.07,7.25,13.39,13.49,14.5,15.6,21.75,27.91,28,29.42,30.1,30.91,31.22]){
        const deck=down(mesh,u,v).filter(y=>Math.abs(y-aleman.deck)<.001)
        assert.equal(deck.length,1,'contacto en '+u+', '+v)
      }
    }
    for(const u of [7.25,21.75])for(const v of [-.81,0,.81])
      assert.equal(down(mesh,u,v).length,0,'hueco central en '+u)
    approx(down(mesh,30.33,.22)[0],aleman.deck+1.94)
    assert.equal(down(mesh,31.6,1.1).length,0)
  }
})

test('Las patas penetran el relieve de Redondela, fuera del agua navegable',async()=>{
  const read=k=>readFileSync(new URL('../src/'+k+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(read('vigo'),read('harbours'))
  for(const u of [aleman.span,aleman.span*2])for(const v of [-5.72,5.72]){
    const {x,z}=alemanPoint(u+.53,v),h=height(x,z)
    assert.ok(h>6.5)
    for(const m of [detail,silhouette]){
      const hits=new Raycaster(new Vector3(v,0,-u-.53),new Vector3(0,1,0)).intersectObject(m,false)
      assert.ok(hits[0].point.y<h-.44)
      assert.ok(hits.some(hit=>hit.point.y>h))
    }
  }
})

test('El cargadero comparte la carga de Coto Wagner y mantiene su perfil lejano en una sola malla',()=>{
  const [other,old]=loadingPiers()
  assert.match(other.name,/Coto Wagner/)
  assert.match(old.name,/del Alemán/)
  const camera=new PerspectiveCamera()
  old.updateMatrixWorld()
  for(const [distance,level] of [[600,0],[820,1],[695,1],[540,0],[12000,2]]){
    camera.position.copy(old.position).add(new Vector3(0,0,-distance))
    camera.updateMatrixWorld()
    old.update(camera)
    assert.equal(old.getCurrentLevel(),level)
    assert.equal(old.levels.filter(it=>it.object.visible).length,1)
  }
  for(const [mesh,limit] of [[detail,2100],[silhouette,440]]){
    const p=mesh.geometry.attributes
    assert.ok(p.position.count/3<=limit)
    assert.equal(p.position.count,p.cargoFinish.count)
    assert.ok(p.normal.array.every(Number.isFinite))
    assert.equal(mesh.children.length,0)
  }
  const model=alemanFrame(),map=new DataTexture()
  let released=false
  map.addEventListener('dispose',()=>{released=true})
  model.paint({hormigon:map,'hormigon-relieve':map,lavado:map,acero:map})
  const [a,b]=model.lod.levels
  assert.equal(a.object.material,b.object.material)
  assert.ok(a.object.material.isMeshStandardNodeMaterial)
  assert.equal(released,false)
})

test('El arbolado deja libres las patas y los dos tableros desde cualquier rumbo',async()=>{
  const read=k=>readFileSync(new URL('../src/'+k+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(read('vigo'),read('harbours'))
  // Muestras de stands sobre el color de ria.webp. Solo las primeras
  // cuatro invaden el gálibo. Las siguientes cinco delimitan el claro.
  const positions=[
    [5616.2977,-4500.7228,5.9102,21.7612],[5625.7275,-4513.6481,7.0978,23.8482],
    [5622.4699,-4482.5019,14.9919,20.1291],[5617.8204,-4470.5589,8.8979,16.9407],
    [5595.0542,-4495.7586,8.6632,20.3567],[5635.3149,-4489.7276,15.7432,15.9539],
    [5592.2622,-4463.2224,8.9839,20.9285],[5636.5669,-4461.7432,13.9013,21.6921],
    [5631.3149,-4455.9714,5.2689,16.5945]
  ]
  function overlap(tree,mesh){
    const {u,v}=alemanLocal(tree.x,tree.z)
    const p=mesh.geometry.attributes.position
    // Cilindro que barre el plano de hojas frente a las cajas de cada
    // triángulo. La malla usa v, altura y -u en ejes locales.
    for(let i=0;i<p.count;i+=3){
      const xs=[p.getX(i),p.getX(i+1),p.getX(i+2)]
      const ys=[p.getY(i),p.getY(i+1),p.getY(i+2)]
      const zs=[p.getZ(i),p.getZ(i+1),p.getZ(i+2)]
      if(Math.min(...ys)>tree.y+tree.h*1.03||Math.max(...ys)<tree.y-tree.h*.09)continue
      const dx=Math.max(0,Math.min(...xs)-v,v-Math.max(...xs))
      const dz=Math.max(0,Math.min(...zs)+u,-u-Math.max(...zs))
      if(Math.hypot(dx,dz)<tree.w/2)return true
    }
    return false
  }
  for(const [i,[x,z,h,w]] of positions.entries()){
    const tree={x,z,y:height(x,z),h,w,yaw:.21,tint:0xaabbcc}
    const old={...tree}
    assert.equal(overlap(old,detail),i<4,'muestra de partida '+i)
    clearAlemanCrown(tree,height)
    if(i>=4)assert.deepEqual(tree,old)
    assert.equal(tree.y,height(tree.x,tree.z))
    assert.ok(tree.w>5&&tree.h>4)
    for(const mesh of [detail,silhouette])assert.ok(!overlap(tree,mesh),'copa '+i)
  }
})
