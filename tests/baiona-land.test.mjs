import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {monteferro,baionaWoods,buildBaionaLand} from '../src/baiona-land.ts'
import {monterrealSand} from '../src/monterreal.ts'
import {stands} from '../src/woodlots.ts'
import {pintaPier} from '../src/baiona.ts'
import {starts} from '../src/navigation.ts'
import {landmarks,sightline,behindLand} from '../src/landmarks.ts'
import {buildPort,portObstacles} from '../src/port.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours')+' '+await read('cies')+' '+await read('alcabre'))

test('Prismáticos · la cima se ve desde la salida de Monteferro',()=>{
  const eye={...starts.find(p=>p.name==='Monteferro'),y:2.1}
  const target=landmarks.find(p=>p.name==='Monteferro')
  assert.equal(height(target.x,target.z),target.y)
  assert.ok(Math.abs(sightline(eye,target).bearing-13.38)<.1)
  assert.equal(behindLand(eye,target,height),false)
})

test('Monteferro · el arbolado sigue la malla y deja claros los píxeles de roca clara',()=>{
  const lots=stands(monteferro,false,height,()=>0x324831)
  assert.ok(lots.length>1000&&lots.length<3500)
  assert.ok(lots.some(p=>p.y>135))
  assert.ok(lots.some(p=>p.z>10500))
  for(const {x,y,z} of lots)assert.ok(y===height(x,z)&&y>7)
  for(const bounds of baionaWoods)assert.deepEqual(stands(bounds,false,height,()=>0xdacdb8),[])
})

test('Baiona · granito, copas y fachadas quedan en seco a +1,20 m y detrás del amarre',()=>{
  const eye=starts.find(p=>p.name==='Baiona · La Pinta')
  const dx=pintaPier.x-eye.x,dz=pintaPier.z-eye.z
  let coast=0,scrub=0,fort=0,homes=0,behind=0,total=0
  buildBaionaLand((x,z,angle)=>{
    const c=Math.cos(angle),s=Math.sin(angle)
    return {put(colour,u,y,v,w,h,d,kind){
      total++
      const px=x+c*u+s*v,pz=z-s*u+c*v
      assert.ok([px,y,pz,colour,w,h,d].every(Number.isFinite)&&w>0&&d>0&&h>0)
      const ground=height(px,pz)
      assert.ok(ground>1.2)
      if(kind==='rock'||kind==='tree'){
        assert.equal(monterrealSand(px,pz,ground),0)
        for(let j=0;j<24;j++){
          const a=j*Math.PI/12
          assert.ok(height(px+.6*w*Math.cos(a),pz+.6*w*Math.sin(a))>1.2)
        }
        if(kind==='tree'&&pz<11000)scrub++
        if(kind==='rock'){
          if(pz<11000)coast++
          else fort++
        }
      }else{
        for(const a of [-w/2,w/2])for(const b of [-d/2,d/2]){
          assert.ok(height(px+c*a+s*b,pz-s*a+c*b)>1.2)
        }
        if(kind!=='house')return
        homes++
        const ex=px-eye.x,ez=pz-eye.z
        const angle=Math.atan2(ex*dz-ez*dx,ex*dx+ez*dz)
        if(Math.abs(angle)<.19){
          assert.ok(Math.hypot(ex,ez)>Math.hypot(dx,dz)+100)
          behind++
        }
      }
    }}
  },height)
  // Monteferro wears the scanned outcrops of coast-rocks.ts, not blocks.
  assert.equal(coast,0)
  assert.ok(scrub>100&&fort>130&&homes>140&&behind>30&&total<4000)
})

test('Puerto · carga diferida al sur sin alterar colisiones ni dibujos en Vigo',()=>{
  const scene=new Scene()
  const harbour=buildPort(scene,height)
  const meshes=()=>{
    const list=[]
    scene.traverse(m=>{if(m.isInstancedMesh)list.push(m)})
    return list
  }
  const initial=new Set(meshes()),contacts=structuredClone(portObstacles)
  const originals=[...initial].filter(m=>m.geometry.hasAttribute('frontage'))
  // Maintain all nine original urban grids. Alcabre uses the same material
  // with a separate geometry, visible in binoculars but culled at 1× in Vigo.
  const museum=originals.filter(m=>m.name==='Alcabre · house')
  assert.equal(originals.filter(m=>m.name.startsWith('Puerto · ')).length,9)
  assert.equal(museum.length,1)
  assert.equal(new Set(originals.map(m=>m.geometry)).size,originals.length)
  harbour.update(150,-60,false)
  assert.ok(!museum[0].visible)
  assert.equal(new Set(originals.map(m=>m.material)).size,3)
  const layouts=originals.map(m=>{
    const grid=m.geometry.getAttribute('frontage')
    assert.ok(grid.isInstancedBufferAttribute&&grid.itemSize===4&&grid.count===m.count)
    return grid.array.slice()
  })
  harbour.update(150,-60,true)
  assert.equal(meshes().length,initial.size)
  assert.ok(museum[0].visible)
  harbour.update(-9524,13634,true,1.2)
  const added=meshes().filter(m=>!initial.has(m))
  assert.ok(added.length>0&&added.length<=14)
  const houses=added.filter(m=>m.name==='Puerto · house')
  assert.ok(houses.some(m=>m.visible))
  for(const m of houses){
    const grid=m.geometry.getAttribute('frontage')
    assert.equal(grid.count,m.count)
    for(let i=0;i<m.count;i++)assert.equal(grid.getY(i),3)
    assert.ok(originals.every(old=>old.geometry!==m.geometry))
    assert.ok(originals.some(old=>old.material===m.material))
  }
  originals.forEach((m,i)=>assert.deepEqual(m.geometry.getAttribute('frontage').array,layouts[i]))
  assert.ok(added.every(m=>m.position.y===0))
  assert.ok(added.reduce((sum,m)=>sum+m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)<65000)
  harbour.update(150,-60,true)
  assert.ok(added.every(m=>!m.visible))
  harbour.update(-9880,11360,false)
  assert.ok(added.some(m=>m.visible&&m.name==='Puerto · tree'&&m.boundingSphere.center.z<11000))
  assert.equal(meshes().length,initial.size+added.length)
  assert.deepEqual(portObstacles,contacts)
})
