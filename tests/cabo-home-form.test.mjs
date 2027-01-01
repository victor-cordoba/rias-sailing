import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {Mesh,Raycaster,Scene,Vector3} from 'three/webgpu'
import {caboHomeScene} from '../src/cabo-home.ts'
import {caboHomeForm} from '../src/cabo-home-form.ts'
import {caboHome as site,homePoint} from '../src/cabo-home-site.ts'
import {vistas} from '../scripts/qa/cabo-home-vistas.mjs'
import {riaBeacons,shining} from '../src/beacons.ts'
import {coastField} from '../src/height-field.ts'

const load=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const [base,...patches]=await Promise.all(['vigo','harbours','cies','alcabre','toralla','baiona','cabos'].map(load))
const {height}=await coastField(base,patches.join('\n'))
const near=caboHomeForm(height,true),far=caboHomeForm(height,false)
const approx=(n,expected,d=.001)=>assert.ok(Math.abs(n-expected)<d,n+' frente a '+expected)
const up=new Vector3(0,1,0)
function probe(g,[u,y,v],direction=[0,0,-1]){
  const p=new Vector3(u,y,v).applyAxisAngle(up,site.yaw),d=new Vector3(...direction).normalize().applyAxisAngle(up,site.yaw)
  const hit=new Raycaster(p,d).intersectObject(new Mesh(g),false)[0]
  assert.ok(hit,'Rayo desde '+[u,y,v])
  const q=hit.point.applyAxisAngle(up,-site.yaw),i=hit.face.a
  const tag=g.attributes.detalleHome
  return {x:q.x,y:q.y,z:q.z,lime:tag.getX(i),blue:tag.getY(i),glass:tag.getZ(i),signal:tag.getW(i)}
}

test('Cabo Home · la torre se apoya en la tesela 2-3 y su frente mira a la senda de la PNOA',()=>{
  const p=homePoint(0,10)
  approx(Math.atan2(p.x-site.x,site.z-p.z)*180/Math.PI,162)
  approx(height(site.x,site.z),20.77,.05)
  const reads=Array.from({length:360},(_,i)=>{
    const a=i*Math.PI/180,p=homePoint(site.radius*Math.sin(a),site.radius*Math.cos(a))
    return height(p.x,p.z)
  })
  for(const g of [near,far]){
    assert.ok(g.boundingBox.min.y<Math.min(...reads)-.2)
    assert.ok(Math.max(...reads)<site.deck-.06)
    for(const [v,y] of [[2.25,21.8],[3.3,21.67],[3.7,21.54],[4.16,21.41]]){
      approx(probe(g,[0,23,v],[0,-1,0]).y,y)
      const p=homePoint(0,v)
      assert.ok(y>height(p.x,p.z))
    }
    // El murete queda al lado del camino. La luz de paso llega a la puerta.
    assert.ok(probe(g,[0,22.15,7]).z<1.6)
    // Medir desde el centro, sin arrancar el rayo dentro del murete.
    for(const side of [-1,1])approx(probe(g,[0,22.04,2.85],[side,0,0]).x,side*1.106,.01)
    // El peralte del terreno sin tratar supera el medio metro.
    const left=probe(g,[-.94,22,6.5],[0,-1,0]).y
    const right=probe(g,[.94,22,6.5],[0,-1,0]).y
    approx(left,right)
    approx(left,21.434,.005)
  }
})

test('Cabo Home · tres ventanas retranqueadas, cerco azul, puerta y reverso de cal',()=>{
  for(const h of [27.1,30.8,34.4]){
    const pane=probe(near,[0,h+.14,4]),trim=probe(near,[.26,h+.14,4])
    assert.equal(pane.glass,1)
    assert.equal(pane.signal,0)
    assert.equal(trim.blue,1)
    assert.ok(trim.z-pane.z>.12&&trim.z-pane.z<.22)
    assert.equal(probe(near,[0,h,-3],[0,0,1]).lime,1)
  }
  assert.ok(probe(near,[0,23.4,4]).z<1.44)
  assert.equal(probe(near,[.415,23.4,4]).blue,1)
})

test('Cabo Home · la barandilla y la escalera dejan pasar luz entre sus elementos',()=>{
  for(const y of [37.23,37.67])approx(probe(near,[0,y,3]).z,site.rail+.016,.004)
  assert.ok(probe(near,[0,37.47,3]).z<.2)
  for(let n=0;n<5;n++)approx(probe(near,[.07,36.60-.29*n,.98]).z,.856,.005)
  assert.ok(probe(near,[.07,36.45,.98]).z<.49)
})

