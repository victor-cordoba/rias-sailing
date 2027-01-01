import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Scene,Matrix4,Box3,Vector3} from 'three/webgpu'
import {coastField} from '../src/height-field.ts'
import {buildPort,portObstacles} from '../src/port.ts'
import {masonry,shutter,quayPad,padPitch,padStart,fishPitch} from '../src/quay-finish.ts'
import {cangasSlopes,shed,marketPoint,landing,promenadeRow} from '../src/cangas.ts'
import {abutment,streetSections,marketDetails} from '../src/cangas-front.ts'
import {clayTile} from '../src/frontage.ts'
import {stands} from '../src/woodlots.ts'

const read=name=>readFile(new URL('../src/'+name+'.b64',import.meta.url),'utf8')
const {height}=await coastField(await read('vigo'),await read('harbours'))

test('Cantil · juntas, desagües y sombra del portón sobreviven a la reducción',()=>{
  const stone=masonry(),pad=quayPad().map,door=shutter().map
  assert.deepEqual(stone.image.data,masonry().image.data)
  const pixel=(map,x,y)=>map.image.data[4*(map.image.width*y+x)]
  let joint=0,block=0
  for(let x=0;x<384;x++){
    joint+=pixel(stone,x,48)
    block+=pixel(stone,x,56)
  }
  assert.ok(joint<block*.65)
  assert.ok(pixel(door,64,127)<pixel(door,64,66)*.6)
  assert.ok(pixel(pad,0,64)<pixel(pad,15,64)*.6)
  assert.ok([stone,pad,door].every(map=>map.generateMipmaps))
})

test('Vigo y Cangas · la teja conserva canal, solape y variación de cocción',()=>{
  const map=clayTile(),{data,width}=map.image
  assert.ok(map.generateMipmaps&&data.byteLength<=192*192*4)
  assert.deepEqual(data,clayTile().image.data)
  const shade=(u,v)=>data[4*(v*width+u)]
  let rim=0,barrel=0,cut=0,face=0
  const brightness=new Set()
  for(let y=0;y<width;y+=16)for(let x=0;x<width;x+=8){
    rim+=shade(x+1,y)
    cut+=shade(x+1,y+15)
    face+=shade(x,y+6)
    barrel+=shade(x+3,y+6)
    brightness.add(shade(x+2,y+9))
  }
  assert.ok(rim>cut*1.5&&barrel>face*1.4&&brightness.size>32)
})

test('Paseo de Cangas · abajo en terreno seco, arriba junto a la calle',()=>{
  const {x,z,angle}=promenadeRow,c=Math.cos(angle),s=Math.sin(angle)
  const panels=streetSections(height)
  assert.ok(panels.length>30&&panels.length<=44)
  assert.deepEqual(streetSections(()=>0),[])
  for(const panel of panels){
    assert.ok(panel.x-panel.depth/2>10)
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const u=panel.x+i*panel.depth/8,v=panel.z+j*panel.span/8
      const y=height(x+c*u+s*v,z-s*u+c*v)
      assert.ok(y>1.2&&y>panel.base)
    }
  }
})

test('Lonja · ventilación bajo la cumbrera y tarimas dentro de la explanada',()=>{
  let count=0,pallets=0,vents=0
  marketDetails((colour,x,y,z,w,h,d,kind)=>{
    assert.equal(kind,'balcony')
    assert.ok([colour,x,y,z,w,h,d].every(Number.isFinite))
    assert.ok(w>0&&h>0&&d>0&&x+w/2<landing.edge-5&&Math.abs(z)+d/2<shed.half)
    assert.ok(y-h/2>=landing.top&&y+h/2<shed.ridge)
    if(y>shed.eaves)vents++
    if(x>31&&Math.abs(y-h/2-landing.top-.18)<1e-6)pallets++
    count++
  })
  assert.ok(count<300&&vents>0&&pallets>6)
})

