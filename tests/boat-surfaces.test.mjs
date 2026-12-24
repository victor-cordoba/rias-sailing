import test from 'node:test'
import {jibRun} from '../src/cat-jib-sheet.ts'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three/webgpu'
import {fleet} from '../src/fleet.ts'
import {deckBatch} from '../src/deck.ts'
import atlas from '../src/deck-atlas.json' with {type:'json'}
import {buildDinghy} from '../src/dinghy.ts'
import {catCrew} from '../src/cat-crew.ts'
import {fabric} from '../src/cat-lines.ts'
import {start} from '../src/sim.ts'

test('Herrajes · cada canto cierra las seis caras con la normal exterior y respeta las dimensiones',()=>{
  const group=new T.Group(),parts=deckBatch(group,.46,.3)
  parts.box(0,0,0,.12,.042,.34,0xaabbcc)
  parts.finish()
  const g=group.children[0].geometry,{position:p,normal}=g.attributes
  assert.equal(p.count,24)
  assert.equal(g.index.count,44*3)
  g.computeBoundingBox()
  assert.ok(g.boundingBox.getSize(new T.Vector3()).distanceTo(new T.Vector3(.12,.042,.34))<1e-7)
  const edges=new Set()
  for(let i=0;i<g.index.count;i+=3){
    const row=[0,1,2].map(k=>g.index.getX(i+k))
    const tri=new T.Triangle(...row.map(n=>new T.Vector3().fromBufferAttribute(p,n)))
    assert.ok(tri.getArea()>1e-7)
    const outward=tri.getNormal(new T.Vector3())
    assert.ok(tri.getMidpoint(new T.Vector3()).dot(outward)>0)
    for(const [j,a] of row.entries()){
      const b=row[(j+1)%3]
      assert.ok(outward.dot(new T.Vector3().fromBufferAttribute(normal,a))>.57)
      assert.ok(!edges.has(a+':'+b))
      edges.add(a+':'+b)
    }
  }
  for(const edge of edges)assert.ok(edges.has(edge.split(':').reverse().join(':')))
})

test('Las cuatro sombras horneadas cubren la eslora y manga sin distorsionar la escala',()=>{
  assert.deepEqual(Object.keys(atlas).sort(),Object.keys(fleet).sort())
  for(const [id,{span,length,width,height}] of Object.entries(atlas)){
    assert.ok(span>=fleet[id].beam&&length>=fleet[id].length)
    assert.ok(Math.abs(span/width-length/height)<1e-6)
    const name=id==='j80'?'contact':'contact-'+id
    const file=readFileSync(new URL('../public/j80/'+name+'.webp',import.meta.url))
    assert.equal(file.toString('ascii',8,16),'WEBPVP8 ')
    assert.equal(file.readUInt16LE(26)&0x3fff,width)
    assert.equal(file.readUInt16LE(28)&0x3fff,height)
  }
})

test('ILCA · la aduja descansa en el pozo y recibe el chicote en ambas amuras',()=>{
  const boat=new T.Group(),boom=new T.Group(),tiller=new T.Group()
  boat.add(tiller,boom)
  boom.position.set(0,.9,-1.22)
  const change=buildDinghy(boat,tiller,boom)
  const coil=boat.getObjectByName('Cabos de labor')
  const sheet=boat.getObjectByName('ILCA · escota, carro y mandos')
  const position=coil.geometry.attributes.position
  const centre=new T.Vector3()
  for(let i=0;i<8;i++)centre.add(new T.Vector3().fromBufferAttribute(position,i))
  centre.divideScalar(8)
  for(let i=0;i<position.count;i++)assert.ok(position.getY(i)>.0517&&position.getY(i)<.081)
  for(const a of [-.8,0,.8]){
    boom.rotation.y=a
    change(.13,.5,1,0,[a,.64,.39])
    const m=new T.Matrix4()
    sheet.getMatrixAt(sheet.count-1,m)
    assert.ok(new T.Vector3(0,.5,0).applyMatrix4(m).distanceTo(centre)<.00051)
  }
})

test('Sin tripulación las escotas descansan en la bañera del Láser y en la red del Cat 16',()=>{
  const tip=(mesh,index)=>{
    const matrix=new T.Matrix4()
    mesh.getMatrixAt(index,matrix)
    return new T.Vector3(0,.5,0).applyMatrix4(matrix)
  }
  const boat=new T.Group(),tiller=new T.Group(),boom=new T.Group()
  boat.add(boom,tiller)
  boom.position.set(0,.9,-1.22)
  const trim=buildDinghy(boat,tiller,boom)
  const tail=boat.getObjectByName('ILCA · escota, carro y mandos')
  const cat=new T.Group(),s=start('cat16'),jib=new T.Group(),sheet=catCrew(cat)
  const head=new T.Mesh(new T.PlaneGeometry(1,2))
  const lines=cat.getObjectByName('Cat 16 · Escotas')
  for(const angle of [-.6,.6]){
    boom.rotation.y=angle
    trim(.1,.7)
    for(let i=65;i<tail.count;i++){
      const {y}=tip(tail,i)
      assert.ok(y>.051&&y<.08)
    }
    sheet(s,'nemo',0,boom,jib,head,false,false)
    // The line ends at the traveller and both jib fairleads are free. The
    // count includes the turns round the six mainsheet wheels and, for each
    // jib sheet, its two long falls, the block at the clew and the one on
    // the car.
    const each=jibRun+1
    assert.equal(lines.count,33+2*each)
    for(const index of [32,32+each,32+2*each]){
      const {x,y,z}=tip(lines,index)
      assert.ok(Math.abs(y-fabric(x,z)-.005)<.0006)
    }
  }
})
