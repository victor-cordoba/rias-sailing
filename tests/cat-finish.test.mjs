import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three/webgpu'
import {catHulls,deckTop} from '../src/cat-hulls.ts'
import {catFrame,catSkin,patin,fabric,bow} from '../src/cat-lines.ts'
import {buildCat} from '../src/cat16.ts'
import {axle,barY,shaft} from '../src/cat-rig.ts'

test('Cat 16 · carenas intactas, dibujo sobre ambas aletas y relieve solo en cubierta',()=>{
  const group=new T.Group()
  catHulls(group)
  assert.equal(group.children.length,1)
  const hulls=group.children[0]
  assert.equal(hulls.userData.topsides,true)
  assert.equal(hulls.material.vertexColors,true)
  const {position:p,normal:n,deckGrip:grip,color:c}=hulls.geometry.attributes
  assert.equal(grip.count,p.count)
  for(const side of [-1,1]){
    let deck=0,skin=0,paint=0,lip=0
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i),x=side*p.getX(i),y=p.getY(i)
      if(x<0)continue
      const frame=catFrame(z)
      if(grip.getX(i)){
        assert.ok(y>frame.edge+.02&&Math.abs(x-patin)<.82*frame.w)
        // The top of the lid: the tread stays level.
        assert.ok(Math.abs(y-frame.edge-deckTop)<.0025)
        assert.ok(n.getY(i)>Math.cos(Math.PI/6))
        deck++
      }
      // The lid comes down outside the hull and overhangs the topsides.
      if(Math.abs(z)<2&&y>frame.edge-.03&&y<frame.edge)lip=Math.max(lip,Math.abs(x-patin)-frame.w)
      if(y>frame.edge-.03||Math.abs(z)>=-bow-1e-4)continue
      const vinyl=c.getZ(i)<.7
      const f=(x-patin-(vinyl?.0016:0))/frame.w
      assert.ok(Math.abs(catSkin(frame,f)-y)<.00005)
      if(vinyl){
        assert.ok(f>0&&z>0&&y>0&&side*n.getX(i)>0)
        paint++
      }else skin++
    }
    assert.ok(deck>200&&skin>1000&&paint>200)
    assert.ok(lip>.015&&lip<.025)
  }
})

test('Cat 16 · la trama conserva los apoyos y los herrajes siguen el eje de cada pala',()=>{
  const group=new T.Group(),boom=new T.Group(),tiller=new T.Group()
  group.add(tiller,boom)
  const steer=buildCat(group,tiller,boom)
  const bed=group.getObjectByName('Cat 16 · Trampolín')
  const {position:p}=bed.geometry.attributes
  for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(fabric(p.getX(i),p.getZ(i))-p.getY(i))<1e-6)
  }
  assert.equal(bed.material.map,bed.material.bumpMap)
  assert.ok(bed.material.map.generateMipmaps)
  const {data}=bed.material.map.image
  let holes=0
  for(let i=3;i<data.length;i+=4)if(data[i]===0)holes++
  assert.equal(holes*16,data.length/4)
  assert.ok(bed.material.alphaTest>0&&bed.material.alphaTest<.5)
  for(const helm of [-1,-.42,0,.63,1]){
    steer(helm)
    group.updateMatrixWorld()
    const [port,starboard,cross]=tiller.children
    for(const [stock,side] of [[port,-1],[starboard,1]]){
      const pin=new T.Vector3(side*patin,axle[1],axle[2])
      assert.ok(stock.localToWorld(new T.Vector3()).distanceTo(pin)<1e-6)
      const handle=stock.localToWorld(new T.Vector3(0,barY-axle[1],-shaft))
      const joint=cross.localToWorld(new T.Vector3(side*patin,0,0))
      assert.ok(handle.distanceTo(joint)<1e-6)
      const box=new T.Box3().setFromObject(stock,true)
      assert.ok(Math.abs(box.min.y+.555)<1e-6)
    }
  }
})