// Compare shader coordinates with the actual fenders, including the
// reversed U of -Z and the return on the +X face at the market.
function checkFenders(walls,pads){
  const m=new Matrix4(),v=new Vector3(),centres=[]
  for(const set of pads)for(let i=0;i<set.count;i++){
    set.getMatrixAt(i,m)
    centres.push(new Vector3().setFromMatrixPosition(m))
  }
  const match=p=>centres.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.002)
  let front=0,side=0
  for(const set of walls){
    const attr=set.geometry.getAttribute('fenders')
    assert.equal(attr.count,set.count)
    for(let i=0;i<set.count;i++){
      set.getMatrixAt(i,m)
      const width=attr.getX(i),length=attr.getZ(i)
      const depth=Math.hypot(m.elements[8],m.elements[10])
      if(width>0)for(let j=0;j<=attr.getY(i);j++){
        const u=(padStart+j*padPitch)/width
        assert.ok(u<1&&match(v.set(u-.5,0,-.5-.2/depth).applyMatrix4(m)))
        front++
      }
      if(length>0)for(let j=-4;j<=4;j++){
        assert.ok(match(v.set(.5+1/width,0,j*fishPitch/(2*length)).applyMatrix4(m)))
        side++
      }
    }
  }
  assert.ok(front>50&&side===9)
}

test('Vigo y Cangas · la marea cambia el material sin mover defensas ni contactos',()=>{
  const scene=new Scene()
  const harbour=buildPort(scene,height)
  const contacts=structuredClone(portObstacles)
  const batches=kind=>scene.getObjectsByProperty('name','Puerto · '+kind)
  const walls=batches('wall'),pads=batches('pad')
  checkFenders(walls,pads)
  assert.equal(walls.length,2)
  assert.ok(walls[0].material===walls[1].material)
  const stone=walls[0].material,levels=new Set()
  stone.roughnessNode.traverse(n=>{
    if(n.isUniformNode&&typeof n.value==='number')levels.add(n)
  })
  const fixed=[...walls,...pads,...batches('shutter')]
  assert.ok(fixed.length<=5&&fixed.reduce((sum,m)=>sum+m.count,0)<300)
  const matrices=fixed.map(m=>m.instanceMatrix.array.slice())
  for(const level of [0,.44,1.2,0]){
    harbour.update(-4540,-1370,true,level)
    assert.deepEqual([...levels].map(n=>n.value),[level])
    fixed.forEach((m,i)=>{
      assert.equal(m.position.y,0)
      assert.deepEqual(m.instanceMatrix.array,matrices[i])
    })
  }
  assert.deepEqual(portObstacles,contacts)

  // La lonja y Salgueirón comparten el lote de cubiertas. Identificar
  // los dos tejados por solar aunque cambie el orden de las instancias.
  const roofs=[]
  const matrix=new Matrix4()
  const origin=marketPoint(0,0),east=marketPoint(1,0)
  const ux=east.x-origin.x,uz=east.z-origin.z
  for(const batch of batches('gable')){
    batch.geometry.computeBoundingBox()
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix)
      const x=matrix.elements[12],z=matrix.elements[14]
      const u=(x-origin.x)*ux+(z-origin.z)*uz,v=(z-origin.z)*ux-(x-origin.x)*uz
      if(Math.abs(u)<=landing.edge&&Math.abs(v)<=landing.half){
        roofs.push({x,z,box:new Box3().copy(batch.geometry.boundingBox).applyMatrix4(matrix)})
      }
    }
  }
  assert.equal(roofs.length,2)
  for(const centre of [shed.rear,shed.centre]){
    const p=marketPoint(centre,0)
    const matches=roofs.filter(r=>Math.abs(r.x-p.x)<.001&&Math.abs(r.z-p.z)<.001)
    assert.equal(matches.length,1)
    const b=matches[0].box
    assert.ok(Math.abs(b.min.y-shed.eaves)<.001&&Math.abs(b.max.y-shed.ridge)<.001)
  }
})

test('Cangas y Rodeira · las dos franjas de arbolado caben en una única tesela',()=>{
  for(const rect of cangasSlopes){
    const trees=stands(rect,false,height,()=>0x323e31)
    assert.ok(trees.length>300&&trees.length<2000)
    for(const {x,z,y} of trees){
      assert.equal(Math.floor((x+22016)/4096),4)
      assert.equal(Math.floor((z+14848)/4096),2)
      assert.equal(y,height(x,z))
    }
  }
})

test('Cangas · la escollera de arranque solo apoya sobre la parte seca del talud',()=>{
  const stones=abutment(height)
  assert.ok(stones.length>60&&stones.length<450)
  assert.equal(abutment(()=>0).length,0)
  for(const {x,y,z} of stones){
    assert.ok(y>=0&&y<3.1)
    assert.ok(height(x+1,z)>0&&height(x,z+1)>0)
    assert.ok(Math.abs(y+.27-height(x,z))<1e-6)
  }
})
