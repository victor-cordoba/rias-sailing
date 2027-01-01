import test from 'node:test'
import assert from 'node:assert/strict'
import {blockTriangles} from '../src/block-triangles.ts'

const w=131,h=99,n=w*h,size=64
const edges=list=>{
  // Edges with a triangle on one side only: the outline, holes included.
  const open=new Set()
  for(let i=0;i<list.length;i+=3)for(let k=0;k<3;k++){
    const a=list[i+k],b=list[i+(k+1)%3],back=b+','+a
    if(!open.delete(back))open.add(a+','+b)
  }
  return [...open].sort()
}
const whole=(grid,hole,d,id)=>{
  const list=[]
  for(let b=0;b<h-1;b+=size)for(let a=0;a<w-1;a+=size)list.push(...blockTriangles(grid,hole,a,b,size,d,id))
  return list
}
test('Relieve por bloques · lejos pesa menos y encaja con el entero, también en los huecos',()=>{
  const grid={width:w,rows:h,surface:new Float32Array(n).fill(5)},hole=new Uint8Array(n),id=new Int32Array(n)
  for(let j=20;j<31;j++)for(let i=37;i<52;i++)hole[j*w+i]=1
  for(let b=0;b<h-1;b+=size)for(let a=0;a<w-1;a+=size){
    const fine=blockTriangles(grid,hole,a,b,size,1,id)
    for(const d of [2,4]){
      const far=blockTriangles(grid,hole,a,b,size,d,id)
      assert.deepEqual(edges(far),edges(fine))
      if(a+size<w-1&&b+size<h-1)assert.ok(far.length<fine.length*(d===2?.5:.3),d+': '+far.length/fine.length)
    }
  }
})
test('Relieve por bloques · junto al mar solo usa los vértices que tiene',()=>{
  const surface=Float32Array.from({length:n},(_,k)=>k%w-60+9*Math.sin(Math.floor(k/w)/5))
  const grid={width:w,rows:h,surface},hole=new Uint8Array(n),id=new Int32Array(n).fill(-1)
  for(const k of whole(grid,hole,1,id))id[k]=1
  for(const d of [2,4])assert.ok(whole(grid,hole,d,id).every(k=>id[k]>0))
})
