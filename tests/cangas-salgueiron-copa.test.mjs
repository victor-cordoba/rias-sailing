import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import {Scene} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {readTrees} from '../src/real-trees.ts'
import {tileCorner} from '../src/sheets.ts'
import {stand} from '../src/trees.ts'
import {woodlands} from '../src/woodland.ts'

test('Salgueirón · una sola copa menos entre las casas y el mismo monte lejano',async t=>{
  const source=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
  const {height}=await coastField(await source('vigo'),await source('harbours'))
  const bin=await readFile(new URL('../public/geodata/arboles-4-3.bin',import.meta.url))
  assert.equal(createHash('sha256').update(bin).digest('hex'),
    'a02cb15509b3df54dd9ecce8f570ee18a8244cc4bea054a429b69aef554fd555','Revisar la posición de la copa tras cambiar el vuelo')
  const data=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength)
  const trees=readTrees(data,'4-3',height)
  const keep=trees.filter(p=>p.x!==-4836.5||p.z!==-1535.7)
  assert.deepEqual([trees.length,keep.length],[5027,5026])
  const distant=trees.slice(0,Math.ceil(trees.length/2))
  assert.deepEqual(keep.slice(0,distant.length),distant)

  // Misma carga diferida, malla y cambios de distancia que en la partida.
  // La foto solo se muestrea al arrancar en otras zonas, aquí sin vegetación.
  stand()
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>({
    drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)})
  })})}
  t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old})
  const request=t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>data}))
  const scene=new Scene(),tile=tileCorner('4-3')
  const chart={x:-22016,z:-14848,width:38912,depth:30720,image:{width:2432}}
  let step=8
  const forest=woodlands(scene,[chart],height,(x,z)=>({
    tile:'4-3',step:x===tile.x+2048&&z===tile.z+2048?step:undefined
  }))
  forest.update()
  await new Promise(resolve=>setImmediate(resolve))
  for(step of [8,64,32]){
    forest.update()
    const batch=scene.getObjectByName('Arbolado · monte '+tile.x+' '+tile.z)
    const expected=step===64?distant:keep
    assert.equal(batch.count,expected.length)
    const roots=batch.geometry.getAttribute('stand'),m=batch.instanceMatrix.array
    assert.equal(roots.count,keep.length)
    for(const [i,{x,z,y,h,w}] of expected.entries()){
      assert.equal(roots.getX(i),Math.fround(x))
      assert.equal(roots.getY(i),Math.fround(z))
      assert.equal(m[16*i+13],Math.fround(y-h*.09))
      assert.equal(m[16*i],Math.fround(w))
      assert.equal(m[16*i+5],Math.fround(h*1.12))
    }
  }
  assert.equal(request.mock.callCount(),1)
  assert.match(request.mock.calls[0].arguments[0],/arboles-4-3\.bin/)
})
