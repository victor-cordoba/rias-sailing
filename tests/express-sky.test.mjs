import test from 'node:test'
import assert from 'node:assert/strict'
import {moonRay,nightMoon,nightVault,lampBloom} from '../src/express-sky.ts'

test('La luna se alinea con el destello, presenta relieve y se desvanece en el limbo',()=>{
  assert.ok(Math.abs(moonRay.length()-1)<1e-6)
  assert.ok(Math.abs(moonRay.x/moonRay.z-1/6)<1e-5)
  const {material}=nightMoon(),{data,width}=material.map.image
  assert.equal(data[3],0)
  const center=4*(width/2*width+width/2)
  assert.equal(data[center+3],255)
  const samples=data.filter((v,i)=>i%4===0&&data[i+3]===255)
  assert.ok(new Set(samples).size>50)
  let released=false
  material.map.addEventListener('dispose',()=>released=true)
  material.dispose()
  assert.ok(released)
  const halo=lampBloom()
  assert.equal(halo.image.data[3],0)
  assert.ok(halo.image.data[(32*64+32)*4+3]>200)
  halo.dispose()
})

test('Bóveda continua en el meridiano, con nubes, bandas de luz y una sola textura',()=>{
  const {skyMat,dome}=nightVault()
  const {data,width,height}=skyMat.map.image
  assert.ok(data.length<=3*1024*1024)
  let left=0,total=0,night=0,air=0
  for(let y=0;y<height;y++){
    const k=y*width*4
    left+=Math.abs(data[k]-data[k+4*(width-1)])
    for(let i=k;i<k+width*4;i+=4){
      if(i!==k)total+=Math.abs(data[i]-data[i-4])
      if(y===height-1)night+=data[i+2]
      if(y===20)air+=data[i+2]
    }
  }
  assert.ok(left/height<total/(height*width)+3)
  assert.ok(air>night*2)
  let released=false
  skyMat.map.addEventListener('dispose',()=>released=true)
  skyMat.dispose()
  dome.dispose()
  assert.ok(released)
})