test('Cabo Home · los dos niveles conservan una sola óptica activa centrada en 04760',()=>{
  const [front]=riaBeacons.filter(s=>s.code==='04760')
  assert.deepEqual([site.x,site.y,site.z],[front.x,front.y,front.z])
  for(const g of [near,far]){
    const hit=probe(g,[0,site.y,.31])
    assert.equal(hit.signal,1)
    assert.ok(hit.z>.06&&hit.z<.1)
    const {position:p,detalleHome:t}=g.attributes
    for(let i=0;i<p.count;i++)if(t.getW(i)){
      assert.ok(Math.hypot(p.getX(i),p.getZ(i))<.1)
      assert.ok(Math.abs(p.getY(i)-front.y)<.09)
    }
  }
})

test('Cabo Home · superficies orientadas, formatos alineados y un lote por distancia',()=>{
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3()
  for(const g of [near,far]){
    const {position:p,normal:r}=g.attributes
    assert.equal(g.groups.length,0)
    assert.ok(g.index.array instanceof Uint16Array)
    const bytes=Object.values(g.attributes).reduce((sum,v)=>sum+v.array.byteLength,g.index.array.byteLength)
    assert.ok(bytes<=(g===near?400000:70000))
    assert.ok(g.index.count/3<=(g===near?7200:1200))
    for(const v of Object.values(g.attributes)){
      assert.equal(v.count,p.count)
      assert.equal(v.itemSize*v.array.BYTES_PER_ELEMENT%4,0)
      assert.ok(v.array.every(Number.isFinite))
    }
    for(let i=0;i<r.count;i++)approx(n.fromBufferAttribute(r,i).length(),1)
    for(let i=0;i<g.index.count;i+=3){
      const j=g.index.getX(i),k=g.index.getX(i+1),l=g.index.getX(i+2)
      a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,k);c.fromBufferAttribute(p,l)
      b.sub(a).cross(c.sub(a))
      assert.ok(b.lengthSq()>1e-16,'Triángulo nulo '+i/3)
      assert.ok(b.dot(n.fromBufferAttribute(r,j))>0,'Normal invertida '+i/3)
    }
  }
})

test('Cabo Home · una torre visible en la enfilación aunque Rodas quede fuera de alcance',()=>{
  const scene=new Scene(),move=caboHomeScene(scene,height)
  const visible=()=>scene.children.filter(o=>o.visible)
  move(0,0)
  assert.equal(scene.children.length,0,'sin mallas en Vigo')
  const [x,,z]=vistas['home-eje'].ojo
  assert.ok(Math.hypot(x+14300,z-2400)>4700)
  move(x,z)
  const [outline]=visible()
  assert.equal(outline.geometry.index.count,far.index.count)
  for(const distance of [1450,645,623]){move(site.x+distance,site.z);assert.deepEqual(visible(),[outline])}
  move(site.x+600,site.z)
  const [gallery]=visible()
  assert.equal(gallery.geometry.index.count,near.index.count)
  for(const distance of [120,640,705]){move(site.x+distance,site.z);assert.deepEqual(visible(),[gallery])}
  for(const distance of [733,1420,3900]){move(site.x+distance,site.z);assert.deepEqual(visible(),[outline])}
  move(0,0)
  assert.equal(visible().length,0)
  move(x,z)
  assert.equal(scene.children.length,2)
  assert.deepEqual(visible(),[outline])
})

test('Cabo Home · la enfilación conserva los dos períodos y los tiempos de luz de la carta',()=>{
  const pair=['04760','04761'].map(code=>riaBeacons.find(light=>light.code===code))
  assert.deepEqual(pair.map(b=>b.rhythm),[[[1,2]],[[4.5,1.5]]])
  for(const t of [0,6,24,600]){
    // El visor distingue la primera ocultación incluso al doblar el ciclo.
    assert.equal(shining(pair[0].rhythm,t+1.1),0)
    assert.equal(shining(pair[0].rhythm,t+3.5),1)
    assert.equal(shining(pair[1].rhythm,t+4.35),1)
    assert.equal(shining(pair[1].rhythm,t+4.55),0)
  }
  for(const [shot,expected] of [['home-eje',[true,true]],['home-subrido',[false,true]],['home-oscuro',[false,false]]]){
    const seen=pair.map(b=>shining(b.rhythm,vistas[shot].segundos)>.5)
    assert.deepEqual(seen,expected,shot)
  }
})
