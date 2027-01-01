import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {homesGeometry,readHomes} from '../src/homes.ts'
import {homeTiles} from '../src/coast-tiles.ts'
import {coastField} from '../src/height-field.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours')+' '+await read('baiona'))
const tile=async id=>{
  const b=await readFile(new URL('../public/geodata/casas-'+id+'.bin',import.meta.url))
  return readHomes(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),id)
}

test('Casas · cada tesela trae plantas, giros y alturas creíbles, dentro de sus bordes',async()=>{
  let total=0
  for(const id of homeTiles){
    const [c,r]=id.split('-').map(Number),list=await tile(id)
    total+=list.length
    for(const p of list){
      assert.ok(p.x>=-22016+4096*c&&p.x<=-17920+4096*c&&p.z>=-14848+4096*r&&p.z<=-10752+4096*r)
      assert.ok(p.w>=4&&p.w<=127&&p.d>=3.5&&p.d<=127&&p.h>=2&&p.h<56)
    }
  }
  assert.ok(total>60000&&total<220000,String(total))
})

test('Casas · en Coruxo pisan la ladera, miran hacia fuera y lo lejano ahorra triángulos',async()=>{
  const list=(await tile('4-4')).filter(p=>p.x>-5120&&p.x<-4096&&p.z>4608&&p.z<5632)
  const {geometry,far}=homesGeometry(list,height),at=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),idx=geometry.index
  assert.ok(list.length>900&&far>0&&far<idx.count*.4,list.length+' '+far+' '+idx.count)
  assert.ok(idx.count/3/list.length<18)
  for(let i=0;i<idx.count;i+=3){
    const [a,b,c]=[0,1,2].map(k=>idx.getX(i+k)),v=q=>[at.getX(q),at.getY(q),at.getZ(q)]
    const A=v(a),B=v(b),C=v(c),u=B.map((x,k)=>x-A[k]),w=C.map((x,k)=>x-A[k])
    const face=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]
    const dot=face[0]*n.getX(a)+face[1]*n.getY(a)+face[2]*n.getZ(a)
    assert.ok(dot>=-1e-2,'cara '+i/3+' '+dot)
  }
  // Cada vano lleva sus medidas en metros: sin ellas no hay ventanas hundidas.
  const front=geometry.getAttribute('front'),tint=geometry.getAttribute('tint')
  assert.equal(front.count,at.count)
  for(let i=0;i<front.count;i++)if(tint.array[4*i+3]===255){
    const [floors,bay,storey]=[0,1,2].map(k=>front.array[4*i+k])
    assert.ok(floors>=1&&bay/40>1.6&&bay/40<5.1&&storey/40>1.9&&storey/40<4.6,[floors,bay,storey].join(' '))
  }
  const lowest=Math.min(...Array.from({length:at.count},(_,i)=>at.getY(i)))
  assert.ok(lowest>-1)
})
