import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import {clothGeometry,crowd,postures,readPeople,within} from '../src/beach-people.ts'

const raw=await readFile(new URL('../public/gente/playa.bin',import.meta.url)),shapes=readPeople(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
test('cada postura tiene tres mallas, de tamaño humano y ligeras',()=>{
  assert.deepEqual([...shapes.keys()],[...postures])
  for(const [name,{levels,height}] of shapes){
    assert.equal(levels.length,3)
    levels.forEach(({geometry:g},l)=>{
      const triangles=g.index.count/3,p=g.getAttribute('position')
      assert.ok(triangles<=[4000,920,200][l],name+' '+l+': '+triangles)
      assert.ok(Math.max(...g.index.array)<p.count)
      g.computeBoundingBox()
      const {min,max}=g.boundingBox
      assert.ok(Math.max(max.x-min.x,max.y-min.y,max.z-min.z)<2.35,name)
      // The soles, or whatever rests on the towel, touch the ground.
      if(name!=='nadando')assert.ok(Math.abs(min.y)<.04,name+' '+min.y)
    })
    assert.ok(height<1.9&&height>.2)
  }
})
const sand=[[0,0],[40,0],[40,14],[0,14]],height=(x,z)=>z>0?.4+z*.08:0
test('la gente cabe en la arena, sin pisarse, y se baña cerca de la orilla',()=>{
  const plan={sand,people:40,bathers:10,parasols:8,seed:4,clear:[{x:20,z:7,r:4}]},{folk,cloths}=crowd(plan,height)
  assert.deepEqual(crowd(plan,height).folk,folk)
  const ashore=folk.filter(f=>!f.afloat),wet=folk.filter(f=>f.afloat)
  assert.ok(ashore.length>30&&ashore.length<=40&&wet.length===10)
  assert.ok(cloths.filter(c=>c.kind==='sombrilla').length<=8)
  for(const f of wet){assert.ok(!within(sand,f.x,f.z));assert.ok(f.y<=0&&f.y>=-1.2);assert.equal(f.posture==='nadando',f.y===0)}
  for(const [i,a] of ashore.entries()){
    assert.ok(Math.hypot(a.x-20,a.z-7)>3)
    for(const b of ashore.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.8)
  }
})
test('toalla y sombrilla pesan poco',()=>{
  assert.ok(clothGeometry('toalla').getAttribute('position').count/3<=80)
  assert.ok(clothGeometry('sombrilla').getAttribute('position').count/3<=160)
})
test('los muelles de Cala Salada no tienen agujeros',async()=>{
  const {moleGeometry}=await import('../src/calas-vida.ts'),{moles}=await import('../src/calas-vida-site.ts')
  for(const {a,b,width} of moles){
    const g=moleGeometry(a,b,width,.9,.5),p=g.getAttribute('position'),n=g.index.array,edges=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()
    for(let i=0;i<n.length;i+=3)for(let k=0;k<3;k++){const q=[key(n[i+k]),key(n[i+(k+1)%3])].sort();if(q[0]!==q[1])edges.set(q.join('|'),[...(edges.get(q.join('|'))??[]),n[i+k],n[i+(k+1)%3]])}
    // Open only at the root, under the apron, at the foot, under water, and
    // along the seam of the tip, where both sides close on one line.
    for(const [,used] of edges)if(used.length===2)assert.ok(used.every(i=>p.getY(i)<-1)||used.every(i=>i<16)||used.every(i=>i>=p.count-16))
  }
})
