import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {coamings} from '../src/j80-coaming.ts'
import {station} from '../src/lines-plan.ts'
import {drum} from '../src/sheet-route.ts'
import mould from '../src/j80-mould.json' with {type:'json'}

test('J/80 · el molde de Blender da dos brazolas simétricas, cerradas y dentro de la manga',()=>{
  const {geometry:g}=coamings(),n=mould.points.length
  const {position:p,normal,deckGrip}=g.attributes
  assert.equal(p.count,2*n)
  assert.ok(n<=6000&&mould.mark.length<=18)
  const edges=new Map(),v=new T.Vector3()
  for(let i=0;i<n;i++){
    const x=p.getX(i),z=p.getZ(i)
    assert.equal(x,-p.getX(i+n))
    assert.equal(z,p.getZ(i+n))
    assert.equal(p.getY(i),p.getY(i+n))
    assert.ok(x>.77&&x<station(z).beam-.055)
    assert.ok(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<1e-5)
    if(deckGrip.getX(i)>.85)assert.ok(normal.getY(i)>.77)
  }
  const tri=new T.Triangle()
  for(let i=0;i<g.index.count;i+=3){
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
    tri.setFromAttributeAndIndices(p,a,b,c)
    assert.ok(tri.getArea()>1e-10)
    for(const [j,k] of [[a,b],[b,c],[c,a]]){
      const key=j+','+k
      assert.equal(edges.has(key),false)
      edges.set(key,k+','+j)
    }
  }
  for(const reverse of edges.values())assert.ok(edges.has(reverse))
})

test('J/80 · las dos caras superiores quedan a la vista y libres de los winches',()=>{
  const pair=coamings(),ray=new T.Raycaster()
  for(const side of [-1,1]){
    const [x,,z]=drum(false,side)
    for(let i=0;i<32;i++){
      const a=2*Math.PI*i/32
      ray.set(new T.Vector3(x+.111*Math.cos(a),1.2,z+.111*Math.sin(a)),new T.Vector3(0,-1,0))
      assert.equal(ray.intersectObject(pair).length,0)
    }
    for(const [aft,h] of [[.65,.925],[1.33,.901],[2.02,.866]]){
      ray.set(new T.Vector3(side*.963,1.2,aft),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(pair)[0]
      assert.ok(Math.abs(hit.point.y-h)<.006)
      assert.ok(hit.face.normal.y>.9)
    }
  }
})

test('J/80 · mapas locales legibles como WebP y separados de la escena de estudio',()=>{
  for(const texture of ['sole-color','sole-normal','sole-rough','contact','weave','satin','veneer','polyester']){
    const file=readFileSync(new URL('../public/j80/'+texture+'.webp',import.meta.url))
    assert.equal(file.toString('ascii',0,4),'RIFF')
    assert.equal(file.toString('ascii',8,12),'WEBP')
    assert.equal(file.readUInt32LE(4)+8,file.length)
  }
})
