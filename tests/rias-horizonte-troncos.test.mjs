import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Scene} from 'three/webgpu'
import {woodlands} from '../src/woodland.ts'
import {stand} from '../src/trees.ts'
import {monteferro} from '../src/baiona-land.ts'

// Supply a flat hillside, a patch of sand and an unbroken dark canopy. The
// rocks, instancing and deferred loading are the same operations as in play.
function load(order){
  const chart={x:-22016,z:-14848,width:38912,depth:30720,image:{width:2432}}
  const scene=new Scene()
  let focus=''
  const near=(x,z)=>focus==='Rodas'&&x===-14736&&z===2264?8
    :focus==='Monteferro'&&x===monteferro[0]&&z===monteferro[1]?32
    :focus==='Cangas'&&x===-5320&&z===-3200?32:undefined
  const elevation=(x,z)=>x< -13000?5:x>0?0:18
  const forest=woodlands(scene,[chart],elevation,(x,z)=>({tile:focus,step:near(x,z)}))
  for(focus of order)forest.update()
  const rocks=scene.getObjectByName('Rodas y Nosa Señora · dunas, rocas y matorral')?.children.at(-1)
  if(order.includes('Rodas'))assert.ok(rocks?.count>0&&rocks.instanceMatrix.array[2]!==0,'El ensayo requiere roca girada')
  return scene
}

test('Monteferro y Cangas conservan cada copa al llegar desde las rocas de Rodas',t=>{
  stand() // Allocate the headless material before providing a canvas.
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>({
    drawImage(){},
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(69)})
  })})}
  t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old})
  t.mock.method(globalThis,'fetch',async()=>({ok:false,status:404}))
  const direct=load(['Monteferro','Cangas']),islands=load(['Rodas','Monteferro','Cangas'])
  const cases=['Monteferro','Cangas'].map(place=>{
    const before=direct.getObjectByName('Arbolado · '+place)
    const after=islands.getObjectByName('Arbolado · '+place)
    assert.ok(before?.count>50&&before.count===after?.count)
    const m=after.instanceMatrix.array
    let off=0
    for(let i=0;i<m.length;i+=16){
      if([1,2,4,6,8,9].some(j=>Math.abs(m[i+j])>1e-5))off++
    }
    t.diagnostic(place+' · '+off+' matrices con giro de '+after.count)
    return {place,off,before,after}
  })
  for(const {place,off,before,after} of cases){
    assert.equal(off,0,place+' heredó un giro ajeno')
    assert.deepEqual(after.instanceMatrix.array,before.instanceMatrix.array)
    assert.deepEqual(after.geometry.getAttribute('stand').array,before.geometry.getAttribute('stand').array)
  }
})
